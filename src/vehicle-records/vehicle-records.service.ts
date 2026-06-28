import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { VehicleRecordsRepository } from './vehicle-records.repository';
import { VehiclesRepository } from '../vehicles/vehicles.repository';
import {
  CreateVehicleRecordDto,
  UpdateVehicleRecordDto,
} from './dto/vehicle-record.dto';
import { buildPaginatedResult } from '../common/dto/pagination.dto';
import { getRecordStatus } from '../common/utils/date.util';

@Injectable()
export class VehicleRecordsService {
  constructor(
    private readonly recordsRepository: VehicleRecordsRepository,
    private readonly vehiclesRepository: VehiclesRepository,
  ) {}

  async create(
    userId: string,
    vehicleId: string,
    dto: CreateVehicleRecordDto,
  ) {
    const vehicle = await this.vehiclesRepository.findById(vehicleId, userId);
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (startDate > endDate) {
      throw new BadRequestException('Start date must be before end date');
    }

    const overlapping = await this.recordsRepository.findOverlapping(
      vehicleId,
      startDate,
      endDate,
    );

    if (overlapping) {
      throw new BadRequestException(
        'Vehicle already has an active trip during the selected dates.',
      );
    }

    const record = await this.recordsRepository.create(userId, vehicleId, dto);
    return this.formatRecord(record);
  }

  async findByVehicle(
    userId: string,
    vehicleId: string,
    search?: string,
    page = 1,
    limit = 10,
    sortBy = 'startDate',
    sortOrder: 'asc' | 'desc' = 'desc',
  ) {
    const vehicle = await this.vehiclesRepository.findById(vehicleId, userId);
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    const { items, total } = await this.recordsRepository.findByVehicle(
      vehicleId,
      userId,
      search,
      page,
      limit,
      sortBy,
      sortOrder,
    );

    return buildPaginatedResult(
      items.map((r) => this.formatRecord(r)),
      total,
      page,
      limit,
    );
  }

  async findOne(userId: string, id: string) {
    const record = await this.recordsRepository.findById(id, userId);
    if (!record) {
      throw new NotFoundException('Record not found');
    }
    return this.formatRecord(record);
  }

  async update(userId: string, id: string, dto: UpdateVehicleRecordDto) {
    const record = await this.recordsRepository.findById(id, userId);
    if (!record) {
      throw new NotFoundException('Record not found');
    }

    const startDate = dto.startDate
      ? new Date(dto.startDate)
      : record.startDate;
    const endDate = dto.endDate ? new Date(dto.endDate) : record.endDate;

    if (startDate > endDate) {
      throw new BadRequestException('Start date must be before end date');
    }

    const overlapping = await this.recordsRepository.findOverlapping(
      record.vehicleId.toString(),
      startDate,
      endDate,
      id,
    );

    if (overlapping) {
      throw new BadRequestException(
        'Vehicle already has an active trip during the selected dates.',
      );
    }

    const updated = await this.recordsRepository.update(id, userId, dto);
    return this.formatRecord(updated!);
  }

  async remove(userId: string, id: string) {
    const record = await this.recordsRepository.delete(id, userId);
    if (!record) {
      throw new NotFoundException('Record not found');
    }
    return { message: 'Record deleted successfully' };
  }

  private formatRecord(record: {
    _id: { toString(): string };
    vehicleId: { toString(): string };
    petrolUsed: number;
    price: number;
    startPoint: string;
    destinationPoint: string;
    startDate: Date;
    endDate: Date;
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    return {
      id: record._id.toString(),
      vehicleId: record.vehicleId.toString(),
      petrolUsed: record.petrolUsed,
      price: record.price,
      startPoint: record.startPoint,
      destinationPoint: record.destinationPoint,
      startDate: record.startDate,
      endDate: record.endDate,
      status: getRecordStatus(record.startDate, record.endDate),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}
