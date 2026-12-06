import { api } from '@/services/api';
import type { AdminStatistics, StatisticsResult } from '@/types/api';

export type StatisticsWindow = 'all' | '20' | '50' | '100';

export const statisticsService = {
  async get(window: StatisticsWindow = 'all'): Promise<StatisticsResult> {
    const { data } = await api.get<StatisticsResult>('/statistics', {
      params: { window },
    });
    return data;
  },

  async getAdmin(): Promise<AdminStatistics> {
    const { data } = await api.get<AdminStatistics>('/admin/statistics');
    return data;
  },
};
