import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateProfileDto, UpdateProfileDto } from './dto/profile.dto';

@Injectable()
export class ProfilesService {
  constructor(private readonly db: DatabaseService) {}

  private mapProfile(r: Record<string, unknown>) {
    return {
      id: String(r.id),
      name: String(r.name),
      routerProfileCode: String(r.router_profile_code),
      price: Number(r.price),
      validityLabel: String(r.validity_label),
      uptimeLimit: String(r.uptime_limit),
      dataLimitMb: Number(r.data_limit_mb),
      rateLimit: String(r.rate_limit),
      burstLimit: String(r.burst_limit || ''),
      sharedUsers: Number(r.shared_users),
      macCookieTimeout: String(r.mac_cookie_timeout),
      description: String(r.description || ''),
    };
  }

  async findAll() {
    const rows = await this.db.queryAll('SELECT * FROM profiles ORDER BY price ASC');
    return rows.map((r) => this.mapProfile(r));
  }

  async findOne(id: string) {
    const row = await this.db.queryOne('SELECT * FROM profiles WHERE id = ?', [id]);
    if (!row) throw new NotFoundException('الباقة غير موجودة');
    return this.mapProfile(row);
  }

  async create(dto: CreateProfileDto) {
    const id = `prof-${Date.now()}`;
    await this.db.execute(
      `INSERT INTO profiles (
        id, name, router_profile_code, price, validity_label, uptime_limit, data_limit_mb,
        rate_limit, burst_limit, shared_users, mac_cookie_timeout, description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        dto.name.trim(),
        dto.routerProfileCode.trim(),
        Number(dto.price),
        dto.validityLabel.trim(),
        dto.uptimeLimit.trim(),
        dto.dataLimitMb ?? 0,
        dto.rateLimit.trim(),
        dto.burstLimit?.trim() || '',
        dto.sharedUsers ?? 1,
        dto.macCookieTimeout?.trim() || '6h',
        dto.description?.trim() || '',
      ],
    );
    return this.findOne(id);
  }

  async update(id: string, dto: UpdateProfileDto) {
    await this.findOne(id);
    const fields: string[] = [];
    const params: (string | number | null)[] = [];

    if (dto.name !== undefined) {
      fields.push('name = ?');
      params.push(dto.name.trim());
    }
    if (dto.routerProfileCode !== undefined) {
      fields.push('router_profile_code = ?');
      params.push(dto.routerProfileCode.trim());
    }
    if (dto.price !== undefined) {
      fields.push('price = ?');
      params.push(Number(dto.price));
    }
    if (dto.validityLabel !== undefined) {
      fields.push('validity_label = ?');
      params.push(dto.validityLabel.trim());
    }
    if (dto.uptimeLimit !== undefined) {
      fields.push('uptime_limit = ?');
      params.push(dto.uptimeLimit.trim());
    }
    if (dto.dataLimitMb !== undefined) {
      fields.push('data_limit_mb = ?');
      params.push(dto.dataLimitMb);
    }
    if (dto.rateLimit !== undefined) {
      fields.push('rate_limit = ?');
      params.push(dto.rateLimit.trim());
    }
    if (dto.burstLimit !== undefined) {
      fields.push('burst_limit = ?');
      params.push(dto.burstLimit.trim());
    }
    if (dto.sharedUsers !== undefined) {
      fields.push('shared_users = ?');
      params.push(dto.sharedUsers);
    }
    if (dto.macCookieTimeout !== undefined) {
      fields.push('mac_cookie_timeout = ?');
      params.push(dto.macCookieTimeout.trim());
    }
    if (dto.description !== undefined) {
      fields.push('description = ?');
      params.push(dto.description.trim());
    }

    if (fields.length > 0) {
      params.push(id);
      await this.db.execute(`UPDATE profiles SET ${fields.join(', ')} WHERE id = ?`, params);
    }
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.execute('DELETE FROM profiles WHERE id = ?', [id]);
    return { ok: true, deletedId: id };
  }
}
