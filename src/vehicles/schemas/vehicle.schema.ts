import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { VehicleType } from '../../common/interfaces';

export type VehicleDocument = Vehicle & Document;

@Schema({ timestamps: true })
export class Vehicle {
  @Prop({ required: true, trim: true })
  vehicleNumber!: string;

  @Prop({ required: true, trim: true })
  vehicleName!: string;

  @Prop({ required: true, enum: VehicleType })
  type!: VehicleType;

  @Prop({ trim: true })
  companyName?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;
}

export const VehicleSchema = SchemaFactory.createForClass(Vehicle);

VehicleSchema.index({ userId: 1, type: 1 });
VehicleSchema.index({ vehicleNumber: 1, userId: 1 }, { unique: true });
