import { DashData } from './types';

export async function loadDashData(): Promise<DashData> {
  const response = await fetch('/emdash-observer/data/emdashdata.json');
  if (!response.ok) {
    throw new Error('Failed to load data');
  }
  return response.json();
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num);
}
