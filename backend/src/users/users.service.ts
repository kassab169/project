import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { AuthService, DbUserRow } from '../auth/auth.service';
import {
  PERMISSION_GROUPS,
  ROLE_LABELS,
  ROLE_PRESETS,
  SafeUser,
  UserRole,
  sanitizePermissions,
} from '../auth/permissions';
import { DatabaseService } from '../database/database.service';
import { CreateUserDto, ResetUserPasswordDto, UpdateUserDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly authService: AuthService,
  ) {}

  private async resolveRoleRow(roleInput: string): Promise<{
    id: string;
    slug: string;
    name: string;
    permissions: string[];
  } | null> {
    const row = await this.db.queryOne<{
      id: string;
      slug: string;
      name: string;
      permissions: string;
    }>('SELECT id, slug, name, permissions FROM roles WHERE slug = ? OR id = ? LIMIT 1', [
      roleInput,
      roleInput,
    ]);
    if (!row) return null;
    let perms: string[] = [];
    try {
      perms = JSON.parse(row.permissions || '[]') as string[];
    } catch {
      perms = [];
    }
    return { id: row.id, slug: row.slug, name: row.name, permissions: perms };
  }

  async getPermissionsMeta() {
    const roleRows = await this.db.queryAll<{
      slug: string;
      name: string;
      permissions: string;
    }>('SELECT slug, name, permissions FROM roles ORDER BY is_system DESC, created_at ASC');

    if (roleRows.length > 0) {
      return {
        roles: roleRows.map((r) => {
          let parsed: string[] = [];
          try {
            parsed = JSON.parse(r.permissions || '[]') as string[];
          } catch {
            parsed = [];
          }
          return {
            role: r.slug as UserRole,
            label: r.name,
            defaultPermissions: sanitizePermissions(r.slug, parsed),
          };
        }),
        permissionGroups: PERMISSION_GROUPS,
      };
    }

    return {
      roles: Object.entries(ROLE_LABELS).map(([role, label]) => ({
        role: role as UserRole,
        label,
        defaultPermissions: ROLE_PRESETS[role as keyof typeof ROLE_PRESETS],
      })),
      permissionGroups: PERMISSION_GROUPS,
    };
  }

  async findAll(): Promise<SafeUser[]> {
    const [rows, roleRows] = await Promise.all([
      this.db.queryAll<DbUserRow>('SELECT * FROM users ORDER BY created_at DESC'),
      this.db.queryAll<{ slug: string; name: string }>('SELECT slug, name FROM roles'),
    ]);
    const roleNameMap = new Map<string, string>();
    for (const r of roleRows) {
      roleNameMap.set(r.slug, r.name);
    }
    return rows.map((row) =>
      this.authService.mapUserRow(row, roleNameMap.get(row.role)),
    );
  }

  private async countActiveSuperAdmins(excludeUserId?: string): Promise<number> {
    const rows = await this.db.queryAll<{ id: string }>(
      `SELECT id FROM users WHERE role = 'super_admin' AND is_active = 1`,
    );
    return rows.filter((r) => r.id !== excludeUserId).length;
  }

  async create(dto: CreateUserDto, actor: SafeUser): Promise<SafeUser> {
    const username = dto.username.trim().toLowerCase();
    const email = (dto.email || '').trim().toLowerCase();

    const existing = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM users WHERE LOWER(username) = ?',
      [username],
    );
    if (existing) {
      throw new ConflictException('اسم المستخدم مسجل مسبقاً');
    }

    if (email) {
      const existingEmail = await this.db.queryOne<{ id: string }>(
        'SELECT id FROM users WHERE LOWER(email) = ?',
        [email],
      );
      if (existingEmail) {
        throw new ConflictException('البريد الإلكتروني مسجل لحساب آخر بالفعل');
      }
    }

    const roleTemplate = await this.resolveRoleRow(dto.role.trim());
    if (!roleTemplate) {
      throw new BadRequestException(
        'الدور الوظيفي المختار غير موجود في مصفوفة الصلاحيات',
      );
    }

    const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const passwordHash = this.authService.hashPassword(dto.password);
    const permissions = sanitizePermissions(
      roleTemplate.slug,
      dto.permissions !== undefined ? dto.permissions : roleTemplate.permissions,
    );
    const allowedSiteIds = Array.isArray(dto.allowedSiteIds)
      ? Array.from(new Set(dto.allowedSiteIds.filter(Boolean)))
      : [];

    await this.db.execute(
      `INSERT INTO users (
        id, full_name, username, email, phone, password_hash, role,
        permissions, allowed_site_ids, is_active, last_login_at, created_at, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      [
        id,
        dto.fullName.trim(),
        username,
        email,
        (dto.phone || '').trim(),
        passwordHash,
        roleTemplate.slug,
        JSON.stringify(permissions),
        JSON.stringify(allowedSiteIds),
        dto.isActive === false ? 0 : 1,
        now,
        actor.username,
      ],
    );

    const created = await this.authService.findSafeUserById(id);
    return created!;
  }

  async update(id: string, dto: UpdateUserDto, actor: SafeUser): Promise<SafeUser> {
    const existingRow = await this.db.queryOne<DbUserRow>(
      'SELECT * FROM users WHERE id = ?',
      [id],
    );
    if (!existingRow) {
      throw new NotFoundException('المستخدم غير موجود');
    }

    const current = this.authService.mapUserRow(existingRow);
    const nextEmail =
      dto.email !== undefined ? dto.email.trim().toLowerCase() : current.email;
    if (nextEmail && nextEmail !== current.email) {
      const conflictEmail = await this.db.queryOne<{ id: string }>(
        'SELECT id FROM users WHERE LOWER(email) = ? AND id != ?',
        [nextEmail, id],
      );
      if (conflictEmail) {
        throw new ConflictException('البريد الإلكتروني مسجل لحساب آخر بالفعل');
      }
    }

    let nextRole = current.role;
    let templatePerms: string[] | undefined;
    if (dto.role !== undefined) {
      const roleTemplate = await this.resolveRoleRow(dto.role.trim());
      if (!roleTemplate) {
        throw new BadRequestException(
          'الدور الوظيفي المختار غير موجود في مصفوفة الصلاحيات',
        );
      }
      nextRole = roleTemplate.slug;
      templatePerms = roleTemplate.permissions;
    }

    const nextIsActive =
      dto.isActive !== undefined ? dto.isActive : current.isActive;

    // Safeguard: never demote or deactivate the last active super_admin
    if (
      current.role === 'super_admin' &&
      current.isActive &&
      (nextRole !== 'super_admin' || !nextIsActive)
    ) {
      const otherAdmins = await this.countActiveSuperAdmins(id);
      if (otherAdmins === 0) {
        throw new BadRequestException(
          'لا يمكن تعطيل أو تغيير دور آخر مدير عام نشط في النظام',
        );
      }
    }

    // Safeguard: prevent admin from deactivating themselves
    if (actor.id === id && dto.isActive === false) {
      throw new BadRequestException('لا يمكنك تعطيل حسابك الشخصي أثناء تسجيل الدخول');
    }

    const nextPermissions = sanitizePermissions(
      nextRole,
      dto.permissions !== undefined
        ? dto.permissions
        : templatePerms !== undefined
          ? templatePerms
          : current.permissions,
    );
    const nextSites =
      dto.allowedSiteIds !== undefined
        ? Array.from(new Set(dto.allowedSiteIds.filter(Boolean)))
        : current.allowedSiteIds;

    await this.db.execute(
      `UPDATE users SET
        full_name = ?,
        email = ?,
        phone = ?,
        role = ?,
        permissions = ?,
        allowed_site_ids = ?,
        is_active = ?
      WHERE id = ?`,
      [
        dto.fullName !== undefined ? dto.fullName.trim() : current.fullName,
        nextEmail,
        dto.phone !== undefined ? dto.phone.trim() : current.phone,
        nextRole,
        JSON.stringify(nextPermissions),
        JSON.stringify(nextSites),
        nextIsActive ? 1 : 0,
        id,
      ],
    );

    return (await this.authService.findSafeUserById(id))!;
  }

  async resetPassword(id: string, dto: ResetUserPasswordDto) {
    const existing = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM users WHERE id = ?',
      [id],
    );
    if (!existing) {
      throw new NotFoundException('المستخدم غير موجود');
    }

    const newHash = this.authService.hashPassword(dto.newPassword);
    await this.db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [
      newHash,
      id,
    ]);
    return { ok: true, message: 'تمت إعادة تعيين كلمة المرور بنجاح' };
  }

  async remove(id: string, actor: SafeUser) {
    if (actor.id === id) {
      throw new BadRequestException('لا يمكنك حذف حسابك الشخصي أثناء استخدامه');
    }

    const existingRow = await this.db.queryOne<DbUserRow>(
      'SELECT * FROM users WHERE id = ?',
      [id],
    );
    if (!existingRow) {
      throw new NotFoundException('المستخدم غير موجود');
    }

    if (existingRow.role === 'super_admin' && existingRow.is_active === 1) {
      const otherAdmins = await this.countActiveSuperAdmins(id);
      if (otherAdmins === 0) {
        throw new BadRequestException('لا يمكن حذف آخر مدير عام نشط في النظام');
      }
    }

    await this.db.execute('DELETE FROM users WHERE id = ?', [id]);
    return { ok: true, deletedId: id };
  }
}
