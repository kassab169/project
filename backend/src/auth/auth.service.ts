import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { DatabaseService } from '../database/database.service';
import { SettingsService } from '../settings/settings.service';
import { ChangePasswordDto, LoginDto } from './dto/auth.dto';
import {
  ALL_PERMISSIONS,
  BuiltinUserRole,
  PermissionKey,
  ROLE_LABELS,
  SafeUser,
  UserRole,
  sanitizePermissions,
} from './permissions';

export interface DbUserRow {
  id: string;
  full_name: string;
  username: string;
  email: string;
  phone: string;
  password_hash: string;
  role: string;
  permissions: string;
  allowed_site_ids: string;
  is_active: number;
  last_login_at: string | null;
  created_at: string;
  created_by: string | null;
}

interface TokenPayload {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

const EPHEMERAL_SECRET = crypto.randomBytes(32);

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly db: DatabaseService,
    private readonly settingsService: SettingsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.syncAdminFromEnv();
  }

  private async syncAdminFromEnv(): Promise<void> {
    const envPassword = (process.env.COBRA_ADMIN_PASSWORD || '').trim();
    if (envPassword.length < 6) {
      return;
    }
    const envUsername = (process.env.COBRA_ADMIN_USERNAME || 'admin')
      .trim()
      .toLowerCase();
    const envEmail = (process.env.COBRA_ADMIN_EMAIL || '').trim().toLowerCase();
    const envFullName = (
      process.env.COBRA_ADMIN_FULLNAME || 'المدير العام للنظام'
    ).trim();

    const existing = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM users WHERE LOWER(username) = ?',
      [envUsername],
    );
    const passwordHash = this.hashPassword(envPassword);
    const now = new Date().toISOString();

    if (!existing) {
      const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
      await this.db.execute(
        `INSERT INTO users (
          id, full_name, username, email, phone, password_hash, role,
          permissions, allowed_site_ids, is_active, last_login_at, created_at, created_by
        ) VALUES (?, ?, ?, ?, '', ?, 'super_admin', ?, '[]', 1, NULL, ?, 'env-seed')`,
        [
          id,
          envFullName,
          envUsername,
          envEmail,
          passwordHash,
          JSON.stringify([...ALL_PERMISSIONS]),
          now,
        ],
      );
    }
  }

  private getSigningKey(): Buffer {
    const envSecret = (process.env.COBRA_AUTH_SECRET || '').trim();
    if (envSecret.length >= 16) {
      return crypto.createHash('sha256').update(envSecret).digest();
    }
    return EPHEMERAL_SECRET;
  }

  hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `scrypt$${salt}$${derived}`;
  }

  verifyPassword(password: string, storedHash: string): boolean {
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') {
      return false;
    }
    const [, salt, hexHash] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, expected);
  }

  signToken(user: SafeUser): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: TokenPayload = {
      sub: user.id,
      role: user.role,
      iat: now,
      exp: now + 60 * 60 * 12,
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.getSigningKey())
      .update(encodedPayload)
      .digest('base64url');
    return `${encodedPayload}.${signature}`;
  }

  verifyToken(token: string): TokenPayload {
    const segments = token.split('.');
    if (segments.length !== 2) {
      throw new UnauthorizedException('رمز الجلسة غير صالح');
    }
    const [encodedPayload, signature] = segments;
    const expectedSig = crypto
      .createHmac('sha256', this.getSigningKey())
      .update(encodedPayload)
      .digest('base64url');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      throw new UnauthorizedException('رمز الجلسة غير موثوق أو منتهي الصلاحية');
    }

    let payload: TokenPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8'),
      ) as TokenPayload;
    } catch {
      throw new UnauthorizedException('تعذر قراءة رمز الجلسة');
    }

    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || !payload.exp || payload.exp < now) {
      throw new UnauthorizedException('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً');
    }
    return payload;
  }

  mapUserRow(row: DbUserRow, roleName?: string): SafeUser {
    const role = (row.role as UserRole) || 'viewer';
    let parsedPermissions: string[] = [];
    let parsedSites: string[] = [];
    try {
      parsedPermissions = JSON.parse(row.permissions || '[]') as string[];
    } catch {
      parsedPermissions = [];
    }
    try {
      parsedSites = JSON.parse(row.allowed_site_ids || '[]') as string[];
    } catch {
      parsedSites = [];
    }

    const resolvedRoleName =
      roleName ||
      (role in ROLE_LABELS ? ROLE_LABELS[role as BuiltinUserRole] : role);

    return {
      id: row.id,
      fullName: row.full_name,
      username: row.username,
      email: row.email || '',
      phone: row.phone || '',
      role,
      roleName: resolvedRoleName,
      permissions: sanitizePermissions(role, parsedPermissions),
      allowedSiteIds: Array.isArray(parsedSites) ? parsedSites : [],
      isActive: Boolean(row.is_active),
      lastLoginAt: row.last_login_at || null,
      createdAt: row.created_at,
      createdBy: row.created_by || null,
    };
  }

  async findSafeUserById(userId: string): Promise<SafeUser | null> {
    const row = await this.db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [
      userId,
    ]);
    if (!row) return null;
    const roleRow = await this.db.queryOne<{ name: string }>(
      'SELECT name FROM roles WHERE slug = ? LIMIT 1',
      [row.role],
    );
    return this.mapUserRow(row, roleRow?.name);
  }

  async getStatus() {
    const [countRow, settings] = await Promise.all([
      this.db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users'),
      this.settingsService.getSettings(),
    ]);
    const usersCount = Number(countRow?.count ?? 0);
    return {
      hasUsers: usersCount > 0,
      companyName: settings.companyName,
      englishName: settings.englishName,
      logoUrl: settings.logoUrl || '',
    };
  }

  async login(dto: LoginDto) {
    const identifier = (dto.identifier || dto.username || '').trim().toLowerCase();
    if (!identifier) {
      throw new BadRequestException('اسم المستخدم أو البريد الإلكتروني مطلوب');
    }

    const row = await this.db.queryOne<DbUserRow>(
      `SELECT * FROM users
       WHERE LOWER(username) = ?
          OR (email != '' AND LOWER(email) = ?)
       LIMIT 1`,
      [identifier, identifier],
    );

    if (!row || !this.verifyPassword(dto.password, row.password_hash)) {
      throw new UnauthorizedException(
        'اسم المستخدم / البريد الإلكتروني أو كلمة المرور غير صحيحة',
      );
    }

    if (!row.is_active) {
      throw new ForbiddenException('هذا الحساب معطل حالياً، راجع المدير العام');
    }

    const now = new Date().toISOString();
    await this.db.execute('UPDATE users SET last_login_at = ? WHERE id = ?', [
      now,
      row.id,
    ]);

    const roleRow = await this.db.queryOne<{ name: string }>(
      'SELECT name FROM roles WHERE slug = ? LIMIT 1',
      [row.role],
    );

    const user = this.mapUserRow({ ...row, last_login_at: now }, roleRow?.name);
    const accessToken = this.signToken(user);
    return { accessToken, user };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const row = await this.db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [
      userId,
    ]);
    if (!row) {
      throw new UnauthorizedException('المستخدم غير موجود');
    }
    if (!this.verifyPassword(dto.currentPassword, row.password_hash)) {
      throw new ForbiddenException('كلمة المرور الحالية غير صحيحة');
    }
    const newHash = this.hashPassword(dto.newPassword);
    await this.db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [
      newHash,
      userId,
    ]);
    return { ok: true, message: 'تم تحديث كلمة المرور بنجاح' };
  }

  hasPermission(user: SafeUser, required: PermissionKey[]): boolean {
    if (user.role === 'super_admin') return true;
    return required.every((perm) => user.permissions.includes(perm));
  }
}
