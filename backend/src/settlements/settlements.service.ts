import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateSettlementDto, UpdateSettlementStatusDto } from './dto/settlement.dto';

@Injectable()
export class SettlementsService {
  constructor(private readonly db: DatabaseService) {}

  private mapSettlement(r: Record<string, unknown>) {
    return {
      id: String(r.id),
      siteId: String(r.site_id),
      periodLabel: String(r.period_label),
      vouchersSold: Number(r.vouchers_sold),
      grossSales: Number(r.gross_sales),
      cobraShare: Number(r.cobra_share),
      venueShare: Number(r.venue_share),
      status: String(r.status),
      createdAt: String(r.created_at),
      notes: String(r.notes || ''),
    };
  }

  async findAll(siteId?: string) {
    const sql =
      siteId && siteId !== 'all'
        ? 'SELECT * FROM settlements WHERE site_id = ? ORDER BY created_at DESC'
        : 'SELECT * FROM settlements ORDER BY created_at DESC';
    const rows = await this.db.queryAll(sql, siteId && siteId !== 'all' ? [siteId] : []);
    return rows.map((r) => this.mapSettlement(r));
  }

  async create(dto: CreateSettlementDto) {
    const site = await this.db.queryOne('SELECT id, venue_share_percent FROM sites WHERE id = ?', [
      dto.siteId,
    ]);
    if (!site) throw new BadRequestException('الموقع غير موجود في قاعدة البيانات');

    const venuePercent = Number(site.venue_share_percent ?? 50);
    const gross = Number(dto.grossSales);
    const venueShare = Math.round((gross * venuePercent) / 100);
    const cobraShare = gross - venueShare;
    const id = `set-${Date.now()}`;
    const createdAt = new Date().toISOString();

    await this.db.execute(
      `INSERT INTO settlements (
        id, site_id, period_label, vouchers_sold, gross_sales, cobra_share, venue_share, status, created_at, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        dto.siteId,
        dto.periodLabel?.trim() || 'تسوية أسبوعية',
        dto.vouchersSold ?? 0,
        gross,
        cobraShare,
        venueShare,
        'pending',
        createdAt,
        dto.notes?.trim() || '',
      ],
    );

    const created = await this.db.queryOne('SELECT * FROM settlements WHERE id = ?', [id]);
    return this.mapSettlement(created!);
  }

  async updateStatus(id: string, dto: UpdateSettlementStatusDto) {
    const existing = await this.db.queryOne('SELECT id FROM settlements WHERE id = ?', [id]);
    if (!existing) throw new NotFoundException('التسوية غير موجودة');

    await this.db.execute('UPDATE settlements SET status = ? WHERE id = ?', [dto.status, id]);
    const updated = await this.db.queryOne('SELECT * FROM settlements WHERE id = ?', [id]);
    return this.mapSettlement(updated!);
  }
}
