import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequirePermissions } from '../auth/decorators/auth.decorators';
import type { SafeUser } from '../auth/permissions';
import { CreateUserDto, ResetUserPasswordDto, UpdateUserDto } from './dto/user.dto';
import { UsersService } from './users.service';

@ApiTags('Users & Permissions')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('permissions-meta')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'جلب قائمة الأدوار والصلاحيات المتاحة في النظام' })
  getPermissionsMeta() {
    return this.usersService.getPermissionsMeta();
  }

  @Get()
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'جلب جميع المستخدمين المسجلين داخل النظام' })
  findAll() {
    return this.usersService.findAll();
  }

  @Post()
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'إنشاء مستخدم جديد من داخل النظام وتحديد صلاحياته' })
  create(@Body() dto: CreateUserDto, @CurrentUser() actor: SafeUser) {
    return this.usersService.create(dto, actor);
  }

  @Patch(':id')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'تعديل بيانات أو صلاحيات أو حالة مستخدم' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: SafeUser,
  ) {
    return this.usersService.update(id, dto, actor);
  }

  @Post(':id/reset-password')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'إعادة تعيين كلمة مرور لمستخدم بواسطة الإدارة' })
  resetPassword(
    @Param('id') id: string,
    @Body() dto: ResetUserPasswordDto,
  ) {
    return this.usersService.resetPassword(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'حذف مستخدم من قاعدة البيانات' })
  remove(@Param('id') id: string, @CurrentUser() actor: SafeUser) {
    return this.usersService.remove(id, actor);
  }
}
