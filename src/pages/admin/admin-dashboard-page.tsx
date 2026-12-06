import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  RefreshCw,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/services/api';
import { dashboardService } from '@/services/dashboard.service';
import {
  formatCurrencyFromCents,
  formatDate,
  formatDateTime,
  formatNumber,
} from '@/utils/format';

const DAYS_OPTIONS = [7, 30, 90];

const tooltipStyle = {
  backgroundColor: 'hsl(222 47% 10%)',
  border: '1px solid hsl(217 33% 20%)',
  borderRadius: 8,
  color: '#e2e8f0',
  fontSize: 12,
};

export function AdminDashboardPage() {
  const [days, setDays] = useState(30);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'dashboard', days],
    queryFn: () => dashboardService.getAdmin(days),
  });

  const paymentData = data
    ? [
        {
          name: 'Pendentes',
          value: data.paymentsByStatus.PENDING,
          fill: '#f59e0b',
        },
        { name: 'Pagas', value: data.paymentsByStatus.PAID, fill: '#10b981' },
        {
          name: 'Canceladas',
          value: data.paymentsByStatus.CANCELLED,
          fill: '#ef4444',
        },
      ]
    : [];

  const originData = data
    ? [
        { name: 'Manual', total: data.gamesByOrigin.USER },
        { name: 'IA', total: data.gamesByOrigin.AI },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Painel administrativo"
        description="Visão geral do bolão, arrecadação e atividade dos participantes."
        actions={
          <>
            <div className="flex rounded-lg border bg-card/40 p-1">
              {DAYS_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDays(option)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    days === option
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option}d
                </button>
              ))}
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
          </>
        }
      />

      {isError ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">Não foi possível carregar o painel</p>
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
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3 p-6">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {!isLoading && !isError && data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Participantes"
              value={formatNumber(data.totalParticipants)}
              hint="Ativos"
              icon={Users}
            />
            <StatCard
              label="Participações"
              value={formatNumber(data.totalParticipations)}
              hint="Total"
              icon={Ticket}
            />
            <StatCard
              label="Arrecadado"
              value={formatCurrencyFromCents(data.collectedAmountCents)}
              hint="Pagas"
              icon={Wallet}
              tone="success"
            />
            <StatCard
              label="Pendente"
              value={formatCurrencyFromCents(data.pendingAmountCents)}
              hint="A receber"
              icon={Clock}
              tone="warning"
            />
            <StatCard
              label="Jogos manuais"
              value={formatNumber(data.manualGames)}
              icon={Ticket}
              tone="neutral"
            />
            <StatCard
              label="Jogos da IA"
              value={formatNumber(data.aiGames)}
              icon={Sparkles}
            />
            <StatCard
              label="Participações pagas"
              value={formatNumber(data.paidParticipations)}
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Canceladas"
              value={formatNumber(data.cancelledParticipations)}
              icon={XCircle}
              tone="destructive"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Participações por período</CardTitle>
                <CardDescription>
                  Últimos {days} dias ({formatDateTime(data.generatedAt)}).
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.participationsByPeriod}>
                    <defs>
                      <linearGradient
                        id="participationsFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      dataKey="date"
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value: string) =>
                        value.slice(5).split('-').reverse().join('/')
                      }
                      minTickGap={24}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Participações"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#participationsFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pagamentos por status</CardTitle>
                <CardDescription>Distribuição das participações.</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {paymentData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Jogos por origem</CardTitle>
                <CardDescription>Manual x inteligência estatística.</CardDescription>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={originData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="total" name="Jogos" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Distribuição das dezenas</CardTitle>
                <CardDescription>
                  Quantidade de escolhas por número nos jogos ativos.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.numberDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      dataKey="number"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                      interval={4}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Escolhas" fill="#10b981" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Último concurso</CardTitle>
                <CardDescription>
                  Resultado mais recente cadastrado no bolão.
                </CardDescription>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Trophy className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              {data.lastContest ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Concurso {data.lastContest.contestNumber} &middot;{' '}
                    {formatDate(data.lastContest.drawDate)}
                  </p>
                  <NumberBalls numbers={data.lastContest.numbers} size="lg" />
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <BarChart3 className="h-4 w-4" />
                  Nenhum concurso cadastrado.
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
