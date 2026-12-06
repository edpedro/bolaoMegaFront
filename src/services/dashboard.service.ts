import { api } from '@/services/api';
import type { AdminDashboard, MyDashboard } from '@/types/api';

export const dashboardService = {
  async getMe(): Promise<MyDashboard> {
    const { data } = await api.get<MyDashboard>('/dashboard/me');
    return data;
  },

  async getAdmin(days = 30): Promise<AdminDashboard> {
    const { data } = await api.get<AdminDashboard>('/admin/dashboard', {
      params: { days },
    });
    return data;
  },
};
