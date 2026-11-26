import 'dotenv/config';
import * as crypto from 'crypto';
import * as readline from 'readline';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AuthService } from './auth/auth.service';
import { ALL_PERMISSIONS } from './auth/permissions';
import { DatabaseService } from './database/database.service';

function readArg(flag: string): string {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1].trim();
  }
  return '';
}

function promptLine(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans.trim());
    });
  });
}

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const db = app.get(DatabaseService);
  const auth = app.get(AuthService);

  let username =
    readArg('--username') ||
    (process.env.COBRA_ADMIN_USERNAME || '').trim() ||
    'admin';
  let email =
    readArg('--email') || (process.env.COBRA_ADMIN_EMAIL || '').trim();
  let fullName =
    readArg('--name') ||
    (process.env.COBRA_ADMIN_FULLNAME || '').trim() ||
    'المدير العام للنظام';
  let password =
    readArg('--password') || (process.env.COBRA_ADMIN_PASSWORD || '').trim();

  if (!password) {
    username = (await promptLine(`Username [${username}]: `)) || username;
    email = (await promptLine(`Email [${email || 'optional'}]: `)) || email;
    fullName = (await promptLine(`Full Name [${fullName}]: `)) || fullName;
    password = await promptLine('Password (min 6 chars): ');
  }

  if (password.length < 6) {
    console.error('Error: Password must be at least 6 characters.');
    await app.close();
    process.exit(1);
  }

  const normalizedUsername = username.toLowerCase();
  const normalizedEmail = email.toLowerCase();
  const hash = auth.hashPassword(password);
  const now = new Date().toISOString();

  const existing = await db.queryOne<{ id: string }>(
    'SELECT id FROM users WHERE LOWER(username) = ?',
    [normalizedUsername],
  );

  if (existing) {
    await db.execute(
      `UPDATE users SET full_name = ?, email = ?, password_hash = ?, role = 'super_admin', permissions = ?, is_active = 1 WHERE id = ?`,
      [
        fullName,
        normalizedEmail,
        hash,
        JSON.stringify([...ALL_PERMISSIONS]),
        existing.id,
      ],
    );
    console.log(`Updated super_admin account "${normalizedUsername}" in SQLite.`);
  } else {
    const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
    await db.execute(
      `INSERT INTO users (
        id, full_name, username, email, phone, password_hash, role,
        permissions, allowed_site_ids, is_active, last_login_at, created_at, created_by
      ) VALUES (?, ?, ?, ?, '', ?, 'super_admin', ?, '[]', 1, NULL, ?, 'cli-seed')`,
      [
        id,
        fullName,
        normalizedUsername,
        normalizedEmail,
        hash,
        JSON.stringify([...ALL_PERMISSIONS]),
        now,
      ],
    );
    console.log(`Created super_admin account "${normalizedUsername}" in SQLite.`);
  }

  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
