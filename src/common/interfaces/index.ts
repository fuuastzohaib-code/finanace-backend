export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export enum VehicleType {
  SELF = 'self',
  THIRD_PARTY = 'third_party',
}

export enum DateFilter {
  TODAY = 'today',
  YESTERDAY = 'yesterday',
  THIS_WEEK = 'this_week',
  LAST_WEEK = 'last_week',
  THIS_MONTH = 'this_month',
  LAST_MONTH = 'last_month',
  LAST_3_MONTHS = 'last_3_months',
  LAST_6_MONTHS = 'last_6_months',
  CURRENT_YEAR = 'current_year',
  PREVIOUS_YEAR = 'previous_year',
  CUSTOM = 'custom',
}

export enum DashboardSortBy {
  HIGHEST_EARNINGS = 'highest_earnings',
  LOWEST_EARNINGS = 'lowest_earnings',
  HIGHEST_PETROL = 'highest_petrol',
  LOWEST_PETROL = 'lowest_petrol',
  NEWEST = 'newest',
  OLDEST = 'oldest',
}

export enum RecordStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  UPCOMING = 'upcoming',
}
