import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'محاسب فروع' })
  @IsString()
  @IsNotEmpty({ message: 'مسمى الدور الوظيفي مطلوب' })
  name!: string;

  @ApiProperty({ required: false, example: 'branch_accountant' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9_.-]+$/, {
    message: 'المعرف البرمجي يقبل أحرف إنجليزية صغيرة وأرقام و (_ . -) فقط',
  })
  slug?: string;

  @ApiProperty({ required: false, example: 'متابعة التسويات المالية وتقارير المبيعات' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: [String] })
  @IsArray({ message: 'يجب تحديد مصفوفة الصلاحيات' })
  @IsString({ each: true })
  permissions!: string[];
}

export class UpdateRoleDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'مسمى الدور الوظيفي لا يمكن أن يكون فارغاً' })
  name?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}
