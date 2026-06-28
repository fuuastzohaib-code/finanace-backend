import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import {
  VehicleRecord,
  VehicleRecordDocument,
} from './schemas/vehicle-record.schema';
import {
  CreateVehicleRecordDto,
  UpdateVehicleRecordDto,
} from './dto/vehicle-record.dto';
import { getPagination } from '../common/dto/pagination.dto';
import { datesOverlap } from '../common/utils/date.util';

@Injectable()
export class VehicleRecordsRepository {
  constructor(
    @InjectModel(VehicleRecord.name)
    private readonly recordModel: Model<VehicleRecordDocument>,
  ) {}

  async create(
    userId: string,
    vehicleId: string,
    dto: CreateVehicleRecordDto,
  ): Promise<VehicleRecordDocument> {
    const record = new this.recordModel({
      ...dto,
      vehicleId,
      userId,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
    });
    return record.save();
  }

  async findById(
    id: string,
    userId: string,
  ): Promise<VehicleRecordDocument | null> {
    return this.recordModel.findOne({ _id: id, userId }).exec();
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateVehicleRecordDto,
  ): Promise<VehicleRecordDocument | null> {
    const updateData: Record<string, unknown> = { ...dto };
    if (dto.startDate) updateData.startDate = new Date(dto.startDate);
    if (dto.endDate) updateData.endDate = new Date(dto.endDate);

    return this.recordModel
      .findOneAndUpdate({ _id: id, userId }, updateData, { new: true })
      .exec();
  }

  async delete(
    id: string,
    userId: string,
  ): Promise<VehicleRecordDocument | null> {
    return this.recordModel.findOneAndDelete({ _id: id, userId }).exec();
  }

  async findByVehicle(
    vehicleId: string,
    userId: string,
    search?: string,
    page = 1,
    limit = 10,
    sortBy = 'startDate',
    sortOrder: 'asc' | 'desc' = 'desc',
  ) {
    const filter: FilterQuery<VehicleRecordDocument> = {
      vehicleId,
      userId,
    };

    if (search) {
      filter.$or = [
        { startPoint: new RegExp(search, 'i') },
        { destinationPoint: new RegExp(search, 'i') },
      ];
    }

    const { skip } = getPagination(page, limit);
    const sort: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === 'asc' ? 1 : -1,
    };

    const [items, total] = await Promise.all([
      this.recordModel.find(filter).sort(sort).skip(skip).limit(limit).exec(),
      this.recordModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.recordModel.deleteMany({ vehicleId }).exec();
  }

  async findOverlapping(
    vehicleId: string,
    startDate: Date,
    endDate: Date,
    excludeId?: string,
  ): Promise<VehicleRecordDocument | null> {
    const filter: FilterQuery<VehicleRecordDocument> = {
      vehicleId,
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    };

    if (excludeId) {
      filter._id = { $ne: new Types.ObjectId(excludeId) };
    }

    return this.recordModel.findOne(filter).exec();
  }

  async findAllForDashboard(
    userId: string,
    vehicleIds?: string[],
    dateStart?: Date,
    dateEnd?: Date,
  ) {
    const filter: FilterQuery<VehicleRecordDocument> = { userId };

    if (vehicleIds?.length) {
      filter.vehicleId = { $in: vehicleIds.map((id) => new Types.ObjectId(id)) };
    }

    if (dateStart && dateEnd) {
      filter.startDate = { $lte: dateEnd };
      filter.endDate = { $gte: dateStart };
    }

    return this.recordModel.find(filter).populate('vehicleId').exec();
  }

  async countByStatus(userId: string, vehicleIds?: string[]) {
    const now = new Date();
    const filter: FilterQuery<VehicleRecordDocument> = { userId };
    if (vehicleIds?.length) {
      filter.vehicleId = { $in: vehicleIds.map((id) => new Types.ObjectId(id)) };
    }

    const [active, completed, upcoming, total] = await Promise.all([
      this.recordModel.countDocuments({
        ...filter,
        startDate: { $lte: now },
        endDate: { $gte: now },
      }),
      this.recordModel.countDocuments({
        ...filter,
        endDate: { $lt: now },
      }),
      this.recordModel.countDocuments({
        ...filter,
        startDate: { $gt: now },
      }),
      this.recordModel.countDocuments(filter),
    ]);

    return { active, completed, upcoming, total };
  }
}
