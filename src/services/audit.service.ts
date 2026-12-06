import { api } from '@/services/api';
import type { AuditLogItem, PaginatedResult } from '@/types/api';

export type AuditSort = 'createdAt:desc' | 'createdAt:asc';

export interface ListAuditLogsParams {
  page?: number;
  pageSize?: number;
  action?: string;
  entity?: string;
  entityId?: string;
  userId?: string;
  from?: string;
  to?: string;
  sort?: AuditSort;
}

export const auditService = {
  async list(
    params: ListAuditLogsParams = {},
  ): Promise<PaginatedResult<AuditLogItem>> {
    const { data } = await api.get<PaginatedResult<AuditLogItem>>(
      '/admin/audit-logs',
      { params },
    );
    return data;
  },
};
