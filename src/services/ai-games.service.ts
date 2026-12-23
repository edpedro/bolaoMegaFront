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

  async exportExcel(
    params: Omit<ListAiGamesParams, 'page' | 'pageSize'> = {},
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await api.get<Blob>('/admin/ai/games/export', {
      params,
      responseType: 'blob',
    });
    const disposition = response.headers['content-disposition'] as
      | string
      | undefined;
    const match = disposition?.match(/filename="?([^";]+)"?/);

    return {
      blob: response.data,
      filename: match?.[1] ?? 'jogos-ia.xlsx',
    };
  },
};
