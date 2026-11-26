import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/auth.decorators';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto';
import { RolesService } from './roles.service';

@ApiTags('Roles & Permissions Matrix')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'جلب جميع الأدوار الوظيفية ومصفوفة الصلاحيات الخاصة بكل دور' })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get('permissions-meta')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'جلب مجموعات الصلاحيات التفصيلية وقوالب الأدوار الحالية' })
  getPermissionsMeta() {
    return this.rolesService.getPermissionsMeta();
  }

  @Post()
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'إنشاء دور وظيفي جديد مع مصفوفة صلاحياته التفصيلية' })
  create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'تعديل مسمى أو مصفوفة صلاحيات دور وظيفي ومزامنة المستخدمين' })
  update(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.rolesService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'حذف دور وظيفي غير مرتبط بمستخدمين' })
  remove(@Param('id') id: string) {
    return this.rolesService.remove(id);
  }
}
