import { useEffect, useState } from 'react';
import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  Download,
  Eye,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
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
import { aiGamesService } from '@/services/ai-games.service';
import { getApiErrorMessage } from '@/services/api';
import { formatDateTime } from '@/utils/format';

export function AdminAiGamesPage() {
  const [search, setSearch] = useState('');
  const [contest, setContest] = useState('');
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const debouncedSearch = useDebouncedValue(search, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, contest]);

  const contestNumber = Number.parseInt(contest, 10);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: [
      'admin',
      'ai-games',
      { search: debouncedSearch, contest: contestNumber, page },
    ],
    queryFn: () =>
      aiGamesService.list({
        page,
        pageSize: 15,
        search: debouncedSearch.trim() || undefined,
        contestNumber:
          Number.isInteger(contestNumber) && contestNumber > 0
            ? contestNumber
            : undefined,
        sort: 'createdAt:desc',
      }),
    placeholderData: keepPreviousData,
  });

  async function handleExport() {
    setIsExporting(true);
    try {
      const { blob, filename } = await aiGamesService.exportExcel({
        search: debouncedSearch.trim() || undefined,
        contestNumber:
          Number.isInteger(contestNumber) && contestNumber > 0
            ? contestNumber
            : undefined,
        sort: 'createdAt:desc',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(
        'Planilha com todos os jogos (manual e IA), nomes, CPFs, status e usuários sem participação exportada.',
      );
    } catch (exportError) {
      toast.error(getApiErrorMessage(exportError));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jogos da IA"
        description="Combinações geradas automaticamente após a confirmação do PIX."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExport()}
              disabled={isExporting}
              title="Exportar todos os jogos (manuais e IA), nomes, CPFs, status (pendente, pago, etc.) e usuários sem participação"
            >
              <Download className="h-4 w-4" />
              {isExporting ? 'Exportando...' : 'Exportar Excel'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
              Atualizar
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar participante..."
              className="pl-9"
              aria-label="Buscar participante"
            />
          </div>
          <div className="w-full sm:w-44">
            <Input
              value={contest}
              onChange={(event) =>
                setContest(event.target.value.replace(/\D/g, ''))
              }
              placeholder="Nº do concurso"
              inputMode="numeric"
              aria-label="Filtrar por concurso"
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
              <p className="font-medium">Não foi possível carregar os jogos</p>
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
          icon={Sparkles}
          title="Nenhum jogo da IA"
          description="As combinações aparecem aqui após a confirmação dos pagamentos."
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
                  <TableHead>Dezenas</TableHead>
                  <TableHead>Algoritmo</TableHead>
                  <TableHead>Pagamento</TableHead>
                  <TableHead>IA</TableHead>
                  <TableHead>Gerado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((game) => (
                  <TableRow key={game.id}>
                    <TableCell className="font-medium">
                      {game.participantName}
                    </TableCell>
                    <TableCell>{game.targetContestNumber}</TableCell>
                    <TableCell>
                      <NumberBalls numbers={game.numbers} size="sm" />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {game.algorithmVersion ?? '—'}
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={game.paymentStatus} />
                    </TableCell>
                    <TableCell>
                      <AiStatusBadge status={game.aiGenerationStatus} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(game.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          title="Ver participação"
                        >
                          <Link to={`/payments/${game.participationId}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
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
    </div>
  );
}
