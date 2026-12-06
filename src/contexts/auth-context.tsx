import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '@/services/auth.service';
import type { AuthUser, RegisterPayload } from '@/types/api';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  checkCpf: (cpf: string) => Promise<{ registered: boolean }>;
  login: (cpf: string) => Promise<{ accessToken: string; user: AuthUser }>;
  register: (payload: RegisterPayload) => Promise<{
    id: string;
    name: string;
    role: string;
    createdAt: string;
  }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;

    authService
      .refresh()
      .then((session) => {
        if (active) {
          setUser(session?.user ?? null);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      queryClient.clear();
    };

    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [queryClient]);

  const checkCpf = useCallback(
    async (cpf: string) => authService.checkCpf(cpf),
    [],
  );

  const login = useCallback(
    async (cpf: string) => {
      const session = await authService.login(cpf);
      setUser(session.user);
      queryClient.clear();
      return session;
    },
    [queryClient],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => authService.register(payload),
    [],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        checkCpf,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }

  return context;
}
