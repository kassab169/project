import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GenerateVouchersDto, UpdateVoucherDto } from './dto/voucher.dto';

@Injectable()
export class VouchersService {
  constructor(private readonly db: DatabaseService) {}

  private mapVoucher(r: Record<string, unknown>) {
    return {
      id: String(r.id),
      code: String(r.code),
      pin: String(r.pin),
      siteId: String(r.site_id),
      profileId: String(r.profile_id),
      batchId: String(r.batch_id),
      status: String(r.status),
      createdAt: String(r.created_at),
      activatedAt: r.activated_at ? String(r.activated_at) : undefined,
      usedBytes: Number(r.used_bytes),
      macAddress: r.mac_address ? String(r.mac_address) : undefined,
      price: Number(r.price),
    };
  }

  private mapBatch(r: Record<string, unknown>) {
    return {
      id: String(r.id),
      name: String(r.name),
      siteId: String(r.site_id),
      profileId: String(r.profile_id),
      quantity: Number(r.quantity),
      prefix: String(r.prefix),
      codeLength: Number(r.code_length),
      charMode: String(r.char_mode),
      createdAt: String(r.created_at),
      totalValue: Number(r.total_value),
    };
  }

  private randomToken(length: number, mode: 'numeric' | 'alphanumeric'): string {
    const charset =
      mode === 'numeric' ? '0123456789' : 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < length; i++) {
      out += charset[Math.floor(Math.random() * charset.length)];
    }
    return out;
  }

  async findAll(siteId?: string, status?: string, batchId?: string) {
    const where: string[] = [];
    const params: (string | number | null)[] = [];

    if (siteId && siteId !== 'all') {
      where.push('site_id = ?');
      params.push(siteId);
    }
    if (status && status !== 'all') {
      where.push('status = ?');
      params.push(status);
    }
    if (batchId) {
      where.push('batch_id = ?');
      params.push(batchId);
    }

    const sql =
      where.length > 0
        ? `SELECT * FROM vouchers WHERE ${where.join(' AND ')} ORDER BY created_at DESC, rowid ASC`
        : 'SELECT * FROM vouchers ORDER BY created_at DESC, rowid ASC';

    const rows = await this.db.queryAll(sql, params);
    return rows.map((r) => this.mapVoucher(r));
  }

  async findBatches(siteId?: string) {
    const sql =
      siteId && siteId !== 'all'
        ? 'SELECT * FROM batches WHERE site_id = ? ORDER BY created_at DESC'
        : 'SELECT * FROM batches ORDER BY created_at DESC';
    const rows = await this.db.queryAll(sql, siteId && siteId !== 'all' ? [siteId] : []);
    return rows.map((r) => this.mapBatch(r));
  }

  async generate(dto: GenerateVouchersDto) {
    const site = await this.db.queryOne('SELECT id FROM sites WHERE id = ?', [dto.siteId]);
    if (!site) throw new BadRequestException('الموقع غير موجود في قاعدة البيانات');

    const profile = await this.db.queryOne('SELECT id, name, price FROM profiles WHERE id = ?', [
      dto.profileId,
    ]);
    if (!profile) throw new BadRequestException('الباقة غير موجودة في قاعدة البيانات');

    const prefix = (dto.prefix ?? 'CB-').trim();
    const codeLength = dto.codeLength ?? 6;
    const charMode = dto.charMode ?? 'numeric';
    const price = Number(profile.price);
    const createdAt = new Date().toISOString();
    const batchId = `batch-${Date.now()}`;
    const batchName =
      dto.batchName?.trim() ||
      `دفعة ${String(profile.name)} (${new Date().toLocaleDateString('ar-EG')})`;

    const existingRows = await this.db.queryAll<{ code: string }>('SELECT code FROM vouchers');
    const existingCodes = new Set(existingRows.map((r) => r.code));

    const batch = {
      id: batchId,
      name: batchName,
      siteId: dto.siteId,
      profileId: dto.profileId,
      quantity: dto.quantity,
      prefix,
      codeLength,
      charMode,
      createdAt,
      totalValue: dto.quantity * price,
    };

    const vouchers: ReturnType<VouchersService['mapVoucher']>[] = [];
    const db = await this.db.getConnection();
    db.run('BEGIN TRANSACTION');
    try {
      db.run(
        `INSERT INTO batches (
          id, name, site_id, profile_id, quantity, prefix, code_length, char_mode, created_at, total_value
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          batch.id,
          batch.name,
          batch.siteId,
          batch.profileId,
          batch.quantity,
          batch.prefix,
          batch.codeLength,
          batch.charMode,
          batch.createdAt,
          batch.totalValue,
        ],
      );

      const stmt = db.prepare(
        `INSERT INTO vouchers (
          id, code, pin, site_id, profile_id, batch_id, status, created_at, activated_at, used_bytes, mac_address, price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );

      for (let i = 0; i < dto.quantity; i++) {
        let code = `${prefix}${this.randomToken(codeLength, charMode)}`;
        while (existingCodes.has(code)) {
          code = `${prefix}${this.randomToken(codeLength, charMode)}`;
        }
        existingCodes.add(code);

        const id = `v-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const pin = this.randomToken(4, 'numeric');

        stmt.run([
          id,
          code,
          pin,
          dto.siteId,
          dto.profileId,
          batchId,
          'unused',
          createdAt,
          null,
          0,
          null,
          price,
        ]);

        vouchers.push({
          id,
          code,
          pin,
          siteId: dto.siteId,
          profileId: dto.profileId,
          batchId,
          status: 'unused',
          createdAt,
          activatedAt: undefined,
          usedBytes: 0,
          macAddress: undefined,
          price,
        });
      }
      stmt.free();
      db.run('COMMIT');
    } catch (err) {
      db.run('ROLLBACK');
      throw err;
    }

    this.db.persist();
    return { batch, vouchers };
  }

  async updateVoucher(id: string, dto: UpdateVoucherDto) {
    const existing = await this.db.queryOne('SELECT * FROM vouchers WHERE id = ?', [id]);
    if (!existing) throw new NotFoundException('الكارت غير موجود');

    if (dto.status) {
      await this.db.execute('UPDATE vouchers SET status = ? WHERE id = ?', [dto.status, id], false);
    }
    if (dto.resetMac) {
      await this.db.execute('UPDATE vouchers SET mac_address = NULL WHERE id = ?', [id], false);
    }
    this.db.persist();

    const updated = await this.db.queryOne('SELECT * FROM vouchers WHERE id = ?', [id]);
    return this.mapVoucher(updated!);
  }

  async deleteBatch(batchId: string) {
    const existing = await this.db.queryOne('SELECT id FROM batches WHERE id = ?', [batchId]);
    if (!existing) throw new NotFoundException('الدفعة غير موجودة');

    await this.db.execute('DELETE FROM vouchers WHERE batch_id = ?', [batchId], false);
    await this.db.execute('DELETE FROM batches WHERE id = ?', [batchId], true);
    return { ok: true, deletedBatchId: batchId };
  }
}
