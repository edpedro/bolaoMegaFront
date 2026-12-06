import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Ticket,
  Trophy,
  Trash2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth-context";
import { dashboardService } from "@/services/dashboard.service";
import { gamesService } from "@/services/games.service";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import { formatCurrency, formatDate, formatNumber } from "@/utils/format";
import {
  OriginBadge,
  PaymentStatusBadge,
} from "@/components/shared/status-badge";
import type { GameOrigin } from "@/types/api";

interface StatCard {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
}

const steps = [
  {
    title: "Cadastre-se",
    description: "Informe seu CPF, nome completo e confirme a identidade.",
  },
  {
    title: "Crie seu jogo manual",
    description:
      "Cada participante pode criar apenas um jogo com seis numeros.",
  },
  {
    title: "Jogo da IA gerado automaticamente",
    description:
      "Ao concluir o jogo manual, a IA gera um jogo adicional com seis numeros.",
  },
  {
    title: "Confirme o pagamento e acompanhe o resultado",
    description:
      "Pague via PIX. A participacao vale apos a confirmacao do administrador.",
  },
];

function originLabel(origin: GameOrigin): string {
  return origin === "AI" ? "GERADO POR IA" : "JOGO MANUAL";
}

function hitsLabel(hits: number): string {
  if (hits === 6) return "SENA — 6 ACERTOS";
  if (hits === 5) return "QUINA — 5 ACERTOS";
  if (hits === 4) return "QUADRA — 4 ACERTOS";
  return `${hits} ACERTO${hits !== 1 ? "S" : ""}`;
}

