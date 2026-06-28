import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { VehiclesRepository } from './vehicles.repository';
import { VehicleRecordsRepository } from '../vehicle-records/vehicle-records.repository';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';
import { VehicleType } from '../common/interfaces';
import { buildPaginatedResult } from '../common/dto/pagination.dto';

@Injectable()
export class VehiclesService {
  constructor(
    private readonly vehiclesRepository: VehiclesRepository,
    @Inject(forwardRef(() => VehicleRecordsRepository))
    private readonly recordsRepository: VehicleRecordsRepository,
  ) {}

  async create(userId: string, dto: CreateVehicleDto) {
    if (dto.type === VehicleType.THIRD_PARTY && !dto.companyName) {
      throw new BadRequestException('Company name is required for third party vehicles');
    }

    try {
      const vehicle = await this.vehiclesRepository.create(userId, dto);
      return this.formatVehicle(vehicle);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code: number }).code === 11000
      ) {
        throw new ConflictException('Vehicle number already exists');
      }
      throw error;
    }
  }

  async findAll(
    userId: string,
    type?: VehicleType,
    search?: string,
    companyName?: string,
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
  ) {
    const { items, total } = await this.vehiclesRepository.findAll(
      userId,
      type,
      search,
      companyName,
      page,
      limit,
      sortBy,
      sortOrder,
    );

    return buildPaginatedResult(
      items.map((v) => this.formatVehicle(v)),
      total,
      page,
      limit,
    );
  }

  async findOne(userId: string, id: string) {
    const vehicle = await this.vehiclesRepository.findById(id, userId);
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }
    return this.formatVehicle(vehicle);
  }

  async update(userId: string, id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.vehiclesRepository.findById(id, userId);
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    if (
      (dto.type || vehicle.type) === VehicleType.THIRD_PARTY &&
      !(dto.companyName || vehicle.companyName)
    ) {
      throw new BadRequestException('Company name is required for third party vehicles');
    }

    try {
      const updated = await this.vehiclesRepository.update(id, userId, dto);
      return this.formatVehicle(updated!);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code: number }).code === 11000
      ) {
        throw new ConflictException('Vehicle number already exists');
      }
      throw error;
    }
  }

  async remove(userId: string, id: string) {
    const vehicle = await this.vehiclesRepository.findById(id, userId);
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    await this.recordsRepository.deleteByVehicle(id);
    await this.vehiclesRepository.delete(id, userId);
    return { message: 'Vehicle deleted successfully' };
  }

  async getCompanies(userId: string) {
    return this.vehiclesRepository.getCompanies(userId);
  }

  private formatVehicle(vehicle: {
    _id: { toString(): string };
    vehicleNumber: string;
    vehicleName: string;
    type: VehicleType;
    companyName?: string;
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    return {
      id: vehicle._id.toString(),
      vehicleNumber: vehicle.vehicleNumber,
      vehicleName: vehicle.vehicleName,
      type: vehicle.type,
      companyName: vehicle.companyName,
      createdAt: vehicle.createdAt,
      updatedAt: vehicle.updatedAt,
    };
  }
}
