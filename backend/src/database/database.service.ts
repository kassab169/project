import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import initSqlJs, { Database, SqlJsStatic } from 'sql.js';

@Injectable()
export class DatabaseService implements OnModuleInit {
  private sqlStatic: SqlJsStatic | null = null;
  private db: Database | null = null;

  private getBackendRoot(): string {
    const fromDist = path.resolve(__dirname, '..', '..');
    if (fs.existsSync(path.join(fromDist, 'package.json'))) {
      return fromDist;
    }
    return process.cwd();
  }

  getDbPath(): string {
    const root = this.getBackendRoot();
    if (process.env.COBRA_DB_PATH) {
      return path.resolve(root, process.env.COBRA_DB_PATH);
    }
    return path.resolve(root, 'data', 'cobra.db');
  }

  async onModuleInit(): Promise<void> {
    await this.getConnection();
  }

  private async getSqlJs(): Promise<SqlJsStatic> {
    if (this.sqlStatic) return this.sqlStatic;
    const root = this.getBackendRoot();
    const wasmDir = path.resolve(root, 'node_modules', 'sql.js', 'dist');
    this.sqlStatic = await initSqlJs({
      useOldExtensionFunctions: false,
      locateFile: (file: string) => {
        const candidate = path.join(wasmDir, file);
        return fs.existsSync(candidate) ? candidate : file;
      },
    });
    return this.sqlStatic;
  }

  async getConnection(): Promise<Database> {
    if (this.db) return this.db;
    const SQL = await this.getSqlJs();
    const root = this.getBackendRoot();
    const dbPath = this.getDbPath();
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(dbPath)) {
      const buffer = fs.readFileSync(dbPath);
      this.db = new SQL.Database(new Uint8Array(buffer));
      this.db.run('PRAGMA foreign_keys = ON;');
      this.ensureAuthTables(this.db);
      return this.db;
    }

