import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateSettlementDto {
  @ApiProperty({ example: 'site-verona' })
  @IsString()
  siteId: string;

  @ApiPropertyOptional({ example: 'تسوية أسبوعية — نوفمبر' })
  @IsOptional()
  @IsString()
  periodLabel?: string;

  @ApiPropertyOptional({ example: 120, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  vouchersSold?: number;

  @ApiProperty({ example: 3500 })
  @IsNumber()
  @Min(0)
  grossSales: number;

  @ApiPropertyOptional({ example: 'تم التحصيل نقدياً من مدير الكافيه' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateSettlementStatusDto {
  @ApiProperty({ enum: ['settled', 'pending'] })
  @IsIn(['settled', 'pending'])
  status: 'settled' | 'pending';
}
