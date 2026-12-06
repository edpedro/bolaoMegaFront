import {
  BarChart3,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/auth-context';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  soon?: boolean;
  end?: boolean;
}

const mainNav: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/participants', label: 'Participantes', icon: Users },
  { to: '/games', label: 'Meus jogos', icon: Ticket },
  { to: '/payments', label: 'Pagamentos', icon: CreditCard },
  { to: '/results', label: 'Resultados', icon: BarChart3 },
];

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Painel admin', icon: ShieldCheck, end: true },
  { to: '/admin/users', label: 'Usuários', icon: Users },
  { to: '/admin/payments', label: 'Pagamentos', icon: Wallet },
  { to: '/admin/contests', label: 'Concursos', icon: CalendarDays },
  { to: '/admin/statistics', label: 'Estatísticas', icon: BarChart3 },
  { to: '/admin/ai-games', label: 'Jogos da IA', icon: Sparkles },
  { to: '/admin/settings', label: 'Configurações', icon: Settings },
  { to: '/admin/audit', label: 'Auditoria', icon: ScrollText },
];

function NavSection({
  title,
  items,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      <p className="px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      {items.map(({ to, label, icon: Icon, soon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="flex-1">{label}</span>
          {soon ? (
            <Badge variant="secondary" className="px-1.5 text-[10px]">
              em breve
            </Badge>
          ) : null}
        </NavLink>
      ))}
    </div>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b px-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Trophy className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight">Bolão dos Amigos</p>
          <p className="text-xs text-muted-foreground">Mega-Sena</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto p-4">
        <NavSection title="Principal" items={mainNav} onNavigate={onNavigate} />
        {user?.role === 'ADMIN' ? (
          <NavSection
            title="Administração"
            items={adminNav}
            onNavigate={onNavigate}
          />
        ) : null}
      </nav>

      <div className="border-t p-4">
        <p className="text-xs text-muted-foreground">
          Bolão dos Amigos &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
