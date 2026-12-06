import { api, refreshSession, setAccessToken } from '@/services/api';
import type {
  AuthUser,
  CpfStatusResponse,
  LoginResponse,
  RegisteredUser,
} from '@/types/api';

export const authService = {
  async checkCpf(cpf: string): Promise<CpfStatusResponse> {
    const { data } = await api.post<CpfStatusResponse>('/auth/cpf/status', {
      cpf,
    });
    return data;
  },

  async login(cpf: string): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', { cpf });
    setAccessToken(data.accessToken);
    return data;
  },

  async register(
    payload: RegisteredUserInput,
  ): Promise<RegisteredUser> {
    const { data } = await api.post<RegisteredUser>('/auth/register', payload);
    return data;
  },

  async me(): Promise<AuthUser> {
    const { data } = await api.get<AuthUser>('/auth/me');
    return data;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
    }
  },

  refresh: refreshSession,
};

export interface RegisteredUserInput {
  name: string;
  cpf: string;
}
