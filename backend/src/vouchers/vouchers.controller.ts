import {
  Body,
  Controller,
  Delete,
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
import { GenerateVouchersDto, UpdateVoucherDto } from './dto/voucher.dto';
import { VouchersService } from './vouchers.service';

@ApiTags('Vouchers & Batches')
@ApiBearerAuth()
@Controller('vouchers')
export class VouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @Get()
  @RequirePermissions('vouchers.view')
  @ApiOperation({ summary: 'جلب الكروت مع إمكانية التصفية بالموقع والحالة والدفعة' })
  @ApiQuery({ name: 'siteId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'batchId', required: false })
  async findAll(
    @CurrentUser() user: SafeUser,
    @Query('siteId') siteId?: string,
    @Query('status') status?: string,
    @Query('batchId') batchId?: string,
  ) {
    if (siteId && !hasSiteAccess(user, siteId)) {
      throw new ForbiddenException('لا تملك صلاحية عرض كروت هذا الموقع');
    }
    const items = await this.vouchersService.findAll(siteId, status, batchId);
    return items.filter((v) => hasSiteAccess(user, v.siteId));
  }

  @Get('batches')
  @RequirePermissions('vouchers.view')
  @ApiOperation({ summary: 'جلب سجل دفعات توليد الكروت' })
  @ApiQuery({ name: 'siteId', required: false })
  async findBatches(
    @CurrentUser() user: SafeUser,
    @Query('siteId') siteId?: string,
  ) {
    if (siteId && !hasSiteAccess(user, siteId)) {
      throw new ForbiddenException('لا تملك صلاحية عرض دفعات هذا الموقع');
    }
    const batches = await this.vouchersService.findBatches(siteId);
    return batches.filter((b) => hasSiteAccess(user, b.siteId));
  }

  @Post('generate')
  @RequirePermissions('vouchers.generate')
  @ApiOperation({ summary: 'توليد دفعة كروت هوت سبوت جديدة وحفظها في SQLite' })
  generate(@Body() dto: GenerateVouchersDto, @CurrentUser() user: SafeUser) {
    if (!hasSiteAccess(user, dto.siteId)) {
      throw new ForbiddenException('لا تملك صلاحية توليد كروت لهذا الموقع');
    }
    return this.vouchersService.generate(dto);
  }

  @Patch(':id')
  @RequirePermissions('vouchers.manage')
  @ApiOperation({ summary: 'تحديث حالة كارت أو فك ربط عنوان MAC' })
  update(@Param('id') id: string, @Body() dto: UpdateVoucherDto) {
    return this.vouchersService.updateVoucher(id, dto);
  }

  @Delete('batch/:batchId')
  @RequirePermissions('vouchers.manage')
  @ApiOperation({ summary: 'حذف دفعة كروت بالكامل' })
  deleteBatch(@Param('batchId') batchId: string) {
    return this.vouchersService.deleteBatch(batchId);
  }
}
