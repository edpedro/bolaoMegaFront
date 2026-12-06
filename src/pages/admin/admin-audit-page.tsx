import { useEffect, useState } from 'react';
import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  Eye,
  FilterX,
  RefreshCw,
  ScrollText,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/empty-state';
import { Modal } from '@/components/shared/modal';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { auditService } from '@/services/audit.service';
import { getApiErrorMessage } from '@/services/api';
import type { AuditLogItem } from '@/types/api';
import { formatDateTime } from '@/utils/format';

function startOfDay(value: string): string | undefined {
  if (!value) {
    return undefined;
  }

  return new Date(`${value}T00:00:00.000Z`).toISOString();
}

function endOfDay(value: string): string | undefined {
  if (!value) {
    return undefined;
  }

  return new Date(`${value}T23:59:59.999Z`).toISOString();
}

export function AdminAuditPage() {
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [userId, setUserId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditLogItem | null>(null);

  const debouncedAction = useDebouncedValue(action, 400);
  const debouncedEntity = useDebouncedValue(entity, 400);
  const debouncedUserId = useDebouncedValue(userId, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedAction, debouncedEntity, debouncedUserId, from, to]);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: [
      'admin',
      'audit',
      {
        action: debouncedAction,
        entity: debouncedEntity,
        userId: debouncedUserId,
        from,
        to,
        page,
      },
    ],
    queryFn: () =>
      auditService.list({
        page,
        pageSize: 20,
        action: debouncedAction.trim() || undefined,
        entity: debouncedEntity.trim() || undefined,
        userId: debouncedUserId.trim() || undefined,
        from: startOfDay(from),
        to: endOfDay(to),
        sort: 'createdAt:desc',
      }),
    placeholderData: keepPreviousData,
  });

  const hasFilters = Boolean(action || entity || userId || from || to);

  function clearFilters() {
    setAction('');
    setEntity('');
    setUserId('');
    setFrom('');
    setTo('');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs de auditoria"
        description="Histórico de ações administrativas e eventos do sistema."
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
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={action}
              onChange={(event) => setAction(event.target.value)}
              placeholder="Ação"
              className="pl-9"
              aria-label="Filtrar por ação"
            />
          </div>
          <Input
            value={entity}
            onChange={(event) => setEntity(event.target.value)}
            placeholder="Entidade"
            aria-label="Filtrar por entidade"
          />
          <Input
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            placeholder="ID do usuário"
            aria-label="Filtrar por usuário"
          />
          <Input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            aria-label="Data inicial"
          />
          <Input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            aria-label="Data final"
          />
          {hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="justify-self-start text-muted-foreground"
              onClick={clearFilters}
            >
              <FilterX className="h-4 w-4" />
              Limpar filtros
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">Não foi possível carregar os logs</p>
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
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && data && data.data.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="Nenhum log encontrado"
          description="Ajuste os filtros ou aguarde novas ações administrativas."
        />
      ) : null}

      {!isLoading && !isError && data && data.data.length > 0 ? (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/hora</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Entidade</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead className="text-right">Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(log.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{log.entity}</span>
                      {log.entityId ? (
                        <p className="font-mono text-xs text-muted-foreground">
                          {log.entityId}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {log.user ? (
                        <Link
                          to={`/admin/users/${log.user.id}`}
                          className="text-sm text-primary hover:underline"
                        >
                          {log.user.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          Sistema
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.ip ?? '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Ver detalhes"
                          onClick={() => setSelected(log)}
                        >
                          <Eye className="h-4 w-4" />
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
        open={selected !== null}
        onClose={() => setSelected(null)}
        title="Detalhes do log"
        description={
          selected
            ? `${selected.action} · ${formatDateTime(selected.createdAt)}`
            : undefined
        }
        size="lg"
        footer={
          <Button type="button" onClick={() => setSelected(null)}>
            Fechar
          </Button>
        }
      >
        {selected ? (
          <div className="space-y-3">
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <p>
                <span className="text-muted-foreground">Entidade:</span>{' '}
                {selected.entity}
              </p>
              <p>
                <span className="text-muted-foreground">ID:</span>{' '}
                {selected.entityId ?? '—'}
              </p>
              <p>
                <span className="text-muted-foreground">Usuário:</span>{' '}
                {selected.user?.name ?? 'Sistema'}
              </p>
              <p>
                <span className="text-muted-foreground">IP:</span>{' '}
                {selected.ip ?? '—'}
              </p>
            </div>
            {selected.userAgent ? (
              <p className="break-all text-xs text-muted-foreground">
                {selected.userAgent}
              </p>
            ) : null}
            <div className="space-y-2">
              <p className="text-sm font-medium">Metadados</p>
              <pre className="max-h-72 overflow-auto rounded-lg border bg-secondary/20 p-3 text-xs">
                {selected.metadata === null ||
                selected.metadata === undefined
                  ? 'Sem metadados.'
                  : JSON.stringify(selected.metadata, null, 2)}
              </pre>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
