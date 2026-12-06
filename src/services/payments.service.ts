import { api } from '@/services/api';
import type {
  AdminPaymentListItem,
  AiGenerationOutcome,
  CancelParticipationResult,
  ConfirmPaymentResult,
  PaginatedResult,
  ParticipationPayment,
  PaymentSettings,
  PaymentStatus,
} from '@/types/api';

export type PaymentSort = 'createdAt:desc' | 'createdAt:asc';

export interface ListAdminPaymentsParams {
  page?: number;
  pageSize?: number;
  status?: PaymentStatus;
  search?: string;
  from?: string;
  to?: string;
  sort?: PaymentSort;
}

export const paymentsService = {
  async getSettings(): Promise<PaymentSettings> {
    const { data } = await api.get<PaymentSettings>('/payments/settings');
    return data;
  },

  async getParticipationPayment(
    participationId: string,
  ): Promise<ParticipationPayment> {
    const { data } = await api.get<ParticipationPayment>(
      `/participations/${participationId}/payment`,
    );
    return data;
  },

  async adminList(
    params: ListAdminPaymentsParams = {},
  ): Promise<PaginatedResult<AdminPaymentListItem>> {
    const { data } = await api.get<PaginatedResult<AdminPaymentListItem>>(
      '/admin/payments',
      { params },
    );
    return data;
  },

  async confirm(
    participationId: string,
    note?: string,
  ): Promise<ConfirmPaymentResult> {
    const { data } = await api.post<ConfirmPaymentResult>(
      `/admin/payments/${participationId}/confirm`,
      note ? { note } : {},
    );
    return data;
  },

  async cancelParticipation(
    participationId: string,
  ): Promise<CancelParticipationResult> {
    const { data } = await api.post<CancelParticipationResult>(
      `/admin/participations/${participationId}/cancel`,
    );
    return data;
  },

  async regenerateAi(participationId: string): Promise<AiGenerationOutcome> {
    const { data } = await api.post<AiGenerationOutcome>(
      `/admin/participations/${participationId}/regenerate-ai`,
    );
    return data;
  },
};
