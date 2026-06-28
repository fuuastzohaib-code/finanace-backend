import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { VehicleRecordsModule } from '../vehicle-records/vehicle-records.module';
import { VehiclesModule } from '../vehicles/vehicles.module';

@Module({
  imports: [VehicleRecordsModule, VehiclesModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
