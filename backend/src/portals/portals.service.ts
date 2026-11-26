import { Injectable, NotFoundException } from '@nestjs/common';
import { sanitizeImageUrl } from '../common/sanitize-image-url';
import { DatabaseService } from '../database/database.service';
import { UpsertPortalDto } from './dto/portal.dto';

@Injectable()
export class PortalsService {
  constructor(private readonly db: DatabaseService) {}

  private mapPortal(r: Record<string, unknown>) {
    return {
      siteId: String(r.site_id),
      title: String(r.title),
      subtitle: String(r.subtitle),
      welcomeMessage: String(r.welcome_message),
      accentColor: String(r.accent_color),
      authMode: String(r.auth_mode),
      enableTrial: Boolean(Number(r.enable_trial)),
      trialMinutes: Number(r.trial_minutes),
      supportPhone: String(r.support_phone || ''),
      footerNote: String(r.footer_note || ''),
      clientLogoUrl: String(r.client_logo_url || ''),
    };
  }

  async findAll() {
    const rows = await this.db.queryAll('SELECT * FROM portals');
    return rows.map((r) => this.mapPortal(r));
  }

  async findBySite(siteId: string) {
    const row = await this.db.queryOne('SELECT * FROM portals WHERE site_id = ?', [siteId]);
    if (!row) throw new NotFoundException('إعدادات البوابة لهذا الموقع غير موجودة');
    return this.mapPortal(row);
  }

  async upsert(siteId: string, dto: UpsertPortalDto) {
    const site = await this.db.queryOne('SELECT id FROM sites WHERE id = ?', [siteId]);
    if (!site) throw new NotFoundException('الموقع غير موجود');

    const existing = await this.db.queryOne<{ client_logo_url?: string }>(
      'SELECT client_logo_url FROM portals WHERE site_id = ?',
      [siteId],
    );
    const clientLogoUrl =
      dto.clientLogoUrl !== undefined
        ? sanitizeImageUrl(dto.clientLogoUrl)
        : String(existing?.client_logo_url || '');

    await this.db.execute(
      `INSERT OR REPLACE INTO portals (
        site_id, title, subtitle, welcome_message, accent_color, auth_mode,
        enable_trial, trial_minutes, support_phone, footer_note, client_logo_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        siteId,
        dto.title.trim(),
        dto.subtitle.trim(),
        dto.welcomeMessage.trim(),
        dto.accentColor?.trim() || '#10B981',
        dto.authMode || 'voucher_only',
        dto.enableTrial !== false ? 1 : 0,
        dto.trialMinutes ?? 10,
        dto.supportPhone?.trim() || '',
        dto.footerNote?.trim() || '',
        clientLogoUrl,
      ],
    );

    return this.findBySite(siteId);
  }
}
