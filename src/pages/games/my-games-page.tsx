import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Plus,
  RefreshCw,
  Ticket,
  Trophy,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/empty-state';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import {
  AiStatusBadge,
  OriginBadge,
  PaymentStatusBadge,
  ResultLabelBadge,
} from '@/components/shared/status-badge';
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
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { gamesService } from '@/services/games.service';
import { dashboardService } from '@/services/dashboard.service';
import { cn } from '@/lib/utils';
import type { GameOrigin } from '@/types/api';
import { formatDate } from '@/utils/format';

type OriginFilter = 'ALL' | GameOrigin;

const originFilters: Array<{ value: OriginFilter; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'USER', label: 'Manual' },
  { value: 'AI', label: 'IA' },
];

function parseContestNumber(value: string): number | undefined {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function MyGamesPage() {
  const [origin, setOrigin] = useState<OriginFilter>('ALL');
  const [contest, setContest] = useState('');
  const [page, setPage] = useState(1);

  const debouncedContest = useDebouncedValue(contest, 400);
  const contestNumber = parseContestNumber(debouncedContest);

  useEffect(() => {
    setPage(1);
  }, [origin, debouncedContest]);

  const {
    data: dashboard,
  } = useQuery({
    queryKey: ['dashboard', 'me'],
    queryFn: dashboardService.getMe,
    staleTime: 30_000,
  });

  const canCreateManualGame = dashboard?.canCreateManualGame ?? true;

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['games', 'my', { origin, contestNumber, page }],
    queryFn: () =>
      gamesService.listMine({
        page,
        pageSize: 10,
        origin: origin === 'ALL' ? undefined : origin,
        contestNumber,
        sort: 'createdAt:desc',
      }),
    placeholderData: keepPreviousData,
  });

  async function handleDelete(gameId: string) {
    if (!window.confirm('Tem certeza que deseja excluir este jogo?')) {
      return;
    }
    try {
      await gamesService.remove(gameId);
      toast.success('Jogo excluido com sucesso.');
      void refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meus jogos"
        description="Acompanhe suas combinacoes manuais e as geradas pela inteligencia estatistica."
        actions={
          canCreateManualGame ? (
            <Button asChild>
              <Link to="/games/new">
                <Plus className="h-4 w-4" />
                Novo jogo
              </Link>
            </Button>
          ) : null
        }
      />

      {canCreateManualGame === false && (
        <Card className="border-amber-50/40 bg-amber-50/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-800">
                Voce ja criou seu jogo manual. Cada participante pode criar
                apenas um.
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2">
            {originFilters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setOrigin(filter.value)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                  origin === filter.value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-input text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="sm:ml-auto sm:w-48">
            <Input
              value={contest}
              onChange={(event) =>
                setContest(event.target.value.replace(/\D/g, ''))
              }
              inputMode="numeric"
              placeholder="Concurso"
              aria-label="Filtrar por concurso"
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
              <p className="font-medium">Nao foi possivel carregar seus jogos</p>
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
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3 p-6">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {!isLoading && !isError && data && data.data.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="Nenhum jogo encontrado"
          description={
            origin !== 'ALL' || contestNumber
              ? 'Tente ajustar os filtros para ver outros jogos.'
              : 'Crie sua primeira combinacao para comecar a participar.'
          }
          action={
            canCreateManualGame ? (
              <Button asChild>
                <Link to="/games/new">
                  <Plus className="h-4 w-4" />
                  Criar jogo
                </Link>
              </Button>
            ) : null
          }
        />
      ) : null}

      {!isLoading && !isError && data && data.data.length > 0 ? (
        <>
          <div className="space-y-3">
            {data.data.map((game) => {
              const canDelete =
                game.origin === 'USER' && game.paymentStatus !== 'PAID';
              return (
                <Card key={game.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Trophy className="h-4 w-4 text-primary" />
                          Concurso {game.targetContestNumber}
                        </CardTitle>
                        <CardDescription>
                          Registrado em {formatDate(game.createdAt)}
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <OriginBadge origin={game.origin} />
                        <PaymentStatusBadge status={game.paymentStatus} />
                        <AiStatusBadge status={game.aiGenerationStatus} />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <NumberBalls
                      numbers={game.numbers}
                      hitNumbers={game.hitNumbers}
                      size="md"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        {game.result ? (
                          <>
                            <span className="font-medium text-foreground">
                              {game.hits}{' '}
                              {game.hits === 1 ? 'acerto' : 'acertos'}
                            </span>
                            <ResultLabelBadge label={game.resultLabel} />
                          </>
                        ) : (
                          <span>Aguardando conferencia do concurso</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/payments/${game.participationId}`}>
                            Ver participacao
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        </Button>
                        {canDelete && (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(game.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Excluir
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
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
