import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import * as fs from 'fs';
import {
  CurrentUser,
  Public,
  RequirePermissions,
} from './auth/decorators/auth.decorators';
import type { SafeUser } from './auth/permissions';
import { DatabaseService } from './database/database.service';
import { PortalsService } from './portals/portals.service';
import { ProfilesService } from './profiles/profiles.service';
import { SessionsService } from './sessions/sessions.service';
import { SettingsService } from './settings/settings.service';
import { SettlementsService } from './settlements/settlements.service';
import { SitesService } from './sites/sites.service';
import { VouchersService } from './vouchers/vouchers.service';

@ApiTags('System & Backup')
@Controller()
export class AppController {
  constructor(
    private readonly db: DatabaseService,
    private readonly sitesService: SitesService,
    private readonly profilesService: ProfilesService,
    private readonly vouchersService: VouchersService,
    private readonly sessionsService: SessionsService,
    private readonly settlementsService: SettlementsService,
    private readonly portalsService: PortalsService,
    private readonly settingsService: SettingsService,
  ) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'فحص حالة السيرفر وقاعدة بيانات SQLite المحلية' })
  async health() {
    const dbPath = this.db.getDbPath();
    const sizeBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    const sitesCount = await this.db.queryOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM sites',
    );
    return {
      ok: true,
      service: 'Cobra MikroTik NestJS API',
      engine: 'sqlite (local binary .db)',
      dbSizeBytes: sizeBytes,
      sitesCount: Number(sitesCount?.count ?? 0),
      timestamp: new Date().toISOString(),
    };
  }

  @ApiBearerAuth()
  @Get('bootstrap')
  @ApiOperation({ summary: 'جلب بيانات النظام المصرح بها للمستخدم الحالي (Bootstrap)' })
  async bootstrap(@CurrentUser() user: SafeUser) {
    const can = (perm: SafeUser['permissions'][number]) =>
      user.role === 'super_admin' || user.permissions.includes(perm);

    const [
      allSites,
      allProfiles,
      allBatches,
      allVouchers,
      allSessions,
      allSettlements,
      portalsList,
      settings,
      trafficRows,
    ] = await Promise.all([
      can('sites.view') || can('dashboard.view') || can('vouchers.view') || can('sessions.view') || can('finance.view') || can('portal.view')
        ? this.sitesService.findAll()
        : Promise.resolve([]),
      can('profiles.view') || can('vouchers.view')
        ? this.profilesService.findAll()
        : Promise.resolve([]),
      can('vouchers.view') ? this.vouchersService.findBatches() : Promise.resolve([]),
      can('vouchers.view') ? this.vouchersService.findAll() : Promise.resolve([]),
      can('sessions.view') ? this.sessionsService.findAll() : Promise.resolve([]),
      can('finance.view') ? this.settlementsService.findAll() : Promise.resolve([]),
      can('portal.view') ? this.portalsService.findAll() : Promise.resolve([]),
      this.settingsService.getSettings(),
      can('dashboard.view')
        ? this.db.queryAll('SELECT * FROM traffic_history ORDER BY id ASC')
        : Promise.resolve([]),
    ]);

    const hasSiteFilter =
      user.role !== 'super_admin' && user.allowedSiteIds.length > 0;
    const allowedSet = new Set(user.allowedSiteIds);

    const sites = hasSiteFilter
      ? allSites.filter((s) => allowedSet.has(s.id))
      : allSites;
    const batches = hasSiteFilter
      ? allBatches.filter((b) => allowedSet.has(b.siteId))
      : allBatches;
    const vouchers = hasSiteFilter
      ? allVouchers.filter((v) => allowedSet.has(v.siteId))
      : allVouchers;
    const sessions = hasSiteFilter
      ? allSessions.filter((s) => allowedSet.has(s.siteId))
      : allSessions;
    const settlements = hasSiteFilter
      ? allSettlements.filter((s) => allowedSet.has(s.siteId))
      : allSettlements;

    const portals: Record<string, (typeof portalsList)[number]> = {};
    for (const portal of portalsList) {
      if (!hasSiteFilter || allowedSet.has(portal.siteId)) {
        portals[portal.siteId] = portal;
      }
    }

    const trafficHistory = trafficRows.map((r) => ({
      time: String(r.time),
      downloadMbps: Number(r.download_mbps),
      uploadMbps: Number(r.upload_mbps),
      activeUsers: Number(r.active_users),
    }));

    return {
      sites,
      profiles: allProfiles,
      batches,
      vouchers,
      sessions,
      settlements,
      portals,
      settings,
      trafficHistory,
    };
  }

  @ApiBearerAuth()
  @RequirePermissions('settings.manage')
  @Get('backup')
  @ApiOperation({ summary: 'تصدير نسخة احتياطية كاملة بصيغة JSON' })
  async exportJson(@CurrentUser() user: SafeUser, @Res() res: Response) {
    const data = await this.bootstrap(user);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cobra-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    );
    res.send(JSON.stringify(data, null, 2));
  }

  @ApiBearerAuth()
  @RequirePermissions('settings.manage')
  @Get('backup/sqlite')
  @ApiOperation({ summary: 'تحميل ملف قاعدة البيانات cobra.db مباشرة' })
  async exportSqlite(@Res() res: Response) {
    const buffer = await this.db.exportBinary();
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cobra-${new Date().toISOString().slice(0, 10)}.db"`,
    );
    res.send(buffer);
  }

  @ApiBearerAuth()
  @RequirePermissions('settings.manage')
  @Post('backup/restore')
  @ApiOperation({ summary: 'استعادة نسخة احتياطية JSON واستبدال قاعدة البيانات' })
  async restoreBackup(
    @CurrentUser() user: SafeUser,
    @Body() payload: Record<string, any>,
  ) {
    if (!payload || !Array.isArray(payload.sites) || !Array.isArray(payload.profiles)) {
      throw new BadRequestException('ملف النسخة الاحتياطية غير صالح');
    }

    // Preserve existing roles, user accounts & password hashes across data restore
    const [existingRoles, existingUsers] = await Promise.all([
      this.db.queryAll<Record<string, any>>('SELECT * FROM roles'),
      this.db.queryAll<Record<string, any>>('SELECT * FROM users'),
    ]);

    const newDb = await this.db.resetFromSchema();
    newDb.run('BEGIN TRANSACTION');
    try {
      for (const r of existingRoles) {
        newDb.run(
          `INSERT INTO roles (
            id, slug, name, description, permissions, is_system, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            r.id,
            r.slug,
            r.name,
            r.description || '',
            r.permissions || '[]',
            r.is_system ?? 0,
            r.created_at,
            r.updated_at,
          ],
        );
      }

      for (const u of existingUsers) {
        newDb.run(
          `INSERT INTO users (
            id, full_name, username, email, phone, password_hash, role,
            permissions, allowed_site_ids, is_active, last_login_at, created_at, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            u.id,
            u.full_name,
            u.username,
            u.email || '',
            u.phone || '',
            u.password_hash,
            u.role,
            u.permissions,
            u.allowed_site_ids || '[]',
            u.is_active ?? 1,
            u.last_login_at || null,
            u.created_at,
            u.created_by || null,
          ],
        );
      }

      const s = payload.settings || {
        companyName: 'كوبرا للشبكات والحلول الذكية',
        englishName: 'Cobra Networks',
        phone: '01009402280',
        currency: 'ج.م',
        defaultSharePercent: 50,
        dnsPortal: 'cobra.wifi',
        logoUrl: '',
      };
      newDb.run(
        `INSERT OR REPLACE INTO settings (id, company_name, english_name, phone, currency, default_share_percent, dns_portal, logo_url)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
        [s.companyName, s.englishName, s.phone, s.currency, s.defaultSharePercent, s.dnsPortal, s.logoUrl || ''],
      );

      for (const site of payload.sites) {
        newDb.run(
          `INSERT INTO sites (
            id, name, type, city, router_model, host_ip, api_port, username, hotspot_domain, ssid,
            status, cpu_load, memory_usage, uptime, active_users, max_users, rx_mbps, tx_mbps,
            wan_limit_mbps, isp_provider, wan_interface, tunnel_type, venue_share_percent,
            contact_name, contact_phone, last_sync_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            site.id, site.name, site.type, site.city, site.routerModel, site.hostIp, site.apiPort,
            site.username, site.hotspotDomain, site.ssid, site.status, site.cpuLoad, site.memoryUsage,
            site.uptime, site.activeUsers, site.maxUsers, site.rxMbps, site.txMbps, site.wanLimitMbps,
            site.ispProvider || '', site.wanInterface || 'ether1-WAN', site.tunnelType || 'WireGuard (إدارة فقط)',
            site.venueSharePercent, site.contactName || '', site.contactPhone || '', site.lastSyncAt,
          ],
        );
      }

      for (const p of payload.profiles) {
        newDb.run(
          `INSERT INTO profiles (
            id, name, router_profile_code, price, validity_label, uptime_limit, data_limit_mb,
            rate_limit, burst_limit, shared_users, mac_cookie_timeout, description
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id, p.name, p.routerProfileCode, p.price, p.validityLabel, p.uptimeLimit,
            p.dataLimitMb, p.rateLimit, p.burstLimit || '', p.sharedUsers, p.macCookieTimeout, p.description || '',
          ],
        );
      }

      for (const b of payload.batches || []) {
        newDb.run(
          `INSERT INTO batches (id, name, site_id, profile_id, quantity, prefix, code_length, char_mode, created_at, total_value)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [b.id, b.name, b.siteId, b.profileId, b.quantity, b.prefix, b.codeLength, b.charMode, b.createdAt, b.totalValue],
        );
      }

      for (const v of payload.vouchers || []) {
        newDb.run(
          `INSERT INTO vouchers (id, code, pin, site_id, profile_id, batch_id, status, created_at, activated_at, used_bytes, mac_address, price)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [v.id, v.code, v.pin, v.siteId, v.profileId, v.batchId, v.status, v.createdAt, v.activatedAt || null, v.usedBytes, v.macAddress || null, v.price],
        );
      }

      for (const sess of payload.sessions || []) {
        newDb.run(
          `INSERT INTO sessions (id, username, voucher_code, site_id, profile_name, ip_address, mac_address, device_name, uptime_sec, remaining_sec, rx_bytes, tx_bytes, rx_rate_kbps, tx_rate_kbps, blocked)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [sess.id, sess.username, sess.voucherCode, sess.siteId, sess.profileName, sess.ipAddress, sess.macAddress, sess.deviceName, sess.uptimeSec, sess.remainingSec, sess.rxBytes, sess.txBytes, sess.rxRateKbps, sess.txRateKbps, sess.blocked ? 1 : 0],
        );
      }

      for (const set of payload.settlements || []) {
        newDb.run(
          `INSERT INTO settlements (id, site_id, period_label, vouchers_sold, gross_sales, cobra_share, venue_share, status, created_at, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [set.id, set.siteId, set.periodLabel, set.vouchersSold, set.grossSales, set.cobraShare, set.venueShare, set.status, set.createdAt, set.notes || ''],
        );
      }

      for (const portal of Object.values(payload.portals || {}) as Record<string, any>[]) {
        newDb.run(
          `INSERT INTO portals (site_id, title, subtitle, welcome_message, accent_color, auth_mode, enable_trial, trial_minutes, support_phone, footer_note, client_logo_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [portal.siteId, portal.title, portal.subtitle, portal.welcomeMessage, portal.accentColor, portal.authMode, portal.enableTrial ? 1 : 0, portal.trialMinutes, portal.supportPhone || '', portal.footerNote || '', portal.clientLogoUrl || ''],
        );
      }

      for (const tp of payload.trafficHistory || []) {
        newDb.run(
          'INSERT INTO traffic_history (time, download_mbps, upload_mbps, active_users) VALUES (?, ?, ?, ?)',
          [tp.time, tp.downloadMbps, tp.uploadMbps, tp.activeUsers],
        );
      }

      newDb.run('COMMIT');
    } catch (err) {
      newDb.run('ROLLBACK');
      throw err;
    }

    this.db.persist();
    return this.bootstrap(user);
  }
}
