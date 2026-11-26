import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequirePermissions,
} from '../auth/decorators/auth.decorators';
import { hasSiteAccess, type SafeUser } from '../auth/permissions';
import { CreateSiteDto, UpdateSiteDto } from './dto/site.dto';
import { SitesService } from './sites.service';

@ApiTags('Sites & Routers')
@ApiBearerAuth()
@Controller('sites')
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Get()
  @RequirePermissions('sites.view')
  @ApiOperation({ summary: 'جلب جميع الكافيهات والنوادي والراوترات' })
  async findAll(@CurrentUser() user: SafeUser) {
    const sites = await this.sitesService.findAll();
    return sites.filter((s) => hasSiteAccess(user, s.id));
  }

  @Get(':id')
  @RequirePermissions('sites.view')
  @ApiOperation({ summary: 'جلب تفاصيل موقع محدد' })
  findOne(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    if (!hasSiteAccess(user, id)) {
      throw new ForbiddenException('لا تملك صلاحية الوصول لهذا الموقع');
    }
    return this.sitesService.findOne(id);
  }

  @Post()
  @RequirePermissions('sites.manage')
  @ApiOperation({ summary: 'إضافة موقع وراوتر MikroTik جديد' })
  create(@Body() dto: CreateSiteDto) {
    return this.sitesService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions('sites.manage')
  @ApiOperation({ summary: 'تعديل بيانات موقع أو راوتر' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSiteDto,
    @CurrentUser() user: SafeUser,
  ) {
    if (!hasSiteAccess(user, id)) {
      throw new ForbiddenException('لا تملك صلاحية تعديل هذا الموقع');
    }
    return this.sitesService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('sites.manage')
  @ApiOperation({ summary: 'حذف موقع من قاعدة البيانات' })
  remove(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    if (!hasSiteAccess(user, id)) {
      throw new ForbiddenException('لا تملك صلاحية حذف هذا الموقع');
    }
    return this.sitesService.remove(id);
  }

  @Post(':id/ping')
  @RequirePermissions('sites.manage')
  @ApiOperation({ summary: 'فحص اتصال RouterOS API للراوتر' })
  ping(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    if (!hasSiteAccess(user, id)) {
      throw new ForbiddenException('لا تملك صلاحية فحص هذا الموقع');
    }
    return this.sitesService.pingRouter(id);
  }
}
