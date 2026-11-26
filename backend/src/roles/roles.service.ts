import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import {
  ALL_PERMISSIONS,
  PERMISSION_GROUPS,
  RoleRecord,
  sanitizePermissions,
} from '../auth/permissions';
import { DatabaseService } from '../database/database.service';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto';

export interface DbRoleRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  permissions: string;
  is_system: number;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class RolesService {
  constructor(private readonly db: DatabaseService) {}

  private mapRoleRow(row: DbRoleRow, usersCount = 0): RoleRecord {
    let parsed: string[] = [];
    try {
      parsed = JSON.parse(row.permissions || '[]') as string[];
    } catch {
      parsed = [];
    }
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description || '',
      permissions: sanitizePermissions(row.slug, parsed),
      isSystem: Boolean(row.is_system),
      usersCount,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private async getUserCountsByRole(): Promise<Map<string, number>> {
    const rows = await this.db.queryAll<{ role: string; cnt: number }>(
      'SELECT role, COUNT(*) as cnt FROM users GROUP BY role',
    );
    const map = new Map<string, number>();
    for (const r of rows) {
      map.set(r.role, Number(r.cnt ?? 0));
    }
    return map;
  }

  async findAll(): Promise<RoleRecord[]> {
    const [rows, counts] = await Promise.all([
      this.db.queryAll<DbRoleRow>(
        'SELECT * FROM roles ORDER BY is_system DESC, created_at ASC',
      ),
      this.getUserCountsByRole(),
    ]);
    return rows.map((row) => this.mapRoleRow(row, counts.get(row.slug) ?? 0));
  }

  async findBySlugOrId(slugOrId: string): Promise<RoleRecord | null> {
    const row = await this.db.queryOne<DbRoleRow>(
      'SELECT * FROM roles WHERE slug = ? OR id = ? LIMIT 1',
      [slugOrId, slugOrId],
    );
    if (!row) return null;
    const countRow = await this.db.queryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM users WHERE role = ?',
      [row.slug],
    );
    return this.mapRoleRow(row, Number(countRow?.cnt ?? 0));
  }

  async getPermissionsMeta() {
    const roles = await this.findAll();
    return {
      roles: roles.map((r) => ({
        role: r.slug,
        label: r.name,
        defaultPermissions: r.permissions,
      })),
      permissionGroups: PERMISSION_GROUPS,
    };
  }

  private generateSlug(name: string, requestedSlug?: string): string {
    if (requestedSlug && requestedSlug.trim()) {
      return requestedSlug.trim().toLowerCase();
    }
    const ascii = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    if (ascii.length >= 3) {
      return ascii;
    }
    return `role_${crypto.randomUUID().slice(0, 8)}`;
  }

  async create(dto: CreateRoleDto): Promise<RoleRecord> {
    const name = dto.name.trim();
    const existingName = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM roles WHERE LOWER(name) = ?',
      [name.toLowerCase()],
    );
    if (existingName) {
      throw new ConflictException('يوجد دور وظيفي بنفس المسمى بالفعل');
    }

    let slug = this.generateSlug(name, dto.slug);
    const existingSlug = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM roles WHERE LOWER(slug) = ?',
      [slug],
    );
    if (existingSlug) {
      if (dto.slug?.trim()) {
        throw new ConflictException('المعرف البرمجي للدور مستخدم مسبقاً');
      }
      slug = `${slug}_${crypto.randomUUID().slice(0, 4)}`;
    }

    const id = `role-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const permissions = sanitizePermissions(slug, dto.permissions);

    await this.db.execute(
      `INSERT INTO roles (
        id, slug, name, description, permissions, is_system, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        id,
        slug,
        name,
        (dto.description || '').trim(),
        JSON.stringify(permissions),
        now,
        now,
      ],
    );

    const created = await this.findBySlugOrId(id);
    return created!;
  }

  async update(id: string, dto: UpdateRoleDto): Promise<RoleRecord> {
    const existing = await this.db.queryOne<DbRoleRow>(
      'SELECT * FROM roles WHERE id = ?',
      [id],
    );
    if (!existing) {
      throw new NotFoundException('الدور الوظيفي غير موجود');
    }

    const nextName =
      dto.name !== undefined ? dto.name.trim() : existing.name;
    if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
      const conflict = await this.db.queryOne<{ id: string }>(
        'SELECT id FROM roles WHERE LOWER(name) = ? AND id != ?',
        [nextName.toLowerCase(), id],
      );
      if (conflict) {
        throw new ConflictException('يوجد دور وظيفي آخر بنفس المسمى');
      }
    }

    let currentPerms: string[] = [];
    try {
      currentPerms = JSON.parse(existing.permissions || '[]') as string[];
    } catch {
      currentPerms = [];
    }

    const nextPermissions =
      existing.slug === 'super_admin'
        ? [...ALL_PERMISSIONS]
        : dto.permissions !== undefined
          ? sanitizePermissions(existing.slug, dto.permissions)
          : sanitizePermissions(existing.slug, currentPerms);

    const nextDescription =
      dto.description !== undefined
        ? dto.description.trim()
        : existing.description;
    const now = new Date().toISOString();
    const serializedPerms = JSON.stringify(nextPermissions);

    await this.db.execute(
      `UPDATE roles
       SET name = ?, description = ?, permissions = ?, updated_at = ?
       WHERE id = ?`,
      [nextName, nextDescription, serializedPerms, now, id],
      false,
    );

    // Sync permissions immediately to all users assigned to this role
    await this.db.execute(
      'UPDATE users SET permissions = ? WHERE role = ?',
      [serializedPerms, existing.slug],
    );

    return (await this.findBySlugOrId(id))!;
  }

  async remove(id: string) {
    const existing = await this.db.queryOne<DbRoleRow>(
      'SELECT * FROM roles WHERE id = ?',
      [id],
    );
    if (!existing) {
      throw new NotFoundException('الدور الوظيفي غير موجود');
    }

    if (existing.is_system === 1 || existing.slug === 'super_admin') {
      throw new BadRequestException(
        'لا يمكن حذف الدور الأساسي للنظام (المدير العام)',
      );
    }

    const usage = await this.db.queryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM users WHERE role = ?',
      [existing.slug],
    );
    const usersCount = Number(usage?.cnt ?? 0);
    if (usersCount > 0) {
      throw new BadRequestException(
        `لا يمكن حذف هذا الدور لأنه مرتبط بـ ${usersCount} مستخدمين حاليين. قم بتغيير دورهم أولاً.`,
      );
    }

    await this.db.execute('DELETE FROM roles WHERE id = ?', [id]);
    return { ok: true, deletedId: id };
  }
}
