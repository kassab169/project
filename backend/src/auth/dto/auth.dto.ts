import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    required: false,
    example: 'admin',
    description: 'اسم المستخدم أو البريد الإلكتروني',
  })
  @IsOptional()
  @IsString()
  identifier?: string;

  @ApiProperty({
    required: false,
    example: 'admin',
    description: 'اسم المستخدم (بديل لحقل identifier)',
  })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiProperty({ example: '********' })
  @IsString()
  @IsNotEmpty({ message: 'كلمة المرور مطلوبة' })
  password!: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'كلمة المرور الحالية مطلوبة' })
  currentPassword!: string;

  @ApiProperty()
  @IsString()
  @MinLength(6, { message: 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف' })
  newPassword!: string;
}
