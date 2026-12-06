import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  Hash,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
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
import { statisticsService } from '@/services/statistics.service';
import {
  formatDateTime,
  formatNumber,
} from '@/utils/format';

const tooltipStyle = {
  backgroundColor: 'hsl(222 47% 10%)',
  border: '1px solid hsl(217 33% 20%)',
  borderRadius: 8,
  color: '#e2e8f0',
  fontSize: 12,
};

const parityColors = ['#10b981', '#38bdf8'];
const rangeColors = ['#a78bfa', '#f59e0b'];

export function AdminStatisticsPage() {
  const [windowKey, setWindowKey] = useState('all');

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'statistics'],
    queryFn: statisticsService.getAdmin,
  });

  const windowOptions = data ? Object.keys(data.windows) : ['all'];
  const activeKey = data?.windows[windowKey] ? windowKey : 'all';
  const stats = data?.windows[activeKey];

  const parityData = stats
    ? [
        { name: 'Pares', value: stats.distributions.evenOdd.evenPercentage },
        { name: 'Ímpares', value: stats.distributions.evenOdd.oddPercentage },
      ]
    : [];

  const rangeData = stats
    ? [
        { name: 'Baixas (1-30)', value: stats.distributions.lowHigh.lowPercentage },
        { name: 'Altas (31-60)', value: stats.distributions.lowHigh.highPercentage },
      ]
    : [];

  const decadeData = stats
    ? Object.entries(stats.distributions.byDecade).map(([label, total]) => ({
        label,
        total,
      }))
    : [];

  const frequencyData = stats
    ? stats.numbers.map((item) => ({
        number: item.number,
        frequency: item.totalFrequency,
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estatísticas"
        description="Frequência histórica das dezenas e padrões dos sorteios."
        actions={
          <>
            <div className="flex rounded-lg border bg-card/40 p-1">
              {windowOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setWindowKey(option)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    activeKey === option
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option === 'all' ? 'Todos' : `${option} conc.`}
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
              <p className="font-medium">Não foi possível carregar as estatísticas</p>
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
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index}>
                <CardContent className="space-y-3 p-6">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <Skeleton className="h-7 w-20" />
                  <Skeleton className="h-4 w-28" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : null}

      {!isLoading && !isError && data && stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Concursos analisados"
              value={formatNumber(stats.contestsAnalyzed)}
              hint={activeKey === 'all' ? 'Base completa' : `Janela de ${activeKey}`}
              icon={Trophy}
            />
            <StatCard
              label="Dezenas sorteadas"
              value={formatNumber(stats.totalNumbersDrawn)}
              hint="Total na janela"
              icon={Hash}
            />
            <StatCard
              label="Último concurso"
              value={
                stats.latestContestNumber !== null
                  ? String(stats.latestContestNumber)
                  : '—'
              }
              hint={`Gerado em ${formatDateTime(data.generatedAt)}`}
              icon={BarChart3}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Frequência das dezenas</CardTitle>
              <CardDescription>
                Quantas vezes cada dezena foi sorteada na janela selecionada.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={frequencyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="number"
                    stroke="#94a3b8"
                    tick={{ fontSize: 10 }}
                    interval={2}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    tick={{ fontSize: 11 }}
                    allowDecimals={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="frequency"
                    name="Sorteios"
                    fill="#10b981"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  Mais frequentes
                </CardTitle>
                <CardDescription>Top 10 dezenas da janela.</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.mostFrequent.slice(0, 10)}
                    layout="vertical"
                    margin={{ left: 8, right: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      type="number"
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="number"
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      width={32}
                      tickFormatter={(value: number) =>
                        String(value).padStart(2, '0')
                      }
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="frequency"
                      name="Sorteios"
                      fill="#38bdf8"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-amber-400" />
                  Menos frequentes
                </CardTitle>
                <CardDescription>Top 10 dezenas da janela.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2">
                  {stats.leastFrequent.slice(0, 10).map((item) => (
                    <div
                      key={item.number}
                      className="flex items-center justify-between rounded-lg border bg-secondary/20 px-3 py-2"
                    >
                      <NumberBalls numbers={[item.number]} size="sm" />
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {formatNumber(item.frequency)}x
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.percentage.toFixed(1).replace('.', ',')}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Pares x ímpares</CardTitle>
                <CardDescription>Distribuição dos sorteios.</CardDescription>
              </CardHeader>
              <CardContent className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={parityData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={40}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {parityData.map((entry, index) => (
                        <Cell key={entry.name} fill={parityColors[index]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Baixas x altas</CardTitle>
                <CardDescription>Dezenas de 1-30 e 31-60.</CardDescription>
              </CardHeader>
              <CardContent className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={rangeData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={40}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {rangeData.map((entry, index) => (
                        <Cell key={entry.name} fill={rangeColors[index]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Por década</CardTitle>
                <CardDescription>Dezenas sorteadas por faixa.</CardDescription>
              </CardHeader>
              <CardContent className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={decadeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      dataKey="label"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="total"
                      name="Sorteios"
                      fill="#a78bfa"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
