import { useEffect, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { Modal } from '@/components/shared/modal';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import {
  AiStatusBadge,
  PaymentStatusBadge,
} from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/services/api';
import { paymentsService } from '@/services/payments.service';
import type { AdminPaymentListItem, PaymentStatus } from '@/types/api';
import {
  formatCurrencyFromCents,
  formatDate,
} from '@/utils/format';

type StatusFilter = 'ALL' | PaymentStatus;
type ActionKind = 'confirm' | 'cancel' | 'regenerate';

const statusFilters: Array<{ value: StatusFilter; label: string }> = [
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'PAID', label: 'Pagas' },
  { value: 'CANCELLED', label: 'Canceladas' },
  { value: 'ALL', label: 'Todas' },
];

interface ActionState {
  kind: ActionKind;
  item: AdminPaymentListItem;
}

export function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<ActionState | null>(null);
  const [note, setNote] = useState('');

  const debouncedSearch = useDebouncedValue(search, 400);

  useEffect(() => {
    setPage(1);
  }, [status, debouncedSearch]);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'payments', { status, search: debouncedSearch, page }],
    queryFn: () =>
      paymentsService.adminList({
        page,
        pageSize: 15,
        status: status === 'ALL' ? undefined : status,
        search: debouncedSearch.trim() || undefined,
        sort: 'createdAt:desc',
      }),
    placeholderData: keepPreviousData,
  });

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['participations'] });
    void queryClient.invalidateQueries({ queryKey: ['games'] });
  }

  const confirmMutation = useMutation({
    mutationFn: ({ id, note: text }: { id: string; note?: string }) =>
      paymentsService.confirm(id, text),
    onSuccess: (result) => {
      if (result.aiGenerationStatus === 'DONE') {
        toast.success('Pagamento confirmado e jogo da IA gerado.');
      } else if (result.aiGenerationStatus === 'FAILED') {
        toast.warning(
          result.aiError ??
            'Pagamento confirmado, mas a geração da IA falhou.',
        );
      } else {
        toast.success('Pagamento confirmado.');
      }
      setAction(null);
      invalidate();
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => paymentsService.cancelParticipation(id),
    onSuccess: () => {
      toast.success('Participação cancelada.');
      setAction(null);
      invalidate();
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: (id: string) => paymentsService.regenerateAi(id),
    onSuccess: (result) => {
      if (result.aiGenerationStatus === 'DONE') {
        toast.success('Jogo da IA gerado com sucesso.');
      } else {
        toast.error(result.error ?? 'Não foi possível gerar o jogo da IA.');
      }
      setAction(null);
      invalidate();
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  function openAction(kind: ActionKind, item: AdminPaymentListItem) {
    setNote('');
    setAction({ kind, item });
  }

  const isMutating =
    confirmMutation.isPending ||
    cancelMutation.isPending ||
    regenerateMutation.isPending;

  const actionTitle =
    action?.kind === 'confirm'
      ? 'Confirmar pagamento'
      : action?.kind === 'cancel'
        ? 'Cancelar participação'
        : 'Reprocessar jogo da IA';

  const actionDescription = action
    ? `${action.item.participantName} · Concurso ${action.item.targetContestNumber}`
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pagamentos"
        description="Confirme PIX manualmente e acompanhe a geração dos jogos."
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
          <div className="flex flex-wrap gap-2">
            {statusFilters.map((filter) => (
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
          </div>
          <div className="relative flex-1 lg:ml-auto lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar participante..."
              className="pl-9"
              aria-label="Buscar participante"
            />
          </div>
        </CardContent>
      </Card>

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">
                Não foi possível carregar os pagamentos
              </p>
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

      {!isLoading && !isError && data && data.data.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nenhum pagamento encontrado"
          description="Não há participações com os filtros selecionados."
        />
      ) : null}

      {!isLoading && !isError && data && data.data.length > 0 ? (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Participante</TableHead>
                  <TableHead>Concurso</TableHead>
                  <TableHead>Combinação</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Solicitação</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>IA</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((payment) => (
                  <TableRow key={payment.participationId}>
                    <TableCell className="font-medium">
                      {payment.participantName}
                    </TableCell>
                    <TableCell>{payment.targetContestNumber}</TableCell>
                    <TableCell>
                      <NumberBalls numbers={payment.manualNumbers} size="sm" />
                    </TableCell>
                    <TableCell>
                      {formatCurrencyFromCents(payment.amountCents)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(payment.createdAt)}
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={payment.paymentStatus} />
                    </TableCell>
                    <TableCell>
                      <AiStatusBadge status={payment.aiGenerationStatus} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon" title="Detalhes">
                          <Link to={`/payments/${payment.participationId}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        {payment.paymentStatus === 'PENDING' ? (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Confirmar pagamento"
                              className="text-emerald-400 hover:text-emerald-300"
                              onClick={() => openAction('confirm', payment)}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Cancelar participação"
                              className="text-destructive hover:text-destructive"
                              onClick={() => openAction('cancel', payment)}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        ) : null}
                        {payment.paymentStatus === 'PAID' &&
                        payment.aiGenerationStatus === 'FAILED' ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Reprocessar jogo da IA"
                            onClick={() => openAction('regenerate', payment)}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        ) : null}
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
        open={action !== null}
        onClose={() => setAction(null)}
        title={actionTitle}
        description={actionDescription}
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAction(null)}
              disabled={isMutating}
            >
              Voltar
            </Button>
            <Button
              type="button"
              variant={action?.kind === 'cancel' ? 'destructive' : 'default'}
              onClick={() => {
                if (!action) {
                  return;
                }
                if (action.kind === 'confirm') {
                  confirmMutation.mutate({
                    id: action.item.participationId,
                    note: note.trim() || undefined,
                  });
                } else if (action.kind === 'cancel') {
                  cancelMutation.mutate(action.item.participationId);
                } else {
                  regenerateMutation.mutate(action.item.participationId);
                }
              }}
              disabled={isMutating}
            >
              {isMutating
                ? 'Processando...'
                : action?.kind === 'confirm'
                  ? 'Confirmar pagamento'
                  : action?.kind === 'cancel'
                    ? 'Cancelar participação'
                    : 'Reprocessar IA'}
            </Button>
          </>
        }
      >
        {action?.kind === 'confirm' ? (
          <div className="space-y-3">
            <div className="rounded-lg border bg-secondary/30 p-3">
              <p className="text-sm font-medium">
                {formatCurrencyFromCents(action.item.amountCents)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Combinação manual:{' '}
                {action.item.manualNumbers
                  .map((number) => String(number).padStart(2, '0'))
                  .join(', ')}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-note">Observação (opcional)</Label>
              <Input
                id="confirm-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Ex.: confirmado no extrato do PIX"
                maxLength={500}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              A confirmação é definitiva e dispara a geração automática do
              segundo jogo.
            </p>
          </div>
        ) : null}

        {action?.kind === 'cancel' ? (
          <p className="text-sm text-muted-foreground">
            A participação deixa de aparecer nos jogos válidos. Esta ação não
            exclui a combinação, que continua reservada.
          </p>
        ) : null}

        {action?.kind === 'regenerate' ? (
          <p className="text-sm text-muted-foreground">
            O pagamento já está confirmado, mas a geração do jogo da IA falhou.
            O reprocessamento tentará gerar uma combinação inédita.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
