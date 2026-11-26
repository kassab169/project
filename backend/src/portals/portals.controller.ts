import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequirePermissions,
} from '../auth/decorators/auth.decorators';
import { hasSiteAccess, type SafeUser } from '../auth/permissions';
import { UpsertPortalDto } from './dto/portal.dto';
import { PortalsService } from './portals.service';

@ApiTags('Captive Portals')
@ApiBearerAuth()
@Controller('portals')
export class PortalsController {
  constructor(private readonly portalsService: PortalsService) {}

  @Get()
  @RequirePermissions('portal.view')
  @ApiOperation({ summary: 'جلب إعدادات صفحات الدخول (Captive Portals) لجميع المواقع' })
  async findAll(@CurrentUser() user: SafeUser) {
    const portals = await this.portalsService.findAll();
    return portals.filter((p) => hasSiteAccess(user, p.siteId));
  }

  @Get(':siteId')
  @RequirePermissions('portal.view')
  @ApiOperation({ summary: 'جلب إعدادات صفحة الدخول لموقع محدد' })
  findBySite(@Param('siteId') siteId: string, @CurrentUser() user: SafeUser) {
    if (!hasSiteAccess(user, siteId)) {
      throw new ForbiddenException('لا تملك صلاحية الوصول لصفحة هذا الموقع');
    }
    return this.portalsService.findBySite(siteId);
  }

  @Put(':siteId')
  @RequirePermissions('portal.manage')
  @ApiOperation({ summary: 'حفظ أو تحديث صفحة الدخول لموقع محدد' })
  upsert(
    @Param('siteId') siteId: string,
    @Body() dto: UpsertPortalDto,
    @CurrentUser() user: SafeUser,
  ) {
    if (!hasSiteAccess(user, siteId)) {
      throw new ForbiddenException('لا تملك صلاحية تعديل صفحة هذا الموقع');
    }
    return this.portalsService.upsert(siteId, dto);
  }
}
