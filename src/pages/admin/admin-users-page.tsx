import { useEffect, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  Eye,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { Modal } from '@/components/shared/modal';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/services/api';
import { usersService } from '@/services/users.service';
import type { AdminUserSummary, Role } from '@/types/api';
import { formatDate } from '@/utils/format';

type RoleFilter = 'ALL' | Role;
type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<RoleFilter>('ALL');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const [statusTarget, setStatusTarget] = useState<AdminUserSummary | null>(null);
  const [roleTarget, setRoleTarget] = useState<AdminUserSummary | null>(null);
  const [newRole, setNewRole] = useState<Role>('USER');

  const debouncedSearch = useDebouncedValue(search, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, role, status]);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'users', { search: debouncedSearch, role, status, page }],
    queryFn: () =>
      usersService.adminList({
        page,
        pageSize: 15,
        search: debouncedSearch.trim() || undefined,
        role: role === 'ALL' ? undefined : role,
        isActive: status === 'ALL' ? undefined : status === 'ACTIVE',
        sort: 'createdAt:desc',
      }),
    placeholderData: keepPreviousData,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      usersService.updateStatus(id, isActive),
    onSuccess: (updated) => {
      toast.success(
        updated.isActive
          ? `${updated.name} foi ativado.`
          : `${updated.name} foi desativado.`,
      );
      setStatusTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role: nextRole }: { id: string; role: Role }) =>
      usersService.updateRole(id, nextRole),
    onSuccess: (updated) => {
      toast.success(`Perfil de ${updated.name} atualizado.`);
      setRoleTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  function openRoleModal(user: AdminUserSummary) {
    setRoleTarget(user);
    setNewRole(user.role);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuários"
        description="Gerencie participantes, perfis e acesso ao bolão."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
            Atualizar
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome..."
              className="pl-9"
              aria-label="Buscar usuário"
            />
          </div>
          <Select
            value={role}
            onChange={(event) => setRole(event.target.value as RoleFilter)}
            aria-label="Filtrar por perfil"
          >
            <option value="ALL">Todos os perfis</option>
            <option value="USER">Participantes</option>
            <option value="ADMIN">Administradores</option>
          </Select>
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            aria-label="Filtrar por status"
          >
            <option value="ALL">Todos os status</option>
            <option value="ACTIVE">Ativos</option>
            <option value="INACTIVE">Inativos</option>
          </Select>
        </CardContent>
      </Card>

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">Não foi possível carregar os usuários</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {getApiErrorMessage(error)}
              </p>
            </div>
            <Button variant="outline" onClick={() => void refetch()}>
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : null}

      {!isLoading &&
      !isError &&
      data &&
      data.data.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum usuário encontrado"
          description="Ajuste a busca ou os filtros para ver outros usuários."
        />
      ) : null}

      {!isLoading && !isError && data && data.data.length > 0 ? (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Participante</TableHead>
                  <TableHead>CPF</TableHead>
                  <TableHead>Perfil</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Jogos</TableHead>
                  <TableHead>Participações</TableHead>
                  <TableHead>Cadastro</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.cpfMasked}
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                        {user.role === 'ADMIN' ? 'Admin' : 'Participante'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.isActive ? 'success' : 'destructive'}>
                        {user.isActive ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell>{user.gamesCount}</TableCell>
                    <TableCell>{user.participationsCount}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(user.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon" title="Detalhes">
                          <Link to={`/admin/users/${user.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Alterar perfil"
                          onClick={() => openRoleModal(user)}
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title={user.isActive ? 'Desativar' : 'Ativar'}
                          onClick={() => setStatusTarget(user)}
                        >
                          {user.isActive ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            onPageChange={setPage}
            disabled={isFetching}
          />
        </>
      ) : null}

      <Modal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desativar usuário' : 'Ativar usuário'}
        description={
          statusTarget
            ? `${statusTarget.name} será ${statusTarget.isActive ? 'desativado' : 'ativado'}.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setStatusTarget(null)}
              disabled={statusMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant={statusTarget?.isActive ? 'destructive' : 'default'}
              onClick={() => {
                if (statusTarget) {
                  statusMutation.mutate({
                    id: statusTarget.id,
                    isActive: !statusTarget.isActive,
                  });
                }
              }}
              disabled={statusMutation.isPending}
            >
              {statusMutation.isPending
                ? 'Salvando...'
                : statusTarget?.isActive
                  ? 'Desativar'
                  : 'Ativar'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Usuários inativos não conseguem autenticar no sistema. Você não pode
          desativar a própria conta nem o último administrador ativo.
        </p>
      </Modal>

      <Modal
        open={roleTarget !== null}
        onClose={() => setRoleTarget(null)}
        title="Alterar perfil"
        description={roleTarget ? roleTarget.name : undefined}
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRoleTarget(null)}
              disabled={roleMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (roleTarget) {
                  roleMutation.mutate({ id: roleTarget.id, role: newRole });
                }
              }}
              disabled={roleMutation.isPending || newRole === roleTarget?.role}
            >
              {roleMutation.isPending ? 'Salvando...' : 'Salvar perfil'}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <Label htmlFor="user-role">Perfil</Label>
          <Select
            id="user-role"
            value={newRole}
            onChange={(event) => setNewRole(event.target.value as Role)}
          >
            <option value="USER">Participante</option>
            <option value="ADMIN">Administrador</option>
          </Select>
        </div>
      </Modal>
    </div>
  );
}
