import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class GenerateVouchersDto {
  @ApiProperty({ example: 'site-verona' })
  @IsString()
  siteId: string;

  @ApiProperty({ example: 'prof-3h' })
  @IsString()
  profileId: string;

  @ApiPropertyOptional({ example: 'دفعة كافيه مسائية' })
  @IsOptional()
  @IsString()
  batchName?: string;

  @ApiProperty({ example: 25 })
  @IsInt()
  @Min(1)
  @Max(500)
  quantity: number;

  @ApiPropertyOptional({ example: 'CB-', default: 'CB-' })
  @IsOptional()
  @IsString()
  prefix?: string;

  @ApiPropertyOptional({ example: 6, default: 6 })
  @IsOptional()
  @IsInt()
  @Min(4)
  @Max(12)
  codeLength?: number;

  @ApiPropertyOptional({ enum: ['numeric', 'alphanumeric'], default: 'numeric' })
  @IsOptional()
  @IsIn(['numeric', 'alphanumeric'])
  charMode?: 'numeric' | 'alphanumeric';
}

export class UpdateVoucherDto {
  @ApiPropertyOptional({ enum: ['unused', 'active', 'expired', 'revoked'] })
  @IsOptional()
  @IsIn(['unused', 'active', 'expired', 'revoked'])
  status?: 'unused' | 'active' | 'expired' | 'revoked';

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  resetMac?: boolean;
}
