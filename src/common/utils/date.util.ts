import { DateFilter } from '../interfaces';

export function getDateRange(
  filter: DateFilter,
  startDate?: string,
  endDate?: string,
): { start: Date; end: Date } | null {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999);

  switch (filter) {
    case DateFilter.TODAY:
      return { start: today, end: endOfToday };

    case DateFilter.YESTERDAY: {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const endYesterday = new Date(yesterday);
      endYesterday.setHours(23, 59, 59, 999);
      return { start: yesterday, end: endYesterday };
    }

    case DateFilter.THIS_WEEK: {
      const start = new Date(today);
      start.setDate(start.getDate() - start.getDay());
      return { start, end: endOfToday };
    }

    case DateFilter.LAST_WEEK: {
      const start = new Date(today);
      start.setDate(start.getDate() - start.getDay() - 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    }

    case DateFilter.THIS_MONTH:
      return {
        start: new Date(now.getFullYear(), now.getMonth(), 1),
        end: endOfToday,
      };

    case DateFilter.LAST_MONTH:
      return {
        start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        end: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
      };

    case DateFilter.LAST_3_MONTHS: {
      const start = new Date(today);
      start.setMonth(start.getMonth() - 3);
      return { start, end: endOfToday };
    }

    case DateFilter.LAST_6_MONTHS: {
      const start = new Date(today);
      start.setMonth(start.getMonth() - 6);
      return { start, end: endOfToday };
    }

    case DateFilter.CURRENT_YEAR:
      return {
        start: new Date(now.getFullYear(), 0, 1),
        end: endOfToday,
      };

    case DateFilter.PREVIOUS_YEAR:
      return {
        start: new Date(now.getFullYear() - 1, 0, 1),
        end: new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999),
      };

    case DateFilter.CUSTOM:
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        return { start, end };
      }
      return null;

    default:
      return null;
  }
}

export function datesOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date,
): boolean {
  return start1 <= end2 && start2 <= end1;
}

export function getRecordStatus(
  startDate: Date,
  endDate: Date,
): 'active' | 'completed' | 'upcoming' {
  const now = new Date();
  if (now < startDate) return 'upcoming';
  if (now > endDate) return 'completed';
  return 'active';
}

export function getMonthLabels(count = 12): string[] {
  const labels: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(
      d.toLocaleString('default', { month: 'short', year: '2-digit' }),
    );
  }
  return labels;
}
