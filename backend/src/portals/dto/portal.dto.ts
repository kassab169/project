import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpsertPortalDto {
  @ApiProperty({ example: 'أهلاً بك في كافيه ليالي الشام' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'إنترنت فائق السرعة عبر شبكة كوبرا' })
  @IsString()
  subtitle: string;

  @ApiProperty({ example: 'أدخل رمز الكارت للاستمتاع بالإنترنت فوراً.' })
  @IsString()
  welcomeMessage: string;

  @ApiPropertyOptional({ example: '#10B981', default: '#10B981' })
  @IsOptional()
  @IsString()
  accentColor?: string;

  @ApiPropertyOptional({ enum: ['voucher_only', 'user_pass', 'both'], default: 'voucher_only' })
  @IsOptional()
  @IsIn(['voucher_only', 'user_pass', 'both'])
  authMode?: 'voucher_only' | 'user_pass' | 'both';

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  enableTrial?: boolean;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  trialMinutes?: number;

  @ApiPropertyOptional({ example: '01009402280' })
  @IsOptional()
  @IsString()
  supportPhone?: string;

  @ApiPropertyOptional({ example: 'مدعوم بتقنية كوبرا للشبكات' })
  @IsOptional()
  @IsString()
  footerNote?: string;

  @ApiPropertyOptional({ example: 'https://example.com/client-logo.png' })
  @IsOptional()
  @IsString()
  @MaxLength(600000)
  clientLogoUrl?: string;
}
