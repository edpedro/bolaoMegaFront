import { api } from '@/services/api';
import type {
  GameOrigin,
  GameView,
  PaginatedResult,
  PaymentStatus,
} from '@/types/api';

export type GameSort = 'createdAt:desc' | 'createdAt:asc';

export interface ListMyGamesParams {
  page?: number;
  pageSize?: number;
  contestNumber?: number;
  origin?: GameOrigin;
  sort?: GameSort;
}

export interface ListGamesParams extends ListMyGamesParams {
  participantId?: string;
  hits?: number;
  paymentStatus?: PaymentStatus;
  search?: string;
}

export const gamesService = {
  async listMine(
    params: ListMyGamesParams = {},
  ): Promise<PaginatedResult<GameView>> {
    const { data } = await api.get<PaginatedResult<GameView>>(
      '/games/my-games',
      { params },
    );
    return data;
  },

  async listAll(
    params: ListGamesParams = {},
  ): Promise<PaginatedResult<GameView>> {
    const { data } = await api.get<PaginatedResult<GameView>>('/games', {
      params,
    });
    return data;
  },

  async get(id: string): Promise<GameView> {
    const { data } = await api.get<GameView>(`/games/${id}`);
    return data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/games/${id}`);
  },
};
