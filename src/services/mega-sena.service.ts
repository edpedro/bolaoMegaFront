import { api } from '@/services/api';
import type {
  Contest,
  ContestCheckResult,
  ContestDeletionResult,
  ContestResults,
  GameOrigin,
  MegaSenaImportSummary,
  PaginatedResult,
} from '@/types/api';

export type ContestResultSort =
  | 'hits:desc'
  | 'hits:asc'
  | 'checkedAt:desc'
  | 'checkedAt:asc';

export interface ListContestsParams {
  page?: number;
  pageSize?: number;
  latestOnly?: boolean;
  status?: string;
}

export interface ListContestResultsParams {
  page?: number;
  pageSize?: number;
  participantId?: string;
  origin?: GameOrigin;
  hits?: number;
  sort?: ContestResultSort;
}

export interface CreateContestPayload {
  contestNumber: number;
  drawDate: string;
  numbers: number[];
  prizeEstimated?: number;
  status?: string;
}

export interface UpdateContestPayload {
  drawDate?: string;
  numbers?: number[];
  prizeEstimated?: number;
  status?: string;
  reason: string;
}

export const megaSenaService = {
  async listContests(
    params: ListContestsParams = {},
  ): Promise<PaginatedResult<Contest>> {
    const { data } = await api.get<PaginatedResult<Contest>>(
      '/mega-sena/contests',
      { params },
    );
    return data;
  },

  async latestContest(): Promise<Contest> {
    const { data } = await api.get<Contest>('/mega-sena/contests/latest');
    return data;
  },

  async getContest(id: string): Promise<Contest> {
    const { data } = await api.get<Contest>(`/mega-sena/contests/${id}`);
    return data;
  },

  async listContestResults(
    id: string,
    params: ListContestResultsParams = {},
  ): Promise<ContestResults> {
    const { data } = await api.get<ContestResults>(
      `/mega-sena/contests/${id}/results`,
      { params },
    );
    return data;
  },

  async createContest(payload: CreateContestPayload): Promise<ContestCheckResult> {
    const { data } = await api.post<ContestCheckResult>(
      '/admin/mega-sena/contests',
      payload,
    );
    return data;
  },

  async updateContest(
    id: string,
    payload: UpdateContestPayload,
  ): Promise<ContestCheckResult> {
    const { data } = await api.put<ContestCheckResult>(
      `/admin/mega-sena/contests/${id}`,
      payload,
    );
    return data;
  },

  async recheckContest(id: string): Promise<ContestCheckResult> {
    const { data } = await api.post<ContestCheckResult>(
      `/admin/mega-sena/contests/${id}/recheck`,
    );
    return data;
  },

  async deleteContest(id: string): Promise<ContestDeletionResult> {
    const { data } = await api.delete<ContestDeletionResult>(
      `/admin/mega-sena/contests/${id}`,
    );
    return data;
  },

  async importContests(input: {
    file?: File;
    sourceUrl?: string;
  }): Promise<MegaSenaImportSummary> {
    if (input.file) {
      const formData = new FormData();
      formData.append('file', input.file);
      const { data } = await api.post<MegaSenaImportSummary>(
        '/admin/mega-sena/import',
        formData,
      );
      return data;
    }

    const { data } = await api.post<MegaSenaImportSummary>(
      '/admin/mega-sena/import',
      { sourceUrl: input.sourceUrl },
    );
    return data;
  },
};
