import { api } from '@/services/api';
import type {
  CreatedParticipation,
  PaginatedResult,
  ParticipationView,
  PaymentStatus,
} from '@/types/api';

export type ParticipationSort = 'createdAt:desc' | 'createdAt:asc';

export interface ListMyParticipationsParams {
  page?: number;
  pageSize?: number;
  paymentStatus?: PaymentStatus;
  contestNumber?: number;
  sort?: ParticipationSort;
}

export const participationsService = {
  async create(numbers: number[]): Promise<CreatedParticipation> {
    const { data } = await api.post<CreatedParticipation>('/participations', {
      numbers,
    });
    return data;
  },

  async restoreManualGame(numbers: number[]): Promise<ParticipationView> {
    const { data } = await api.post<ParticipationView>(
      '/participations/restore-manual-game',
      { numbers },
    );
    return data;
  },

  async listMine(
    params: ListMyParticipationsParams = {},
  ): Promise<PaginatedResult<ParticipationView>> {
    const { data } = await api.get<PaginatedResult<ParticipationView>>(
      '/participations/my',
      { params },
    );
    return data;
  },

  async get(id: string): Promise<ParticipationView> {
    const { data } = await api.get<ParticipationView>(`/participations/${id}`);
    return data;
  },
};
