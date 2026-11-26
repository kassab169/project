import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import type { UserRole } from '../../auth/permissions';

export class CreateUserDto {
  @ApiProperty({ example: 'محمود عادل' })
  @IsString()
  @IsNotEmpty({ message: 'الاسم الكامل مطلوب' })
  fullName!: string;

  @ApiProperty({ example: 'mahmoud.net' })
  @IsString()
  @MinLength(3, { message: 'اسم المستخدم يجب أن لا يقل عن 3 أحرف' })
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'اسم المستخدم يقبل أحرف إنجليزية وأرقام و (. _ -) فقط',
  })
  username!: string;

  @ApiProperty({ example: 'Pass@1234' })
  @IsString()
  @MinLength(6, { message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف' })
  password!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'cashier' })
  @IsString()
  @IsNotEmpty({ message: 'الدور الوظيفي مطلوب' })
  role!: UserRole;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedSiteIds?: string[];

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateUserDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'الاسم الكامل لا يمكن أن يكون فارغاً' })
  fullName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ required: false, example: 'cashier' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'الدور الوظيفي غير صالح' })
  role?: UserRole;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedSiteIds?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ResetUserPasswordDto {
  @ApiProperty({ example: 'NewPass@2026' })
  @IsString()
  @MinLength(6, { message: 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف' })
  newPassword!: string;
}
