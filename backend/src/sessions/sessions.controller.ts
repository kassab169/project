import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequirePermissions,
} from '../auth/decorators/auth.decorators';
import { hasSiteAccess, type SafeUser } from '../auth/permissions';
import { SessionsService } from './sessions.service';

@ApiTags('Active Sessions')
@ApiBearerAuth()
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @RequirePermissions('sessions.view')
  @ApiOperation({ summary: 'جلب الجلسات النشطة حالياً على الراوترات' })
  @ApiQuery({ name: 'siteId', required: false })
  async findAll(@CurrentUser() user: SafeUser, @Query('siteId') siteId?: string) {
    if (siteId && !hasSiteAccess(user, siteId)) {
      throw new ForbiddenException('لا تملك صلاحية عرض جلسات هذا الموقع');
    }
    const items = await this.sessionsService.findAll(siteId);
    return items.filter((s) => hasSiteAccess(user, s.siteId));
  }

  @Post(':id/kick')
  @RequirePermissions('sessions.manage')
  @ApiOperation({ summary: 'فصل وطرد جلسة مستخدم من الهوت سبوت' })
  kick(@Param('id') id: string) {
    return this.sessionsService.kick(id);
  }

  @Post(':id/toggle-block')
  @RequirePermissions('sessions.manage')
  @ApiOperation({ summary: 'حظر أو إلغاء حظر MAC لجلسة نشطة' })
  toggleBlock(@Param('id') id: string) {
    return this.sessionsService.toggleBlock(id);
  }
}
