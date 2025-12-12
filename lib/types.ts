export interface DashDataPoint {
  day: number;
  date: string;
  count: number;
  dash: number;
  emdash: number;
  both: number;
  emdashRate: number;
  dashRate: number;
  bothRate: number;
  anyDashRate: number;
}

export interface DashData {
  data: DashDataPoint[];
  meta: {
    totalDays: number;
    startDate: string;
    endDate: string;
    totalComments: number;
  };
}

export type MetricType = 'emdashRate' | 'dashRate' | 'anyDashRate';
