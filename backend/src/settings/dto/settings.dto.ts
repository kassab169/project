import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateSettingsDto {
  @ApiProperty({ example: 'كوبرا للشبكات والحلول الذكية' })
  @IsString()
  companyName: string;

  @ApiProperty({ example: 'Cobra Networks' })
  @IsString()
  englishName: string;

  @ApiProperty({ example: '01009402280' })
  @IsString()
  phone: string;

  @ApiProperty({ example: 'ج.م' })
  @IsString()
  currency: string;

  @ApiProperty({ example: 50 })
  @IsInt()
  @Min(0)
  @Max(95)
  defaultSharePercent: number;

  @ApiProperty({ example: 'cobra.wifi' })
  @IsString()
  dnsPortal: string;

  @ApiPropertyOptional({ example: '/images/cobra_emblem.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(600000)
  logoUrl?: string;
}
