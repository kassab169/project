import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateSiteDto {
  @ApiProperty({ example: 'كافيه أوبرا — الزمالك' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ enum: ['cafe', 'club', 'lounge'], default: 'cafe' })
  @IsOptional()
  @IsIn(['cafe', 'club', 'lounge'])
  type?: 'cafe' | 'club' | 'lounge';

  @ApiPropertyOptional({ example: 'الزمالك — القاهرة' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'RB4011iGS+RM' })
  @IsOptional()
  @IsString()
  routerModel?: string;

  @ApiProperty({ example: '10.88.50.2' })
  @IsString()
  hostIp: string;

  @ApiPropertyOptional({ example: 8728 })
  @IsOptional()
  @IsInt()
  apiPort?: number;

  @ApiPropertyOptional({ example: 'cobra_admin' })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional({ example: 'cobra.wifi' })
  @IsOptional()
  @IsString()
  hotspotDomain?: string;

  @ApiPropertyOptional({ example: 'Opera_Cobra_WiFi' })
  @IsOptional()
  @IsString()
  ssid?: string;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(5)
  wanLimitMbps?: number;

  @ApiPropertyOptional({ example: 'WE VDSL 100M (خط المكان المحلي)' })
  @IsOptional()
  @IsString()
  ispProvider?: string;

  @ApiPropertyOptional({ example: 'ether1-WAN' })
  @IsOptional()
  @IsString()
  wanInterface?: string;

  @ApiPropertyOptional({ example: 'WireGuard (إدارة فقط)' })
  @IsOptional()
  @IsString()
  tunnelType?: string;

  @ApiPropertyOptional({ example: 180 })
  @IsOptional()
  @IsInt()
  maxUsers?: number;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(95)
  venueSharePercent?: number;

  @ApiPropertyOptional({ example: 'محمد طارق' })
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional({ example: '01001234567' })
  @IsOptional()
  @IsString()
  contactPhone?: string;
}

export class UpdateSiteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ enum: ['cafe', 'club', 'lounge'] })
  @IsOptional()
  @IsIn(['cafe', 'club', 'lounge'])
  type?: 'cafe' | 'club' | 'lounge';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  hostIp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  apiPort?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ispProvider?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wanInterface?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tunnelType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(95)
  venueSharePercent?: number;

  @ApiPropertyOptional({ enum: ['online', 'warning', 'offline'] })
  @IsOptional()
  @IsIn(['online', 'warning', 'offline'])
  status?: 'online' | 'warning' | 'offline';
}
