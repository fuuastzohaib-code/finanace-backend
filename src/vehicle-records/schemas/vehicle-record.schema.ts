import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type VehicleRecordDocument = VehicleRecord & Document;

@Schema({ timestamps: true })
export class VehicleRecord {
  @Prop({ type: Types.ObjectId, ref: 'Vehicle', required: true })
  vehicleId!: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  petrolUsed!: number;

  @Prop({ required: true, min: 0 })
  price!: number;

  @Prop({ required: true, trim: true })
  startPoint!: string;

  @Prop({ required: true, trim: true })
  destinationPoint!: string;

  @Prop({ required: true })
  startDate!: Date;

  @Prop({ required: true })
  endDate!: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;
}

export const VehicleRecordSchema = SchemaFactory.createForClass(VehicleRecord);

VehicleRecordSchema.index({ vehicleId: 1, startDate: 1, endDate: 1 });
VehicleRecordSchema.index({ userId: 1 });
