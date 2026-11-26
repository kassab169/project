import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { CurrentUser, Public } from './decorators/auth.decorators';
import { ChangePasswordDto, LoginDto } from './dto/auth.dto';
import type { SafeUser } from './permissions';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Get('status')
  @ApiOperation({ summary: 'جلب بيانات هوية النظام وحالة وجود حسابات' })
  getStatus() {
    return this.authService.getStatus();
  }

  @Public()
  @Post('login')
  @ApiOperation({
    summary: 'تسجيل الدخول باسم المستخدم أو البريد الإلكتروني وكلمة المرور',
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'جلب بيانات المستخدم المسجل حالياً وصلاحياته' })
  me(@CurrentUser() user: SafeUser) {
    return { user };
  }

  @ApiBearerAuth()
  @Post('change-password')
  @ApiOperation({ summary: 'تغيير كلمة المرور للمستخدم الحالي' })
  changePassword(
    @CurrentUser() user: SafeUser,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(user.id, dto);
  }
}