    this.db = new SQL.Database();
    const schemaPath = path.resolve(root, 'sql', 'schema.sql');
    const seedPath = path.resolve(root, 'sql', 'seed.sql');
    if (fs.existsSync(schemaPath)) {
      this.db.run(fs.readFileSync(schemaPath, 'utf-8'));
    }
    if (fs.existsSync(seedPath)) {
      this.db.run(fs.readFileSync(seedPath, 'utf-8'));
    }
    this.ensureAuthTables(this.db);
    this.persist();
    return this.db;
  }

  private ensureAuthTables(db: Database): void {
    db.run(`
      CREATE TABLE IF NOT EXISTS roles (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL DEFAULT '',
        permissions TEXT NOT NULL DEFAULT '[]',
        is_system INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'viewer',
        permissions TEXT NOT NULL DEFAULT '[]',
        allowed_site_ids TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 1,
        last_login_at TEXT,
        created_at TEXT NOT NULL,
        created_by TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
      CREATE INDEX IF NOT EXISTS idx_roles_slug ON roles(slug);
    `);

    const ensureColumn = (table: string, column: string, ddl: string) => {
      const infoStmt = db.prepare(`PRAGMA table_info(${table})`);
      let found = false;
      while (infoStmt.step()) {
        const col = infoStmt.getAsObject() as { name?: string };
        if (col.name === column) {
          found = true;
          break;
        }
      }
      infoStmt.free();
      if (!found) {
        db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
      }
    };

    ensureColumn('settings', 'logo_url', `TEXT NOT NULL DEFAULT ''`);
    ensureColumn('portals', 'client_logo_url', `TEXT NOT NULL DEFAULT ''`);

    const countStmt = db.prepare('SELECT COUNT(*) as cnt FROM roles');
    let rolesCount = 0;
    if (countStmt.step()) {
      rolesCount = Number((countStmt.getAsObject() as { cnt?: number }).cnt ?? 0);
    }
    countStmt.free();

    if (rolesCount === 0) {
      const now = new Date().toISOString();
      const defaults: Array<[string, string, string, string, string[], number]> = [
        [
          'role-super-admin',
          'super_admin',
          'المدير العام (كامل الصلاحيات)',
          'صلاحيات كاملة لإدارة النظام والمستخدمين والراوترات والحسابات',
          [
            'dashboard.view',
            'sites.view',
            'sites.manage',
            'vouchers.view',
            'vouchers.generate',
            'vouchers.manage',
            'profiles.view',
            'profiles.manage',
            'sessions.view',
            'sessions.manage',
            'finance.view',
            'finance.manage',
            'portal.view',
            'portal.manage',
            'settings.manage',
            'users.view',
            'users.manage',
          ],
          1,
        ],
        [
          'role-network-engineer',
          'network_engineer',
          'مهندس شبكات MikroTik',
          'إدارة الراوترات والباقات والجلسات النشطة وصفحات الدخول',
          [
            'dashboard.view',
            'sites.view',
            'sites.manage',
            'profiles.view',
            'profiles.manage',
            'sessions.view',
            'sessions.manage',
            'portal.view',
            'portal.manage',
            'vouchers.view',
          ],
          0,
        ],
        [
          'role-cashier',
          'cashier',
          'كاشير ومبيعات الكروت',
          'توليد وطباعة وإدارة كروت الإنترنت ومتابعة الباقات والمبيعات',
          [
            'dashboard.view',
            'vouchers.view',
            'vouchers.generate',
            'vouchers.manage',
            'profiles.view',
            'sessions.view',
            'finance.view',
          ],
          0,
        ],
        [
          'role-venue-partner',
          'venue_partner',
          'شريك / مدير موقع',
          'متابعة الكروت والجلسات والتسويات المالية الخاصة بالموقع فقط',
          ['dashboard.view', 'sites.view', 'vouchers.view', 'sessions.view', 'finance.view'],
          0,
        ],
        [
          'role-viewer',
          'viewer',
          'مراقب تقارير فقط',
          'عرض التقارير والإحصائيات بدون صلاحية التعديل أو الحذف',
          [
            'dashboard.view',
            'sites.view',
            'vouchers.view',
            'profiles.view',
            'sessions.view',
            'finance.view',
          ],
          0,
        ],
      ];

      for (const [id, slug, name, description, perms, isSystem] of defaults) {
        db.run(
          `INSERT INTO roles (id, slug, name, description, permissions, is_system, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, slug, name, description, JSON.stringify(perms), isSystem, now, now],
        );
      }
    }
  }

  persist(): void {
    if (!this.db) return;
    const dbPath = this.getDbPath();
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const binary = Buffer.from(this.db.export());
    const tmp = `${dbPath}.tmp`;
    fs.writeFileSync(tmp, binary);
    fs.renameSync(tmp, dbPath);
  }

  async queryAll<T = Record<string, unknown>>(
    sql: string,
    params: (string | number | null)[] = [],
  ): Promise<T[]> {
    const db = await this.getConnection();
    const stmt = db.prepare(sql);
    if (params.length > 0) {
      stmt.bind(params);
    }
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as unknown as T);
    }
    stmt.free();
    return rows;
  }

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    params: (string | number | null)[] = [],
  ): Promise<T | null> {
    const rows = await this.queryAll<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(
    sql: string,
    params: (string | number | null)[] = [],
    autoPersist = true,
  ): Promise<void> {
    const db = await this.getConnection();
    db.run(sql, params);
    if (autoPersist) {
      this.persist();
    }
  }

  async exportBinary(): Promise<Buffer> {
    const db = await this.getConnection();
    return Buffer.from(db.export());
  }

  async resetFromSchema(): Promise<Database> {
    const SQL = await this.getSqlJs();
    const fresh = new SQL.Database();
    const schemaPath = path.resolve(this.getBackendRoot(), 'sql', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      fresh.run(fs.readFileSync(schemaPath, 'utf-8'));
    }
    this.db = fresh;
    return this.db;
  }
}
