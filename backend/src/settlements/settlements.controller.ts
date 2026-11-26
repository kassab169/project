import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequirePermissions,
} from '../auth/decorators/auth.decorators';
import { hasSiteAccess, type SafeUser } from '../auth/permissions';
import { CreateSettlementDto, UpdateSettlementStatusDto } from './dto/settlement.dto';
import { SettlementsService } from './settlements.service';

@ApiTags('Settlements')
@ApiBearerAuth()
@Controller('settlements')
export class SettlementsController {
  constructor(private readonly settlementsService: SettlementsService) {}

  @Get()
  @RequirePermissions('finance.view')
  @ApiOperation({ summary: 'جلب سجل التسويات المالية مع الكافيهات والنوادي' })
  @ApiQuery({ name: 'siteId', required: false })
  async findAll(@CurrentUser() user: SafeUser, @Query('siteId') siteId?: string) {
    if (siteId && !hasSiteAccess(user, siteId)) {
      throw new ForbiddenException('لا تملك صلاحية عرض تسويات هذا الموقع');
    }
    const items = await this.settlementsService.findAll(siteId);
    return items.filter((s) => hasSiteAccess(user, s.siteId));
  }

  @Post()
  @RequirePermissions('finance.manage')
  @ApiOperation({ summary: 'إنشاء تسوية مالية جديدة وحساب حصة كوبرا والمكان تلقائياً' })
  create(@Body() dto: CreateSettlementDto, @CurrentUser() user: SafeUser) {
    if (!hasSiteAccess(user, dto.siteId)) {
      throw new ForbiddenException('لا تملك صلاحية إنشاء تسوية لهذا الموقع');
    }
    return this.settlementsService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions('finance.manage')
  @ApiOperation({ summary: 'تحديث حالة التسوية (تمت التسوية / معلقة)' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateSettlementStatusDto) {
    return this.settlementsService.updateStatus(id, dto);
  }
}
