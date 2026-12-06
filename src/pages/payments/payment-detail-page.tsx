import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  QrCode,
  RefreshCw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { CopyButton } from '@/components/shared/copy-button';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import {
  AiStatusBadge,
  OriginBadge,
  PaymentStatusBadge,
} from '@/components/shared/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { paymentsService } from '@/services/payments.service';
import {
  formatCurrencyFromCents,
  formatDate,
  formatDateTime,
} from '@/utils/format';

export function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['participation-payment', id],
    queryFn: () => paymentsService.getParticipationPayment(id as string),
    enabled: Boolean(id),
    refetchInterval: (query) =>
      query.state.data?.paymentStatus === 'PENDING' ? 15_000 : false,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detalhes da participação"
        description="Acompanhe o pagamento e as combinações vinculadas a este jogo."
        actions={
          <Button asChild variant="outline">
            <Link to="/payments">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardContent className="space-y-4 p-6">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-11 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-6">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">
                Não foi possível carregar a participação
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

      {!isLoading && !isError && data ? (
        <>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-primary" />
                    Concurso {data.targetContestNumber}
                  </CardTitle>
                  <CardDescription>
                    Criada em {formatDate(data.createdAt)} &middot;{' '}
                    {formatCurrencyFromCents(data.amountCents)}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <PaymentStatusBadge status={data.paymentStatus} />
                  <AiStatusBadge status={data.aiGenerationStatus} />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Valor
                  </p>
                  <p className="mt-1 font-semibold">
                    {formatCurrencyFromCents(data.amountCents)}
                  </p>
                </div>
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Criação
                  </p>
                  <p className="mt-1 font-semibold">
                    {formatDate(data.createdAt)}
                  </p>
                </div>
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Pago em
                  </p>
                  <p className="mt-1 font-semibold">
                    {data.paidAt ? formatDateTime(data.paidAt) : '—'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {data.paymentStatus === 'PENDING' ? (
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-primary" />
                    Pagamento via PIX
                  </CardTitle>
                  <CardDescription>
                    Pague o valor exato usando o QR Code ou o código copia e
                    cola. O administrador confirma o pagamento manualmente.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {data.pix ? (
                    <>
                      <div className="flex flex-col items-center gap-4 rounded-lg border bg-secondary/20 p-4 sm:flex-row sm:items-start">
                        <div className="flex h-44 w-44 shrink-0 items-center justify-center rounded-lg bg-white p-3">
                          {data.pix.qrCodeImage ? (
                            <img
                              src={data.pix.qrCodeImage}
                              alt="QR Code PIX"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <QrCode className="h-16 w-16 text-slate-400" />
                          )}
                        </div>
                        <div className="w-full space-y-2 text-sm">
                          <p className="text-muted-foreground">Recebedor</p>
                          <p className="font-medium">
                            {data.pix.receiverName}
                          </p>
                          <p className="text-muted-foreground">Cidade</p>
                          <p className="font-medium">{data.pix.receiverCity}</p>
                          <p className="text-muted-foreground">Chave PIX</p>
                          <p className="break-all font-medium">
                            {data.pix.pixKey}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-medium">Código copia e cola</p>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                          <code className="max-h-24 flex-1 overflow-y-auto break-all rounded-md border bg-secondary/40 p-3 text-xs">
                            {data.pix.pixCopyPaste}
                          </code>
                          <CopyButton
                            value={data.pix.pixCopyPaste}
                            label="Copiar código"
                          />
                        </div>
                      </div>

                      <Alert>
                        <Clock className="h-4 w-4" />
                        <AlertTitle>Aguardando pagamento</AlertTitle>
                        <AlertDescription>
                          Após pagar, o status permanece pendente até que um
                          administrador confirme. Esta página atualiza
                          automaticamente.
                        </AlertDescription>
                      </Alert>
                    </>
                  ) : (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>PIX indisponível</AlertTitle>
                      <AlertDescription>
                        O administrador ainda não configurou os dados de PIX.
                        Tente novamente mais tarde.
                      </AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Sua combinação</CardTitle>
                  <CardDescription>
                    Jogo manual registrado nesta participação.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <NumberBalls numbers={data.manualNumbers} />
                  <div className="rounded-lg border bg-secondary/30 p-3 text-sm text-muted-foreground">
                    O segundo jogo é gerado automaticamente pela inteligência
                    estatística após a confirmação do pagamento.
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}

          {data.paymentStatus === 'PAID' ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Pagamento confirmado
                </CardTitle>
                <CardDescription>
                  Confirmado em{' '}
                  {data.paidAt
                    ? formatDateTime(data.paidAt)
                    : 'data não informada'}
                  .
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <OriginBadge origin="USER" />
                  </div>
                  <NumberBalls numbers={data.manualNumbers} />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <OriginBadge origin="AI" />
                    <Sparkles className="h-4 w-4 text-primary" />
                    {data.aiGame?.algorithmVersion ? (
                      <span className="text-xs text-muted-foreground">
                        {data.aiGame.algorithmVersion}
                      </span>
                    ) : null}
                  </div>
                  {data.aiGame ? (
                    <NumberBalls numbers={data.aiGame.numbers} />
                  ) : data.aiGenerationStatus === 'FAILED' ? (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        A geração automática falhou. O pagamento continua
                        confirmado e um administrador poderá reprocessar o jogo.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Gerando o jogo da inteligência estatística...
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {data.paymentStatus === 'CANCELLED' ? (
            <Card className="border-destructive/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <XCircle className="h-4 w-4" />
                  Participação cancelada
                </CardTitle>
                <CardDescription>
                  Cancelada em{' '}
                  {data.cancelledAt
                    ? formatDateTime(data.cancelledAt)
                    : 'data não informada'}
                  .
                </CardDescription>
              </CardHeader>
              <CardContent>
                <NumberBalls numbers={data.manualNumbers} />
              </CardContent>
            </Card>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
              Atualizar status
            </Button>
            <Button asChild variant="ghost">
              <Link to="/games">
                <CalendarDays className="h-4 w-4" />
                Ver meus jogos
              </Link>
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
