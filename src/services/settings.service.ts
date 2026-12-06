import { api } from '@/services/api';
import type {
  BolaoSettings,
  PixSettingsAdmin,
  PixSettingsPayload,
} from '@/types/api';

export const settingsService = {
  async getPix(): Promise<PixSettingsAdmin> {
    const { data } = await api.get<PixSettingsAdmin>('/admin/pix-settings');
    return data;
  },

  async updatePix(payload: PixSettingsPayload): Promise<PixSettingsAdmin> {
    const { data } = await api.put<PixSettingsAdmin>(
      '/admin/pix-settings',
      payload,
    );
    return data;
  },

  async getBolao(): Promise<BolaoSettings> {
    const { data } = await api.get<BolaoSettings>('/admin/bolao-settings');
    return data;
  },

  async updateBolao(currentContestNumber: number): Promise<BolaoSettings> {
    const { data } = await api.put<BolaoSettings>('/admin/bolao-settings', {
      currentContestNumber,
    });
    return data;
  },
};