function hitBadge(hits: number | null): React.ReactNode {
  if (!hits) return null;
  if (hits === 6) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-700 border border-emerald-500/40 text-xs font-bold uppercase">
        SENA — 6 ACERTOS
      </span>
    );
  }
  if (hits === 5) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-700 border border-blue-500/40 text-xs font-bold uppercase">
        QUINA — 5 ACERTOS
      </span>
    );
  }
  if (hits === 4) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 border border-amber-500/40 text-xs font-bold uppercase">
        QUADRA — 4 ACERTOS
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary/20 text-secondary border border-secondary/40 text-xs font-bold uppercase">
      {hits} ACERTO{hits !== 1 ? "S" : ""}
    </span>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["dashboard", "me"],
    queryFn: dashboardService.getMe,
    staleTime: 30_000,
  });

  const stats: StatCard[] = data
    ? [
        {
          label: "Participantes",
          value: data.paidParticipantsCount,
          hint: "Pagamento confirmado",
          icon: Users,
        },
        {
          label: "Prêmio por participante",
          value: data.prizePerParticipant,
          hint: `R$ 1 bi / ${formatNumber(data.paidParticipantsCount)} pagos`,
          icon: Star,
        },
        {
          label: "Combinações registradas",
          value: data.totalCombinations,
          hint: "Manuais e geradas pela IA",
          icon: Ticket,
        },
        {
          label: "Meus jogos",
          value: data.myGamesCount,
          hint: "Vinculados a você",
          icon: Ticket,
        },
        {
          label: "Pendentes de PIX",
          value: data.awaitingPayment,
          hint: "Aguardando confirmação",
          icon: Clock,
        },
      ]
    : [];

  async function handleDelete(gameId: string) {
    if (!window.confirm("Tem certeza que deseja excluir este jogo?")) {
      return;
    }
    try {
      await gamesService.remove(gameId);
      toast.success("Jogo excluido com sucesso.");
      void refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Bem-vindo de volta</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {user?.name ?? "Participante"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Aqui está o resumo das suas participacoes no bolao.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          {data?.canCreateManualGame !== false && (
            <Button
              type="button"
              onClick={() => navigate("/games/new")}
              className="self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              Criar jogo
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="self-start sm:self-auto"
          >
            <RefreshCw className={isFetching ? "animate-spin" : undefined} />
            Atualizar
          </Button>
        </div>
      </div>

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">Nao foi possivel carregar o painel</p>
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
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3 p-6">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {!isLoading && !isError ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {stats.map(({ label, value, hint, icon: Icon }) => (
            <Card key={label}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs text-muted-foreground">{hint}</span>
                </div>
                <p className="mt-4 text-lg font-bold">
                  {label === "Prêmio por participante"
                    ? formatCurrency(value)
                    : formatNumber(value)}
                </p>
                <p className="text-sm text-muted-foreground">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Ultimo concurso</CardTitle>
              <CardDescription>
                Numeros sorteados na Mega-Sena da vidara.
              </CardDescription>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Trophy className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-40" />
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-10 w-10 rounded-full" />
                  ))}
                </div>
              </div>
            ) : data?.lastContest ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="h-4 w-4 text-primary" />
                    Concurso {data.lastContest.contestNumber}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4" />
                    {formatDate(data.lastContest.drawDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="px-2 py-1 text-xs">
                      {data.lastContest.checkedGames} jogo
                      {data.lastContest.checkedGames !== 1 ? "s" : ""} conferido
                      {data.lastContest.checkedGames !== 1 ? "s" : ""}
                    </Badge>
                    <Badge variant="secondary" className="px-2 py-1 text-xs">
                      {data.lastContest.gamesWithHits} com acerto
                      {data.lastContest.gamesWithHits !== 1 ? "s" : ""}
                    </Badge>
                    {data.lastContest.quina > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-500/20 px-2 py-1 text-xs font-bold uppercase text-blue-300">
                        Quina: {data.lastContest.quina}
                      </span>
                    ) : null}
                    {data.lastContest.sena > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/20 px-2 py-1 text-xs font-bold uppercase text-emerald-300">
                        Sena: {data.lastContest.sena}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {data.lastContest.numbers.map((number) => (
                    <span
                      key={number}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary ring-1 ring-primary/25"
                    >
                      {String(number).padStart(2, "0")}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center">
                <Trophy className="h-8 w-8 text-muted-foreground" />
                <p className="font-medium text-red-900">
                  AINDA NÃO EXISTE CONCURSO FINALIZADO
                </p>
                <p className="max-w-sm text-sm text-muted-foreground text-center">
                  Aguardando o administrador cadastrar e finalizar o resultado
                  do concurso para realizar a conferencia dos jogos.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Como funciona
            </CardTitle>
            <CardDescription>
              Do cadastro ao resultado, em quatro passos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {steps.map((step, index) => (
              <div key={step.title} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Meus jogos</CardTitle>
            <CardDescription>
              Todos os seus jogos, manuais e gerados pela IA. Jogos pagos nao
              podem ser excluidos.
            </CardDescription>
          </div>
          {!data || data.games.length === 0 ? null : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={isFetching ? "animate-spin" : undefined} />
              Atualizar
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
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

          {!isLoading && data && data.games.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card/30 p-10 text-center">
              <Ticket className="h-8 w-8 text-muted-foreground" />
              <p className="font-medium">Nenhum jogo registrado</p>
              <p className="text-sm text-muted-foreground">
                Crie seu primeiro jogo manual para começar a participar.
              </p>
            </div>
          ) : null}

          {!isLoading && data && data.games.length > 0 ? (
            <div className="grid gap-3">
              {data.games.map((game) => {
                const canDelete =
                  game.origin === "USER" && game.paymentStatus !== "PAID";
                const hits = game.hits ?? 0;
                const hitNumbers = game.hitNumbers ?? [];
                return (
                  <Card key={game.id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2 text-base">
                            <Trophy className="h-4 w-4 text-primary" />
                            {originLabel(game.origin)}
                          </CardTitle>
                          <CardDescription>
                            Registrado em {formatDate(game.createdAt)}
                          </CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <OriginBadge origin={game.origin} />
                          <PaymentStatusBadge status={game.paymentStatus} />
                          {hits > 0 && hitBadge(hits)}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {game.numbers.map((number) => {
                          const isHit = hitNumbers.includes(number);
                          return (
                            <span
                              key={number}
                              className={`flex h-10 w-10 items-center justify-center rounded-full font-semibold text-sm ${
                                isHit
                                  ? "bg-emerald-500 text-emerald-950 ring-2 ring-emerald-300 font-bold shadow-sm shadow-emerald-500/40"
                                  : "bg-primary/10 text-primary ring-1 ring-primary/25"
                              }`}
                            >
                              {String(number).padStart(2, "0")}
                            </span>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-sm text-muted-foreground">
                          Concurso {game.targetContestNumber}
                        </span>
                        <span className="text-sm font-semibold text-primary">
                          {hits > 0 ? hitsLabel(hits) : ""}
                        </span>
                      </div>

                      {canDelete ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(game.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Excluir jogo
                        </Button>
                      ) : (
                        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          {game.paymentStatus === "PAID"
                            ? "Nao pode ser excluido (pago)"
                            : game.origin === "AI"
                              ? "Jogo gerado pela IA"
                              : "Sem exclusao"}
                        </span>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
