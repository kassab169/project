import { Injectable } from '@nestjs/common';
import { sanitizeImageUrl } from '../common/sanitize-image-url';
import { DatabaseService } from '../database/database.service';
import { UpdateSettingsDto } from './dto/settings.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly db: DatabaseService) {}

  async getSettings() {
    const sr = await this.db.queryOne('SELECT * FROM settings WHERE id = 1');
    if (!sr) {
      return {
        companyName: 'كوبرا للشبكات والحلول الذكية',
        englishName: 'Cobra Networks',
        phone: '01009402280',
        currency: 'ج.م',
        defaultSharePercent: 50,
        dnsPortal: 'cobra.wifi',
        logoUrl: '',
      };
    }
    return {
      companyName: String(sr.company_name),
      englishName: String(sr.english_name),
      phone: String(sr.phone),
      currency: String(sr.currency),
      defaultSharePercent: Number(sr.default_share_percent),
      dnsPortal: String(sr.dns_portal),
      logoUrl: String(sr.logo_url || ''),
    };
  }

  async updateSettings(dto: UpdateSettingsDto) {
    const existing = await this.getSettings();
    const logoUrl =
      dto.logoUrl !== undefined
        ? sanitizeImageUrl(dto.logoUrl)
        : existing.logoUrl;

    await this.db.execute(
      `INSERT OR REPLACE INTO settings (
        id, company_name, english_name, phone, currency, default_share_percent, dns_portal, logo_url
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
      [
        dto.companyName.trim(),
        dto.englishName.trim(),
        dto.phone.trim(),
        dto.currency.trim(),
        dto.defaultSharePercent,
        dto.dnsPortal.trim(),
        logoUrl,
      ],
    );
    return this.getSettings();
  }
}
