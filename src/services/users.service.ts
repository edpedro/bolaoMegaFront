import { api } from '@/services/api';
import type {
  AdminUserDetail,
  AdminUserSummary,
  PaginatedResult,
  PublicParticipant,
  ReleaseManualGameResult,
  Role,
} from '@/types/api';

export type UserSort =
  | 'createdAt:desc'
  | 'createdAt:asc'
  | 'name:asc'
  | 'name:desc';

export interface ListParticipantsParams {
  search?: string;
  page?: number;
  pageSize?: number;
  sort?: UserSort;
}

export interface ListAdminUsersParams extends ListParticipantsParams {
  role?: Role;
  isActive?: boolean;
}

export const usersService = {
  async list(
    params: ListParticipantsParams = {},
  ): Promise<PaginatedResult<PublicParticipant>> {
    const { data } = await api.get<PaginatedResult<PublicParticipant>>(
      '/users',
      { params },
    );
    return data;
  },

  async me(): Promise<PublicParticipant> {
    const { data } = await api.get<PublicParticipant>('/users/me');
    return data;
  },

  async adminList(
    params: ListAdminUsersParams = {},
  ): Promise<PaginatedResult<AdminUserSummary>> {
    const { data } = await api.get<PaginatedResult<AdminUserSummary>>(
      '/admin/users',
      { params },
    );
    return data;
  },

  async adminDetail(id: string): Promise<AdminUserDetail> {
    const { data } = await api.get<AdminUserDetail>(`/admin/users/${id}`);
    return data;
  },

  async updateStatus(id: string, isActive: boolean): Promise<AdminUserSummary> {
    const { data } = await api.patch<AdminUserSummary>(
      `/admin/users/${id}/status`,
      { isActive },
    );
    return data;
  },

  async updateRole(id: string, role: Role): Promise<AdminUserSummary> {
    const { data } = await api.patch<AdminUserSummary>(
      `/admin/users/${id}/role`,
      { role },
    );
    return data;
  },

  async releaseManualGame(id: string): Promise<ReleaseManualGameResult> {
    const { data } = await api.post<ReleaseManualGameResult>(
      `/admin/users/${id}/release-manual-game`,
    );
    return data;
  },
};
