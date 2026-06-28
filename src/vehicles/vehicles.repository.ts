import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Vehicle, VehicleDocument } from './schemas/vehicle.schema';
import { VehicleType } from '../common/interfaces';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';
import { getPagination } from '../common/dto/pagination.dto';

@Injectable()
export class VehiclesRepository {
  constructor(
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
  ) {}

  async create(
    userId: string,
    dto: CreateVehicleDto,
  ): Promise<VehicleDocument> {
    const vehicle = new this.vehicleModel({ ...dto, userId });
    return vehicle.save();
  }

  async findById(id: string, userId: string): Promise<VehicleDocument | null> {
    return this.vehicleModel.findOne({ _id: id, userId }).exec();
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateVehicleDto,
  ): Promise<VehicleDocument | null> {
    return this.vehicleModel
      .findOneAndUpdate({ _id: id, userId }, dto, { new: true })
      .exec();
  }

  async delete(id: string, userId: string): Promise<VehicleDocument | null> {
    return this.vehicleModel.findOneAndDelete({ _id: id, userId }).exec();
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
    const filter: FilterQuery<VehicleDocument> = { userId };

    if (type) filter.type = type;
    if (companyName) filter.companyName = new RegExp(companyName, 'i');
    if (search) {
      filter.$or = [
        { vehicleNumber: new RegExp(search, 'i') },
        { vehicleName: new RegExp(search, 'i') },
        { companyName: new RegExp(search, 'i') },
      ];
    }

    const { skip } = getPagination(page, limit);
    const sort: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === 'asc' ? 1 : -1,
    };

    const [items, total] = await Promise.all([
      this.vehicleModel.find(filter).sort(sort).skip(skip).limit(limit).exec(),
      this.vehicleModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }

  async countByType(userId: string, type?: VehicleType) {
    const filter: FilterQuery<VehicleDocument> = { userId };
    if (type) filter.type = type;
    return this.vehicleModel.countDocuments(filter).exec();
  }

  async findByIds(ids: string[], userId: string) {
    return this.vehicleModel.find({ _id: { $in: ids }, userId }).exec();
  }

  async getCompanies(userId: string) {
    return this.vehicleModel.distinct('companyName', {
      userId,
      type: VehicleType.THIRD_PARTY,
      companyName: { $exists: true, $ne: '' },
    });
  }
}
