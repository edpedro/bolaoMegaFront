import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Sparkles,
  Trophy,
  Wand2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { NumberPicker } from '@/components/games/number-picker';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import { FullPageLoader } from '@/components/shared/full-page-loader';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { paymentsService } from '@/services/payments.service';
import { statisticsService } from '@/services/statistics.service';
import { dashboardService } from '@/services/dashboard.service';
import { formatCurrencyFromCents } from '@/utils/format';

function sortNumbers(numbers: number[]): number[] {
  return [...numbers].sort((a, b) => a - b);
}

export function NewGamePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<number[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    data: dashboard,
    isLoading: dashboardLoading,
  } = useQuery({
    queryKey: ['dashboard', 'me'],
    queryFn: dashboardService.getMe,
    staleTime: 30_000,
  });

  const canCreateManualGame = dashboard?.canCreateManualGame ?? true;
  const restoreParticipationId =
    dashboard?.pendingManualGameParticipationId ?? null;
  const isRestore = restoreParticipationId !== null;

  if (dashboardLoading) {
    return <FullPageLoader />;
  }

  if (!canCreateManualGame) {
    return (
      <div className="space-y-6">
        <PageHeader title="Novo jogo" description="Criacao de jogo manual" />
        <Card className="border-amber-50/40 bg-amber-50/20">
          <CardContent className="p-6 text-center">
            <Trophy className="h-8 w-8 text-amber-600 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-amber-800">
              Limite de jogo manual atingido
            </h3>
            <p className="mt-1 text-sm text-amber-700">
              Cada participante pode criar apenas um jogo manual. Voce ja
              criou o seu.
            </p>
          </CardContent>
        </Card>
        <div className="flex justify-center">
          <Button asChild>
            <Link to="/games">
              <ArrowLeft className="h-4 w-4" />
              Voltar para meus jogos
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const settingsQuery = useQuery({
    queryKey: ['payment-settings'],
    queryFn: paymentsService.getSettings,
    staleTime: 60_000,
  });

  const statisticsQuery = useQuery({
    queryKey: ['statistics', '20'],
    queryFn: () => statisticsService.get('20'),
    staleTime: 5 * 60_000,
    retry: 0,
  });

  const createMutation = useMutation({
    mutationFn: (numbers: number[]) =>
      restoreParticipationId
        ? participationsService.restoreManualGame(numbers)
        : participationsService.create(numbers),
    onSuccess: (participation) => {
      toast.success(
        isRestore
          ? 'Jogo manual adicionado à participação que já possui o jogo da IA.'
          : 'Participação criada! Agora realize o pagamento via PIX.',
      );
      void queryClient.invalidateQueries({ queryKey: ['participations'] });
      void queryClient.invalidateQueries({ queryKey: ['games'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', 'me'] });
      navigate(`/payments/${participation.id}`);
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error));
    },
  });

  const isComplete = selected.length === 6;
  const isSubmitting = createMutation.isPending;

  function addNumber(number: number) {
    if (selected.includes(number) || selected.length >= 6) {
      return;
    }
    setSelected(sortNumbers([...selected, number]));
  }

  function handleSubmit() {
    setFormError(null);

    if (!isComplete) {
      setFormError('Selecione exatamente 6 números para criar o jogo.');
      return;
    }

    createMutation.mutate(selected);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Novo jogo"
        description={
          isRestore
            ? 'Escolha as dezenas do seu jogo manual. Elas serão adicionadas à participação que já possui o jogo da IA.'
            : 'Monte sua combinação manual e pague via PIX para confirmar a participação.'
        }
        actions={
          <Button asChild variant="outline">
            <Link to="/games">
              <ArrowLeft className="h-4 w-4" />
              Meus jogos
            </Link>
          </Button>
        }
      />

      {isRestore ? (
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertDescription>
            Você foi liberado para completar seu jogo manual. O jogo da IA já
            existente será mantido sem alterações.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Escolha suas dezenas</CardTitle>
            <CardDescription>
              Selecione 6 números distintos entre 1 e 60. A combinação é única
              no bolão.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <NumberPicker
              selected={selected}
              onChange={setSelected}
              disabled={isSubmitting}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumo da participação</CardTitle>
              <CardDescription>
                Confira os números e o valor antes de continuar.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {formError ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              ) : null}

              {settingsQuery.isError ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {getApiErrorMessage(settingsQuery.error)}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Números escolhidos
                </p>
                {selected.length > 0 ? (
                  <NumberBalls numbers={selected} className="mt-2" />
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Nenhum número selecionado.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-secondary/30 p-3">
                <span className="text-sm text-muted-foreground">Valor</span>
                {settingsQuery.isLoading ? (
                  <Skeleton className="h-5 w-20" />
                ) : settingsQuery.data ? (
                  <span className="font-semibold">
                    {formatCurrencyFromCents(settingsQuery.data.amountCents)}
                  </span>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    Indisponível
                  </span>
                )}
              </div>

              <Button
                type="button"
                className="w-full"
                onClick={handleSubmit}
                disabled={
                  isSubmitting ||
                  !isComplete ||
                  settingsQuery.isError
                }
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                {isSubmitting ? 'Criando...' : isRestore ? 'Adicionar jogo manual' : 'Criar participação'}
              </Button>

              <p className="text-xs text-muted-foreground">
                {isRestore
                  ? 'O jogo manual será adicionado à mesma participação do jogo da IA, sem criar uma nova participação.'
                  : 'Após criar, você será direcionado para o pagamento via PIX. A geração AI acontece automaticamente após a confirmação do pagamento.'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Mais sorteados
              </CardTitle>
              <CardDescription>
                Frequência nos últimos 20 concursos. Clique para adicionar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {statisticsQuery.isLoading ? (
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 10 }).map((_, index) => (
                    <Skeleton key={index} className="h-8 w-12 rounded-md" />
                  ))}
                </div>
              ) : statisticsQuery.data ? (
                <div className="flex flex-wrap gap-2">
                  {statisticsQuery.data.mostFrequent.map((item) => {
                    const isSelected = selected.includes(item.number);
                    const isDisabled =
                      !isSelected && selected.length >= 6;

                    return (
                      <button
                        key={item.number}
                        type="button"
                        onClick={() => addNumber(item.number)}
                        disabled={isDisabled || isSelected}
                        title={`${item.frequency} sorteios (${item.percentage}%)`}
                        className="rounded-md border border-input bg-background/40 px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {String(item.number).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Estatísticas indisponíveis no momento.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
