import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProfileDto {
  @ApiProperty({ example: 'باقة كافيه 4 ساعات' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'COBRA-4H-8M' })
  @IsString()
  routerProfileCode: string;

  @ApiProperty({ example: 20 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: '4 ساعات متصلة' })
  @IsString()
  validityLabel: string;

  @ApiProperty({ example: '4h' })
  @IsString()
  uptimeLimit: string;

  @ApiPropertyOptional({ example: 2048, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  dataLimitMb?: number;

  @ApiProperty({ example: '2M/8M' })
  @IsString()
  rateLimit: string;

  @ApiPropertyOptional({ example: '4M/12M 2M/6M 10/10' })
  @IsOptional()
  @IsString()
  burstLimit?: string;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  sharedUsers?: number;

  @ApiPropertyOptional({ example: '6h', default: '6h' })
  @IsOptional()
  @IsString()
  macCookieTimeout?: string;

  @ApiPropertyOptional({ example: 'مناسبة لرواد الكافيهات والمذاكرة' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  routerProfileCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  validityLabel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  uptimeLimit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  dataLimitMb?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rateLimit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  burstLimit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  sharedUsers?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  macCookieTimeout?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}
