import { useEffect, useState, type ReactNode } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Plus,
  RefreshCw,
  Search,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/empty-state';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import {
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
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/services/api';
import { gamesService } from '@/services/games.service';
import { megaSenaService } from '@/services/mega-sena.service';
import type { GameOrigin } from '@/types/api';
import { formatDate, formatDateTime } from '@/utils/format';

type Tab = 'valid-games' | 'contest';
type OriginFilter = 'ALL' | GameOrigin;
type HitsFilter = 'ALL' | number;

const HITS_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
const selectClass =
  'h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';

function parseContestNumber(value: string): number | undefined {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function OriginFilterChips({
  value,
  onChange,
}: {
  value: OriginFilter;
  onChange: (value: OriginFilter) => void;
}) {
  const options: Array<{ value: OriginFilter; label: string }> = [
    { value: 'ALL', label: 'Todas as origens' },
    { value: 'USER', label: 'Manual' },
    { value: 'AI', label: 'IA' },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
            value === option.value
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-input text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function HitsSelect({
  value,
  onChange,
}: {
  value: HitsFilter;
  onChange: (value: HitsFilter) => void;
}) {
  return (
    <select
      value={String(value)}
      onChange={(event) =>
        onChange(
          event.target.value === 'ALL'
            ? 'ALL'
            : Number.parseInt(event.target.value, 10),
        )
      }
      className={selectClass}
      aria-label="Filtrar por acertos"
    >
      <option value="ALL">Todos os acertos</option>
      {HITS_OPTIONS.map((hits) => (
        <option key={hits} value={hits}>
          {hits} {hits === 1 ? 'acerto' : 'acertos'}
        </option>
      ))}
    </select>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
        active
          ? 'bg-primary/15 text-primary'
          : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

export function ResultsPage() {
  const [tab, setTab] = useState<Tab>('valid-games');

  const [search, setSearch] = useState('');
  const [origin, setOrigin] = useState<OriginFilter>('ALL');
  const [hits, setHits] = useState<HitsFilter>('ALL');
  const [contest, setContest] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 400);
  const debouncedContest = useDebouncedValue(contest, 400);
  const contestNumber = parseContestNumber(debouncedContest);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, origin, hits, debouncedContest]);

  const gamesQuery = useQuery({
    queryKey: [
      'games',
      'all',
      { search: debouncedSearch, origin, hits, contestNumber, page },
    ],
    queryFn: () =>
      gamesService.listAll({
        page,
        pageSize: 10,
        search: debouncedSearch.trim() || undefined,
        origin: origin === 'ALL' ? undefined : origin,
        hits: hits === 'ALL' ? undefined : hits,
        contestNumber,
        sort: 'createdAt:desc',
      }),
    placeholderData: keepPreviousData,
    enabled: tab === 'valid-games',
  });

  const [selectedContestId, setSelectedContestId] = useState('');
  const [contestOrigin, setContestOrigin] = useState<OriginFilter>('ALL');
  const [contestHits, setContestHits] = useState<HitsFilter>('ALL');
  const [resultPage, setResultPage] = useState(1);

  const contestsQuery = useQuery({
    queryKey: ['contests', 'selector', { status: 'FINALIZADO' }],
    queryFn: () =>
      megaSenaService.listContests({
        page: 1,
        pageSize: 100,
        status: 'FINALIZADO',
      }),
    enabled: tab === 'contest',
    staleTime: 60_000,
  });

  useEffect(() => {
    const first = contestsQuery.data?.data[0];
    if (!selectedContestId && first) {
      setSelectedContestId(first.id);
    }
  }, [selectedContestId, contestsQuery.data]);

  useEffect(() => {
    setResultPage(1);
  }, [selectedContestId, contestOrigin, contestHits]);

  const resultsQuery = useQuery({
    queryKey: [
      'contest-results',
      selectedContestId,
      { origin: contestOrigin, hits: contestHits, resultPage },
    ],
    queryFn: () =>
      megaSenaService.listContestResults(selectedContestId, {
        page: resultPage,
        pageSize: 10,
        origin: contestOrigin === 'ALL' ? undefined : contestOrigin,
        hits: contestHits === 'ALL' ? undefined : contestHits,
        sort: 'hits:desc',
      }),
    enabled: tab === 'contest' && Boolean(selectedContestId),
    placeholderData: keepPreviousData,
  });

  const contests = contestsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resultados"
        description="Confira os jogos válidos do bolão e a conferência por concurso."
        actions={
          <Button asChild>
            <Link to="/games/new">
              <Plus className="h-4 w-4" />
              Novo jogo
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2 rounded-lg border bg-card/40 p-1.5">
        <TabButton
          active={tab === 'valid-games'}
          onClick={() => setTab('valid-games')}
        >
          Jogos válidos
        </TabButton>
        <TabButton active={tab === 'contest'} onClick={() => setTab('contest')}>
          Conferência por concurso
        </TabButton>
      </div>

      {tab === 'valid-games' ? (
        <div className="space-y-6">
          <Card>
            <CardContent className="flex flex-col gap-3 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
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
                <div className="w-full lg:w-40">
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
                <HitsSelect value={hits} onChange={setHits} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void gamesQuery.refetch()}
                  disabled={gamesQuery.isFetching}
                >
                  <RefreshCw
                    className={
                      gamesQuery.isFetching ? 'animate-spin' : undefined
                    }
                  />
                  Atualizar
                </Button>
              </div>
              <OriginFilterChips value={origin} onChange={setOrigin} />
            </CardContent>
          </Card>

          {gamesQuery.isError ? (
            <Card className="border-destructive/40">
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium">Não foi possível carregar os jogos</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {getApiErrorMessage(gamesQuery.error)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => void gamesQuery.refetch()}
                >
                  Tentar novamente
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {gamesQuery.isLoading ? (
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

          {!gamesQuery.isLoading &&
          !gamesQuery.isError &&
          gamesQuery.data &&
          gamesQuery.data.data.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Nenhum jogo encontrado"
              description="Ajuste os filtros ou aguarde novas participações confirmadas."
            />
          ) : null}

          {!gamesQuery.isLoading &&
          !gamesQuery.isError &&
          gamesQuery.data &&
          gamesQuery.data.data.length > 0 ? (
            <>
              <div className="space-y-3">
                {gamesQuery.data.data.map((game) => (
                  <Card key={game.id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <CardTitle className="text-base">
                            {game.participant.name}
                          </CardTitle>
                          <CardDescription className="flex items-center gap-1.5">
                            <Trophy className="h-3.5 w-3.5" />
                            Concurso {game.targetContestNumber}
                          </CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <OriginBadge origin={game.origin} />
                          <PaymentStatusBadge status={game.paymentStatus} />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3">
                      <NumberBalls
                        numbers={game.numbers}
                        hitNumbers={game.hitNumbers}
                      />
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
                          <span>Aguardando conferência</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Pagination
                page={gamesQuery.data.meta.page}
                totalPages={gamesQuery.data.meta.totalPages}
                total={gamesQuery.data.meta.total}
                onPageChange={setPage}
                disabled={gamesQuery.isFetching}
              />
            </>
          ) : null}
        </div>
      ) : (
        <div className="space-y-6">
          {contestsQuery.isError ? (
            <Card className="border-destructive/40">
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium">
                    Não foi possível carregar os concursos
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {getApiErrorMessage(contestsQuery.error)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => void contestsQuery.refetch()}
                >
                  Tentar novamente
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {!contestsQuery.isLoading &&
          !contestsQuery.isError &&
          contests.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Nenhum concurso cadastrado"
              description="Assim que um resultado oficial for cadastrado, a conferência aparecerá aqui."
            />
          ) : null}

          {contests.length > 0 ? (
            <>
              <Card>
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    <label className="flex flex-1 flex-col gap-1 text-sm">
                      <span className="text-muted-foreground">Concurso</span>
                      <select
                        value={selectedContestId}
                        onChange={(event) =>
                          setSelectedContestId(event.target.value)
                        }
                        className={selectClass}
                        disabled={contestsQuery.isLoading}
                      >
                        {contests.map((item) => (
                          <option key={item.id} value={item.id}>
                            Concurso {item.contestNumber} —{' '}
                            {formatDate(item.drawDate)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="flex flex-col gap-1 text-sm">
                      <span className="text-muted-foreground">Acertos</span>
                      <HitsSelect value={contestHits} onChange={setContestHits} />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void resultsQuery.refetch()}
                      disabled={resultsQuery.isFetching || !selectedContestId}
                      className="lg:mt-5"
                    >
                      <RefreshCw
                        className={
                          resultsQuery.isFetching ? 'animate-spin' : undefined
                        }
                      />
                      Atualizar
                    </Button>
                  </div>
                  <OriginFilterChips
                    value={contestOrigin}
                    onChange={setContestOrigin}
                  />
                </CardContent>
              </Card>

              {resultsQuery.isError ? (
                <Card className="border-destructive/40">
                  <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-medium">
                        Não foi possível carregar a conferência
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {getApiErrorMessage(resultsQuery.error)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => void resultsQuery.refetch()}
                    >
                      Tentar novamente
                    </Button>
                  </CardContent>
                </Card>
              ) : null}

              {resultsQuery.isLoading ? (
                <Card>
                  <CardContent className="space-y-4 p-6">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ) : null}

              {!resultsQuery.isLoading && !resultsQuery.isError && resultsQuery.data ? (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-primary" />
                        Concurso {resultsQuery.data.contest.contestNumber}
                      </CardTitle>
                      <CardDescription>
                        {formatDate(resultsQuery.data.contest.drawDate)} &middot;{' '}
                        {resultsQuery.data.summary.checkedGames}{' '}
                        {resultsQuery.data.summary.checkedGames === 1
                          ? 'jogo conferido'
                          : 'jogos conferidos'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <NumberBalls
                        numbers={resultsQuery.data.contest.numbers}
                        size="lg"
                      />
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
                        {HITS_OPTIONS.map((value) => {
                          const count =
                            resultsQuery.data.summary.byHits[String(value)] ?? 0;
                          const isPrize = value >= 4;

                          return (
                            <div
                              key={value}
                              className={cn(
                                'rounded-lg border p-2 text-center',
                                isPrize
                                  ? 'border-emerald-500/40 bg-emerald-500/10'
                                  : 'bg-secondary/30',
                              )}
                            >
                              <p className="text-lg font-semibold">{count}</p>
                              <p className="text-xs text-muted-foreground">
                                {value} {value === 1 ? 'acerto' : 'acertos'}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        <span>Quadra: {resultsQuery.data.summary.quadra}</span>
                        <span>&middot;</span>
                        <span>Quina: {resultsQuery.data.summary.quina}</span>
                        <span>&middot;</span>
                        <span>Sena: {resultsQuery.data.summary.sena}</span>
                      </div>
                    </CardContent>
                  </Card>

                  {resultsQuery.data.data.length === 0 ? (
                    <EmptyState
                      icon={BarChart3}
                      title="Nenhum resultado com estes filtros"
                      description="Ajuste os filtros de origem ou acertos para ver outros jogos."
                    />
                  ) : (
                    <div className="space-y-3">
                      {resultsQuery.data.data.map((item) => (
                        <Card key={item.gameId}>
                          <CardHeader className="pb-3">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <CardTitle className="text-base">
                                  {item.participant.name}
                                </CardTitle>
                                <CardDescription>
                                  Conferido em {formatDateTime(item.checkedAt)}
                                </CardDescription>
                              </div>
                              <OriginBadge origin={item.origin} />
                            </div>
                          </CardHeader>
                          <CardContent className="flex flex-wrap items-center justify-between gap-3">
                            <NumberBalls
                              numbers={item.numbers}
                              hitNumbers={item.hitNumbers}
                            />
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span className="font-medium text-foreground">
                                {item.hits}{' '}
                                {item.hits === 1 ? 'acerto' : 'acertos'}
                              </span>
                              <ResultLabelBadge label={item.resultLabel} />
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}

                  <Pagination
                    page={resultsQuery.data.meta.page}
                    totalPages={resultsQuery.data.meta.totalPages}
                    total={resultsQuery.data.meta.total}
                    onPageChange={setResultPage}
                    disabled={resultsQuery.isFetching}
                  />
                </>
              ) : null}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
