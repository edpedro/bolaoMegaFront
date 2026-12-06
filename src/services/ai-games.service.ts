import { api } from '@/services/api';
import type { AdminAiGame, PaginatedResult } from '@/types/api';

export type AiGameSort = 'createdAt:desc' | 'createdAt:asc';

export interface ListAiGamesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  contestNumber?: number;
  sort?: AiGameSort;
}

export const aiGamesService = {
  async list(
    params: ListAiGamesParams = {},
  ): Promise<PaginatedResult<AdminAiGame>> {
    const { data } = await api.get<PaginatedResult<AdminAiGame>>(
      '/admin/ai/games',
      { params },
    );
    return data;
  },
};
