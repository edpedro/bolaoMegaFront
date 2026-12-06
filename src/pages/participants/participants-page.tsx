import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { PaymentStatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/services/api';
import { usersService } from '@/services/users.service';
import { formatDate, initials } from '@/utils/format';

export function ParticipantsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['participants', { search: debouncedSearch, page }],
    queryFn: () =>
      usersService.list({
        search: debouncedSearch.trim() || undefined,
        page,
        pageSize: 12,
        sort: 'createdAt:desc',
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Participantes"
        description="Conheça as pessoas que já estão participando do bolão."
        actions={
          <Button asChild>
            <Link to="/games/new">
              <Plus className="h-4 w-4" />
              Novo jogo
            </Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar participante pelo nome..."
              className="pl-9"
              aria-label="Buscar participante"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
            Atualizar
          </Button>
        </CardContent>
      </Card>

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">Não foi possível carregar participantes</p>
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
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3 p-6">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {!isLoading && !isError && data && data.data.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum participante encontrado"
          description={
            search
              ? 'Tente buscar por outro nome.'
              : 'Assim que novas pessoas se cadastrarem, elas aparecerão aqui.'
          }
          action={
            search ? (
              <Button variant="outline" onClick={() => setSearch('')}>
                Limpar busca
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {!isLoading && !isError && data && data.data.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.data.map((participant) => (
              <Card key={participant.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                        {initials(participant.name)}
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">
                          {participant.name}
                        </CardTitle>
                        <CardDescription>
                          Desde {formatDate(participant.createdAt)}
                        </CardDescription>
                      </div>
                    </div>
                    <PaymentStatusBadge
                      status={participant.participationStatus}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border bg-secondary/30 p-3">
                      <p className="text-lg font-semibold">
                        {participant.gamesCount}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {participant.gamesCount === 1 ? 'jogo' : 'jogos'}
                      </p>
                    </div>
                    <div className="rounded-lg border bg-secondary/30 p-3">
                      <p className="text-lg font-semibold">
                        {participant.participationsCount}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {participant.participationsCount === 1
                          ? 'participação'
                          : 'participações'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            onPageChange={setPage}
            disabled={isFetching}
          />
        </>
      ) : null}
    </div>
  );
}
