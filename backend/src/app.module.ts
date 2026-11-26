import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { PortalsModule } from './portals/portals.module';
import { ProfilesModule } from './profiles/profiles.module';
import { RolesModule } from './roles/roles.module';
import { SessionsModule } from './sessions/sessions.module';
import { SettingsModule } from './settings/settings.module';
import { SettlementsModule } from './settlements/settlements.module';
import { SitesModule } from './sites/sites.module';
import { UsersModule } from './users/users.module';
import { VouchersModule } from './vouchers/vouchers.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    RolesModule,
    UsersModule,
    SitesModule,
    ProfilesModule,
    VouchersModule,
    SessionsModule,
    SettlementsModule,
    PortalsModule,
    SettingsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
