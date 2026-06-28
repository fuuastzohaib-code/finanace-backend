import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  VehicleRecord,
  VehicleRecordSchema,
} from './schemas/vehicle-record.schema';
import { VehicleRecordsRepository } from './vehicle-records.repository';
import { VehicleRecordsService } from './vehicle-records.service';
import { VehicleRecordsController } from './vehicle-records.controller';
import { VehiclesModule } from '../vehicles/vehicles.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: VehicleRecord.name, schema: VehicleRecordSchema },
    ]),
    forwardRef(() => VehiclesModule),
  ],
  controllers: [VehicleRecordsController],
  providers: [VehicleRecordsRepository, VehicleRecordsService],
  exports: [VehicleRecordsRepository, VehicleRecordsService],
})
export class VehicleRecordsModule {}
