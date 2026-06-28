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
import { VehiclesService } from './vehicles.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import {
  CreateVehicleDto,
  UpdateVehicleDto,
} from './dto/vehicle.dto';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { VehicleType } from '../common/interfaces';

@ApiTags('Vehicles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new vehicle' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateVehicleDto,
  ) {
    return this.vehiclesService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all vehicles with pagination' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() pagination: PaginationQueryDto,
    @Query('type') type?: VehicleType,
    @Query('companyName') companyName?: string,
  ) {
    return this.vehiclesService.findAll(
      userId,
      type,
      pagination.search,
      companyName,
      pagination.page,
      pagination.limit,
      pagination.sortBy,
      pagination.sortOrder,
    );
  }

  @Get('companies')
  @ApiOperation({ summary: 'Get distinct company names' })
  getCompanies(@CurrentUser('id') userId: string) {
    return this.vehiclesService.getCompanies(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle by ID' })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.vehiclesService.findOne(userId, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update vehicle' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateVehicleDto,
  ) {
    return this.vehiclesService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete vehicle' })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.vehiclesService.remove(userId, id);
  }
}
