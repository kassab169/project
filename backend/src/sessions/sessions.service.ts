import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class SessionsService {
  constructor(private readonly db: DatabaseService) {}

  private mapSession(r: Record<string, unknown>) {
    return {
      id: String(r.id),
      username: String(r.username),
      voucherCode: String(r.voucher_code),
      siteId: String(r.site_id),
      profileName: String(r.profile_name),
      ipAddress: String(r.ip_address),
      macAddress: String(r.mac_address),
      deviceName: String(r.device_name),
      uptimeSec: Number(r.uptime_sec),
      remainingSec: Number(r.remaining_sec),
      rxBytes: Number(r.rx_bytes),
      txBytes: Number(r.tx_bytes),
      rxRateKbps: Number(r.rx_rate_kbps),
      txRateKbps: Number(r.tx_rate_kbps),
      blocked: Boolean(Number(r.blocked)),
    };
  }

  async findAll(siteId?: string) {
    const sql =
      siteId && siteId !== 'all'
        ? 'SELECT * FROM sessions WHERE site_id = ?'
        : 'SELECT * FROM sessions';
    const rows = await this.db.queryAll(sql, siteId && siteId !== 'all' ? [siteId] : []);
    return rows.map((r) => this.mapSession(r));
  }

  async kick(id: string) {
    const row = await this.db.queryOne('SELECT site_id FROM sessions WHERE id = ?', [id]);
    if (!row) throw new NotFoundException('الجلسة غير موجودة');

    const siteId = String(row.site_id);
    await this.db.execute('DELETE FROM sessions WHERE id = ?', [id], false);
    await this.db.execute(
      'UPDATE sites SET active_users = MAX(0, active_users - 1) WHERE id = ?',
      [siteId],
      true,
    );
    return { ok: true, kickedId: id };
  }

  async toggleBlock(id: string) {
    const existing = await this.db.queryOne('SELECT id FROM sessions WHERE id = ?', [id]);
    if (!existing) throw new NotFoundException('الجلسة غير موجودة');

    await this.db.execute(
      'UPDATE sessions SET blocked = CASE WHEN blocked = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id],
      true,
    );
    const updated = await this.db.queryOne('SELECT * FROM sessions WHERE id = ?', [id]);
    return this.mapSession(updated!);
  }
}
