import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateVehicleRecordDto {
  @ApiProperty()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  petrolUsed!: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  startPoint!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  destinationPoint!: string;

  @ApiProperty()
  @IsDateString()
  startDate!: string;

  @ApiProperty()
  @IsDateString()
  endDate!: string;
}

export class UpdateVehicleRecordDto extends PartialType(CreateVehicleRecordDto) {}

export class VehicleRecordQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}
