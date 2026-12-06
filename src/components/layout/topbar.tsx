import { useState } from 'react';
import { LogOut, Menu } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { initials } from '@/utils/format';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/participants': 'Participantes',
  '/games': 'Meus jogos',
  '/games/new': 'Novo jogo',
  '/payments': 'Pagamentos',
  '/results': 'Resultados',
  '/admin': 'Painel administrativo',
  '/admin/users': 'Usuários',
  '/admin/payments': 'Pagamentos',
  '/admin/contests': 'Concursos',
  '/admin/statistics': 'Estatísticas',
  '/admin/ai-games': 'Jogos da IA',
  '/admin/settings': 'Configurações',
  '/admin/audit': 'Auditoria',
};

function resolveTitle(pathname: string): string {
  if (pageTitles[pathname]) {
    return pageTitles[pathname];
  }

  if (pathname.startsWith('/admin/users/')) {
    return 'Detalhes do usuário';
  }

  if (pathname.startsWith('/payments/')) {
    return 'Detalhes do pagamento';
  }

  return 'Bolão dos Amigos';
}

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const title = resolveTitle(location.pathname);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      toast.success('Sessão encerrada com sucesso.');
    } catch {
      toast.error('Não foi possível encerrar a sessão no servidor.');
    } finally {
      setIsLoggingOut(false);
      navigate('/login', { replace: true });
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="hidden text-xs text-muted-foreground sm:block">
            Acompanhe suas participações e resultados
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-3 sm:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
            {user ? initials(user.name) : '?'}
          </div>
          <div className="text-right">
            <p className="max-w-[160px] truncate text-sm font-medium">
              {user?.name ?? 'Participante'}
            </p>
            <Badge variant={user?.role === 'ADMIN' ? 'default' : 'secondary'}>
              {user?.role === 'ADMIN' ? 'Administrador' : 'Participante'}
            </Badge>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="gap-2 text-muted-foreground hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">
            {isLoggingOut ? 'Saindo...' : 'Sair'}
          </span>
        </Button>
      </div>
    </header>
  );
}
