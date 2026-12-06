import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CreditCard,
  Plus,
  RefreshCw,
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
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/services/api';
import { participationsService } from '@/services/participations.service';
import type { PaymentStatus } from '@/types/api';
import { formatCurrencyFromCents, formatDate } from '@/utils/format';
import { cn } from '@/lib/utils';

type StatusFilter = PaymentStatus | 'ALL';

const filters: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'PAID', label: 'Pagas' },
  { value: 'CANCELLED', label: 'Canceladas' },
];

export function PaymentsPage() {
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['participations', 'my', { status, page }],
    queryFn: () =>
      participationsService.listMine({
        page,
        pageSize: 10,
        paymentStatus: status === 'ALL' ? undefined : status,
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pagamentos"
        description="Acompanhe o status das suas participações e os dados de PIX."
        actions={
          <Button asChild>
            <Link to="/games/new">
              <Plus className="h-4 w-4" />
              Novo jogo
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setStatus(filter.value)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
              status === filter.value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-input text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
            )}
          >
            {filter.label}
          </button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="ml-auto text-muted-foreground"
        >
          <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
          Atualizar
        </Button>
      </div>

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">Não foi possível carregar pagamentos</p>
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
                <Skeleton className="h-4 w-52" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {!isLoading && !isError && data && data.data.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Nenhuma participação encontrada"
          description={
            status === 'ALL'
              ? 'Crie seu primeiro jogo para começar a participar.'
              : 'Não há participações com este status.'
          }
          action={
            status === 'ALL' ? (
              <Button asChild>
                <Link to="/games/new">
                  <Plus className="h-4 w-4" />
                  Criar jogo
                </Link>
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setStatus('ALL')}>
                Ver todas
              </Button>
            )
          }
        />
      ) : null}

      {!isLoading && !isError && data && data.data.length > 0 ? (
        <>
          <div className="space-y-3">
            {data.data.map((participation) => (
              <Card key={participation.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle className="text-base">
                        Concurso {participation.targetContestNumber}
                      </CardTitle>
                      <CardDescription>
                        Criada em {formatDate(participation.createdAt)} &middot;{' '}
                        {formatCurrencyFromCents(participation.amountCents)}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <PaymentStatusBadge status={participation.paymentStatus} />
                      <AiStatusBadge status={participation.aiGenerationStatus} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {participation.manualGame ? (
                    <div>
                      <div className="mb-1.5 flex items-center gap-2">
                        <OriginBadge origin="USER" />
                        <ResultLabelBadge
                          label={participation.manualGame.result?.resultLabel ?? null}
                        />
                      </div>
                      <NumberBalls
                        numbers={participation.manualGame.numbers}
                        hitNumbers={
                          participation.manualGame.result?.hitNumbers ?? []
                        }
                        size="sm"
                      />
                    </div>
                  ) : null}

                  {participation.aiGame ? (
                    <div>
                      <div className="mb-1.5 flex items-center gap-2">
                        <OriginBadge origin="AI" />
                        <ResultLabelBadge
                          label={participation.aiGame.result?.resultLabel ?? null}
                        />
                      </div>
                      <NumberBalls
                        numbers={participation.aiGame.numbers}
                        hitNumbers={
                          participation.aiGame.result?.hitNumbers ?? []
                        }
                        size="sm"
                      />
                    </div>
                  ) : null}

                  <div className="flex justify-end">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/payments/${participation.id}`}>
                        Ver detalhes
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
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
