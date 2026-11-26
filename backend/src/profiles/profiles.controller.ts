import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/auth.decorators';
import { CreateProfileDto, UpdateProfileDto } from './dto/profile.dto';
import { ProfilesService } from './profiles.service';

@ApiTags('Profiles')
@ApiBearerAuth()
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get()
  @RequirePermissions('profiles.view')
  @ApiOperation({ summary: 'جلب جميع باقات السرعة والأسعار' })
  findAll() {
    return this.profilesService.findAll();
  }

  @Get(':id')
  @RequirePermissions('profiles.view')
  @ApiOperation({ summary: 'جلب تفاصيل باقة محددة' })
  findOne(@Param('id') id: string) {
    return this.profilesService.findOne(id);
  }

  @Post()
  @RequirePermissions('profiles.manage')
  @ApiOperation({ summary: 'إنشاء باقة MikroTik Hotspot جديدة' })
  create(@Body() dto: CreateProfileDto) {
    return this.profilesService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions('profiles.manage')
  @ApiOperation({ summary: 'تعديل باقة قائمة' })
  update(@Param('id') id: string, @Body() dto: UpdateProfileDto) {
    return this.profilesService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('profiles.manage')
  @ApiOperation({ summary: 'حذف باقة من قاعدة البيانات' })
  remove(@Param('id') id: string) {
    return this.profilesService.remove(id);
  }
}
