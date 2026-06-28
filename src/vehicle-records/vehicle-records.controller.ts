import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { VehicleRecordsService } from './vehicle-records.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import {
  CreateVehicleRecordDto,
  UpdateVehicleRecordDto,
} from './dto/vehicle-record.dto';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Vehicle Records')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class VehicleRecordsController {
  constructor(private readonly recordsService: VehicleRecordsService) {}

  @Post('vehicles/:vehicleId/records')
  @ApiOperation({ summary: 'Create a vehicle record' })
  create(
    @CurrentUser('id') userId: string,
    @Param('vehicleId') vehicleId: string,
    @Body() dto: CreateVehicleRecordDto,
  ) {
    return this.recordsService.create(userId, vehicleId, dto);
  }

  @Get('vehicles/:vehicleId/records')
  @ApiOperation({ summary: 'Get records for a vehicle' })
  findByVehicle(
    @CurrentUser('id') userId: string,
    @Param('vehicleId') vehicleId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.recordsService.findByVehicle(
      userId,
      vehicleId,
      pagination.search,
      pagination.page,
      pagination.limit,
      pagination.sortBy,
      pagination.sortOrder,
    );
  }

  @Get('records/:id')
  @ApiOperation({ summary: 'Get record by ID' })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.recordsService.findOne(userId, id);
  }

  @Put('records/:id')
  @ApiOperation({ summary: 'Update record' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateVehicleRecordDto,
  ) {
    return this.recordsService.update(userId, id, dto);
  }

  @Delete('records/:id')
  @ApiOperation({ summary: 'Delete record' })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.recordsService.remove(userId, id);
  }
}
