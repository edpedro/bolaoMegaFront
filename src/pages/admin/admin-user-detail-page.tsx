import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Mail,
  ShieldCheck,
  Ticket,
  Wand2,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { Modal } from '@/components/shared/modal';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import {
  AiStatusBadge,
  OriginBadge,
  PaymentStatusBadge,
} from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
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
import { usersService } from '@/services/users.service';
import {
  formatCurrencyFromCents,
  formatDate,
  formatDateTime,
} from '@/utils/format';

export function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [releaseOpen, setReleaseOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'users', 'detail', id],
    queryFn: () => usersService.adminDetail(id as string),
    enabled: Boolean(id),
  });

  const releaseMutation = useMutation({
    mutationFn: () => usersService.releaseManualGame(id as string),
    onSuccess: (result) => {
      toast.success(
        result.alreadyReleased
          ? 'O participante ja estava liberado para criar o jogo manual.'
          : 'Jogo manual liberado. O jogo da IA foi mantido sem alteracoes.',
      );
      setReleaseOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const hasActiveManualGame =
    data?.participations.some((participation) =>
      participation.games.some((game) => game.origin === 'USER'),
    ) ?? false;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detalhes do usuário"
        description="Participações, jogos e situação da conta."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin/users">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      ) : null}

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">Não foi possível carregar o usuário</p>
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

      {!isLoading && !isError && data ? (
        <>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>{data.name}</CardTitle>
                  <CardDescription className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" />
                      {data.cpfMasked}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Desde {formatDate(data.createdAt)}
                    </span>
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={data.role === 'ADMIN' ? 'default' : 'secondary'}>
                    {data.role === 'ADMIN' ? 'Administrador' : 'Participante'}
                  </Badge>
                  <Badge variant={data.isActive ? 'success' : 'destructive'}>
                    {data.isActive ? 'Ativo' : 'Inativo'}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Jogos
                  </p>
                  <p className="mt-1 text-lg font-semibold">{data.gamesCount}</p>
                </div>
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Participações
                  </p>
                  <p className="mt-1 text-lg font-semibold">
                    {data.participationsCount}
                  </p>
                </div>
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Tentativas de login
                  </p>
                  <p className="mt-1 text-lg font-semibold">
                    {data.failedLoginAttempts}
                  </p>
                </div>
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Bloqueado até
                  </p>
                  <p className="mt-1 text-lg font-semibold">
                    {data.lockedUntil ? formatDateTime(data.lockedUntil) : '—'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wand2 className="h-4 w-4 text-primary" />
                Controle do jogo manual
              </CardTitle>
              <CardDescription>
                Libere uma nova tentativa de jogo manual sem alterar o jogo
                gerado pela IA.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Jogo manual
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {hasActiveManualGame
                      ? 'Jogo ativo existente'
                      : data.manualGameCreatedAt
                        ? `Criado em ${formatDateTime(data.manualGameCreatedAt)}`
                        : 'Disponivel para criar'}
                  </p>
                </div>
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Jogo da IA
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {data.aiGameGeneratedAt
                      ? `Gerado em ${formatDateTime(data.aiGameGeneratedAt)}`
                      : 'Ainda nao gerado'}
                  </p>
                </div>
              </div>

              {hasActiveManualGame ? (
                <p className="text-sm text-muted-foreground">
                  Este participante ja possui um jogo manual ativo, por isso nao
                  pode ser liberado.
                </p>
              ) : data.manualGameCreatedAt ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    O participante esta bloqueado para criar o jogo manual. Ao
                    liberar, ele podera criar um novo jogo manual e o jogo da IA
                    permanecera inalterado.
                  </p>
                  <Button
                    type="button"
                    onClick={() => setReleaseOpen(true)}
                    disabled={releaseMutation.isPending}
                  >
                    <Wand2 className="h-4 w-4" />
                    Liberar novo jogo manual
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  O participante ja esta liberado para criar o jogo manual.
                </p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Ticket className="h-4 w-4 text-primary" />
              Participa����es
            </h2>

            {data.participations.length === 0 ? (
              <EmptyState
                icon={Ticket}
                title="Nenhuma participação"
                description="Este usuário ainda não realizou jogos."
              />
            ) : (
              data.participations.map((participation) => (
                <Card key={participation.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <CardTitle className="text-base">
                          Concurso {participation.targetContestNumber}
                        </CardTitle>
                        <CardDescription>
                          {formatDate(participation.createdAt)} &middot;{' '}
                          {formatCurrencyFromCents(participation.amountCents)}
                          {participation.paidAt
                            ? ` · pago em ${formatDate(participation.paidAt)}`
                            : ''}
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <PaymentStatusBadge
                          status={participation.paymentStatus}
                        />
                        <AiStatusBadge
                          status={participation.aiGenerationStatus}
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {participation.games.map((game) => (
                      <div key={game.id} className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <OriginBadge origin={game.origin} />
                          {game.algorithmVersion ? (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <ShieldCheck className="h-3 w-3" />
                              {game.algorithmVersion}
                            </span>
                          ) : null}
                        </div>
                        <NumberBalls
                          numbers={game.numbers}
                          size="sm"
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </>
      ) : null}

      <Modal
        open={releaseOpen}
        onClose={() => setReleaseOpen(false)}
        title="Liberar jogo manual"
        description={data ? data.name : undefined}
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReleaseOpen(false)}
              disabled={releaseMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => releaseMutation.mutate()}
              disabled={releaseMutation.isPending}
            >
              {releaseMutation.isPending ? 'Liberando...' : 'Liberar jogo manual'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          O participante podera criar um novo jogo manual. O jogo gerado pela
          IA permanecera sem alteracoes.
        </p>
      </Modal>
    </div>
  );
}
