import { Injectable } from '@nestjs/common';
import { VehicleRecordsRepository } from '../vehicle-records/vehicle-records.repository';
import { VehiclesRepository } from '../vehicles/vehicles.repository';
import { DashboardQueryDto } from './dto/dashboard.dto';
import { VehicleType, DateFilter, DashboardSortBy } from '../common/interfaces';
import { getDateRange, getRecordStatus } from '../common/utils/date.util';
import { VehicleRecordDocument } from '../vehicle-records/schemas/vehicle-record.schema';

interface PopulatedVehicle {
  _id: { toString(): string };
  vehicleNumber: string;
  vehicleName: string;
  type: VehicleType;
  companyName?: string;
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly recordsRepository: VehicleRecordsRepository,
    private readonly vehiclesRepository: VehiclesRepository,
  ) {}

  async getDashboard(userId: string, query: DashboardQueryDto) {
    const vehicleIds = await this.resolveVehicleIds(userId, query);
    const dateRange = query.dateFilter
      ? getDateRange(query.dateFilter, query.startDate, query.endDate)
      : null;

    const [selfCount, thirdPartyCount, tripStats, records] = await Promise.all([
      this.vehiclesRepository.countByType(userId, VehicleType.SELF),
      this.vehiclesRepository.countByType(userId, VehicleType.THIRD_PARTY),
      this.recordsRepository.countByStatus(userId, vehicleIds),
      this.recordsRepository.findAllForDashboard(
        userId,
        vehicleIds,
        dateRange?.start,
        dateRange?.end,
      ),
    ]);

    const filteredRecords = this.filterRecords(records, query.sortBy);

    const totalPetrol = filteredRecords.reduce((s, r) => s + r.petrolUsed, 0);
    const totalEarnings = filteredRecords.reduce((s, r) => s + r.price, 0);
    const avgTripCost =
      filteredRecords.length > 0 ? totalEarnings / filteredRecords.length : 0;
    const avgPetrolUsed =
      filteredRecords.length > 0 ? totalPetrol / filteredRecords.length : 0;

    const vehicleStats = this.computeVehicleStats(filteredRecords);
    const monthlyData = this.computeMonthlyData(filteredRecords);
    const recentTrips = this.getRecentTrips(filteredRecords, 5);
    const upcomingTrips = this.getUpcomingTrips(filteredRecords, 5);

    return {
      summary: {
        totalVehicles: selfCount + thirdPartyCount,
        selfVehicles: selfCount,
        thirdPartyVehicles: thirdPartyCount,
        totalTrips: tripStats.total,
        activeTrips: tripStats.active,
        completedTrips: tripStats.completed,
        upcomingTrips: tripStats.upcoming,
        totalPetrolUsed: Math.round(totalPetrol * 100) / 100,
        totalEarnings: Math.round(totalEarnings * 100) / 100,
        averageTripCost: Math.round(avgTripCost * 100) / 100,
        averagePetrolUsed: Math.round(avgPetrolUsed * 100) / 100,
        highestExpenseVehicle: vehicleStats.highestExpense,
        lowestExpenseVehicle: vehicleStats.lowestExpense,
        mostUsedVehicle: vehicleStats.mostUsed,
      },
      charts: {
        monthlyEarnings: monthlyData.earnings,
        monthlyPetrolUsage: monthlyData.petrol,
        vehicleWiseExpenses: vehicleStats.expenses,
        vehicleWiseEarnings: vehicleStats.earnings,
        tripsPerMonth: monthlyData.trips,
        vehicleUtilization: vehicleStats.utilization,
        expenseBreakdown: vehicleStats.expenseBreakdown,
        tripCount: monthlyData.tripCount,
      },
      recentTrips,
      upcomingTrips,
    };
  }

  private async resolveVehicleIds(
    userId: string,
    query: DashboardQueryDto,
  ): Promise<string[] | undefined> {
    if (query.vehicleId) return [query.vehicleId];

    const filter: { type?: VehicleType; companyName?: string } = {};
    if (query.vehicleType) filter.type = query.vehicleType;

    const { items } = await this.vehiclesRepository.findAll(
      userId,
      filter.type,
      undefined,
      query.companyName,
      1,
      1000,
    );

    if (query.vehicleType || query.companyName) {
      return items.map((v) => v._id.toString());
    }

    return undefined;
  }

  private filterRecords(
    records: VehicleRecordDocument[],
    sortBy?: DashboardSortBy,
  ) {
    if (!sortBy) return records;

    const sorted = [...records];
    switch (sortBy) {
      case DashboardSortBy.HIGHEST_EARNINGS:
        return sorted.sort((a, b) => b.price - a.price);
      case DashboardSortBy.LOWEST_EARNINGS:
        return sorted.sort((a, b) => a.price - b.price);
      case DashboardSortBy.HIGHEST_PETROL:
        return sorted.sort((a, b) => b.petrolUsed - a.petrolUsed);
      case DashboardSortBy.LOWEST_PETROL:
        return sorted.sort((a, b) => a.petrolUsed - b.petrolUsed);
      case DashboardSortBy.NEWEST:
        return sorted.sort(
          (a, b) => b.startDate.getTime() - a.startDate.getTime(),
        );
      case DashboardSortBy.OLDEST:
        return sorted.sort(
          (a, b) => a.startDate.getTime() - b.startDate.getTime(),
        );
      default:
        return records;
    }
  }

  private computeVehicleStats(records: VehicleRecordDocument[]) {
    const map = new Map<
      string,
      {
        vehicleId: string;
        vehicleName: string;
        vehicleNumber: string;
        totalExpense: number;
        totalEarnings: number;
        tripCount: number;
        totalPetrol: number;
      }
    >();

    for (const record of records) {
      const vehicle = record.vehicleId as unknown as PopulatedVehicle;
      const vid = vehicle._id?.toString() || record.vehicleId.toString();
      const existing = map.get(vid) || {
        vehicleId: vid,
        vehicleName: vehicle.vehicleName || 'Unknown',
        vehicleNumber: vehicle.vehicleNumber || '',
        totalExpense: 0,
        totalEarnings: 0,
        tripCount: 0,
        totalPetrol: 0,
      };

      existing.totalExpense += record.petrolUsed;
      existing.totalEarnings += record.price;
      existing.tripCount += 1;
      existing.totalPetrol += record.petrolUsed;
      map.set(vid, existing);
    }

    const stats = Array.from(map.values());
    const sortedByExpense = [...stats].sort(
      (a, b) => b.totalExpense - a.totalExpense,
    );
    const sortedByUsage = [...stats].sort(
      (a, b) => b.tripCount - a.tripCount,
    );

    return {
      highestExpense: sortedByExpense[0] || null,
      lowestExpense: sortedByExpense[sortedByExpense.length - 1] || null,
      mostUsed: sortedByUsage[0] || null,
      expenses: stats.map((s) => ({
        name: s.vehicleName,
        value: Math.round(s.totalExpense * 100) / 100,
      })),
      earnings: stats.map((s) => ({
        name: s.vehicleName,
        value: Math.round(s.totalEarnings * 100) / 100,
      })),
      utilization: stats.map((s) => ({
        name: s.vehicleName,
        trips: s.tripCount,
        petrol: Math.round(s.totalPetrol * 100) / 100,
      })),
      expenseBreakdown: stats.map((s) => ({
        name: s.vehicleName,
        petrol: Math.round(s.totalPetrol * 100) / 100,
        earnings: Math.round(s.totalEarnings * 100) / 100,
      })),
    };
  }

  private computeMonthlyData(records: VehicleRecordDocument[]) {
    const now = new Date();
    const months: {
      label: string;
      earnings: number;
      petrol: number;
      trips: number;
    }[] = [];

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleString('default', {
          month: 'short',
          year: '2-digit',
        }),
        earnings: 0,
        petrol: 0,
        trips: 0,
      });
    }

    for (const record of records) {
      const monthIdx = this.getMonthIndex(record.startDate, now);
      if (monthIdx >= 0 && monthIdx < 12) {
        months[monthIdx].earnings += record.price;
        months[monthIdx].petrol += record.petrolUsed;
        months[monthIdx].trips += 1;
      }
    }

    return {
      earnings: months.map((m) => ({
        month: m.label,
        value: Math.round(m.earnings * 100) / 100,
      })),
      petrol: months.map((m) => ({
        month: m.label,
        value: Math.round(m.petrol * 100) / 100,
      })),
      trips: months.map((m) => ({
        month: m.label,
        value: m.trips,
      })),
      tripCount: months.map((m) => ({
        month: m.label,
        count: m.trips,
      })),
    };
  }

  private getMonthIndex(date: Date, now: Date): number {
    const diff =
      (now.getFullYear() - date.getFullYear()) * 12 +
      (now.getMonth() - date.getMonth());
    return 11 - diff;
  }

  private getRecentTrips(records: VehicleRecordDocument[], limit: number) {
    const now = new Date();
    return records
      .filter((r) => r.endDate <= now)
      .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())
      .slice(0, limit)
      .map((r) => this.formatTrip(r));
  }

  private getUpcomingTrips(records: VehicleRecordDocument[], limit: number) {
    const now = new Date();
    return records
      .filter((r) => r.startDate > now)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
      .slice(0, limit)
      .map((r) => this.formatTrip(r));
  }

  private formatTrip(record: VehicleRecordDocument) {
    const vehicle = record.vehicleId as unknown as PopulatedVehicle;
    return {
      id: record._id.toString(),
      vehicleName: vehicle.vehicleName || 'Unknown',
      vehicleNumber: vehicle.vehicleNumber || '',
      startPoint: record.startPoint,
      destinationPoint: record.destinationPoint,
      startDate: record.startDate,
      endDate: record.endDate,
      price: record.price,
      petrolUsed: record.petrolUsed,
      status: getRecordStatus(record.startDate, record.endDate),
    };
  }
}
