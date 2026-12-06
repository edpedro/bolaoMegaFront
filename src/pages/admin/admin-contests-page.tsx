import { useEffect, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  CalendarPlus,
  Download,
  ListChecks,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { Modal } from '@/components/shared/modal';
import { NumberBalls } from '@/components/shared/number-balls';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/services/api';
import { toast } from 'sonner';
import { megaSenaService } from '@/services/mega-sena.service';
import type { Contest, MegaSenaImportSummary } from '@/types/api';
import {
  dateInputToIso,
  formatDate,
  formatDateTime,
  toDateInputValue,
} from '@/utils/format';

type Dialog = 'create' | 'edit' | 'import' | 'recheck' | 'delete' | null;
type ImportMode = 'url' | 'file';

interface ContestForm {
  contestNumber: string;
  drawDate: string;
  numbers: string;
  status: string;
  reason: string;
}

const CONTEST_STATUS_OPTIONS = [
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'FINALIZADO', label: 'Finalizado' },
  { value: 'CANCELADO', label: 'Cancelado' },
];

function statusBadge(status: string) {
  const variants: Record<string, string> = {
    ABERTO: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
    FINALIZADO: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30',
    CANCELADO: 'bg-destructive/10 text-destructive border-destructive/30',
  };
  return variants[status] || 'bg-secondary/10 text-secondary border-secondary/30';
}

const emptyForm: ContestForm = {
  contestNumber: '',
  drawDate: toDateInputValue(new Date()),
  numbers: '',
  status: 'ABERTO',
  reason: '',
};

function parseNumbers(value: string): number[] {
  return value
    .split(/[^0-9]+/)
    .map((token) => token.trim())
    .filter(Boolean)
    .map(Number);
}

function validateNumbers(value: string): number[] | null {
  const numbers = parseNumbers(value);

  if (numbers.length !== 6) {
    return null;
  }

  if (numbers.some((number) => !Number.isInteger(number) || number < 1 || number > 60)) {
    return null;
  }

  return [...numbers].sort((a, b) => a - b);
}

function downloadFile(filename: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function downloadContestTemplate(format: 'json' | 'csv'): void {
  if (format === 'json') {
    const template = [
      {
        contestNumber: 0,
        drawDate: '2026-01-01',
        numbers: [1, 2, 3, 4, 5, 6],
      },
    ];
    downloadFile(
      'modelo-concursos.json',
      `${JSON.stringify(template, null, 2)}\n`,
      'application/json',
    );
    return;
  }

  downloadFile(
    'modelo-concursos.csv',
    '\uFEFFcontestNumber;drawDate;numbers\n0;01/01/2026;"1, 2, 3, 4, 5, 6"\n',
    'text/csv;charset=utf-8',
  );
}

export function AdminContestsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [form, setForm] = useState<ContestForm>(emptyForm);
  const [editing, setEditing] = useState<Contest | null>(null);
  const [recheckTarget, setRecheckTarget] = useState<Contest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Contest | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('url');
  const [importUrl, setImportUrl] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importSummary, setImportSummary] =
    useState<MegaSenaImportSummary | null>(null);

  useEffect(() => {
    setImportMode('url');
    setImportUrl('');
    setImportFile(null);
    setImportSummary(null);
  }, [dialog]);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['contests', 'admin', page],
    queryFn: () =>
      megaSenaService.listContests({ page, pageSize: 10 }),
    placeholderData: keepPreviousData,
  });

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['contests'] });
    void queryClient.invalidateQueries({ queryKey: ['contest-results'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['statistics'] });
  }

  const createMutation = useMutation({
    mutationFn: megaSenaService.createContest,
    onSuccess: (result) => {
      toast.success(
        `Concurso ${result.contest.contestNumber} criado. ${result.checkedGames} jogo(s) verificado(s).`,
      );
      setDialog(null);
      invalidate();
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Parameters<typeof megaSenaService.updateContest>[1]) =>
      megaSenaService.updateContest(id, payload),
    onSuccess: (result) => {
      toast.success(
        `Concurso ${result.contest.contestNumber} atualizado. ${result.checkedGames} jogo(s) reavaliado(s).`,
      );
      setDialog(null);
      setEditing(null);
      invalidate();
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const recheckMutation = useMutation({
    mutationFn: (id: string) => megaSenaService.recheckContest(id),
    onSuccess: (result) => {
      toast.success(
        `${result.checkedGames} jogo(s) reavaliado(s) no concurso ${result.contest.contestNumber}.`,
      );
      setRecheckTarget(null);
      setDialog(null);
      invalidate();
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => megaSenaService.deleteContest(id),
    onSuccess: (result) => {
      toast.success(
        `Concurso ${result.contestNumber} excluído. ${result.removedResults} conferência(s) removida(s).`,
      );
      setDeleteTarget(null);
      setDialog(null);
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ['dashboard', 'me'] });
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const importMutation = useMutation({
    mutationFn: megaSenaService.importContests,
    onSuccess: (summary) => {
      setImportSummary(summary);
      toast.success(
        `Importação concluída: ${summary.imported} novo(s), ${summary.updated} atualizado(s).`,
      );
      invalidate();
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  function updateForm<K extends keyof ContestForm>(key: K, value: ContestForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setDialog('create');
  }

  function openEdit(contest: Contest) {
    setEditing(contest);
    setForm({
      contestNumber: String(contest.contestNumber),
      drawDate: toDateInputValue(contest.drawDate),
      numbers: contest.numbers.join(', '),
      status: contest.status,
      reason: '',
    });
    setDialog('edit');
  }

  function submitContest() {
    const numbers = validateNumbers(form.numbers);
    if (numbers === null) {
      toast.error('Informe 6 dezenas entre 1 e 60.');
      return;
    }

    if (!form.drawDate) {
      toast.error('Informe a data do sorteio.');
      return;
    }

    if (dialog === 'create') {
      const contestNumber = Number.parseInt(form.contestNumber, 10);
      if (!Number.isInteger(contestNumber) || contestNumber <= 0) {
        toast.error('Informe um número de concurso válido.');
        return;
      }

      createMutation.mutate({
        contestNumber,
        drawDate: dateInputToIso(form.drawDate),
        numbers,
        status: form.status,
      });
      return;
    }

    if (!editing) {
      return;
    }

    if (!form.reason.trim()) {
      toast.error('Informe o motivo da alteração.');
      return;
    }

    updateMutation.mutate({
      id: editing.id,
      drawDate: dateInputToIso(form.drawDate),
      numbers,
      status: form.status,
      reason: form.reason.trim(),
    });
  }

  function submitImport() {
    if (importMode === 'file') {
      if (!importFile) {
        toast.error('Selecione um arquivo para importar.');
        return;
      }
      importMutation.mutate({ file: importFile });
      return;
    }

    if (!importUrl.trim()) {
      toast.error('Informe a URL de origem.');
      return;
    }

    importMutation.mutate({ sourceUrl: importUrl.trim() });
  }

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    recheckMutation.isPending;
  const previewNumbers = parseNumbers(form.numbers);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Concursos"
        description="Cadastre sorteios, importe resultados e reprocesse a conferência."
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setDialog('import')}>
              <Download className="h-4 w-4" />
              Importar
            </Button>
            <Button type="button" onClick={openCreate}>
              <CalendarPlus className="h-4 w-4" />
              Novo concurso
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
              <p className="font-medium">Não foi possível carregar os concursos</p>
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
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && data && data.data.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Nenhum concurso cadastrado"
          description="Importe resultados oficiais ou cadastre o primeiro concurso manualmente."
          action={
            <Button type="button" onClick={openCreate}>
              <CalendarPlus className="h-4 w-4" />
              Cadastrar concurso
            </Button>
          }
        />
      ) : null}

      {!isLoading && !isError && data && data.data.length > 0 ? (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Concurso</TableHead>
                  <TableHead>Data do sorteio</TableHead>
                  <TableHead>Dezenas</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Resultados</TableHead>
                  <TableHead>Atualizado</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((contest) => (
                  <TableRow key={contest.id}>
                    <TableCell className="font-medium">
                      {contest.contestNumber}
                    </TableCell>
                    <TableCell>{formatDate(contest.drawDate)}</TableCell>
                    <TableCell>
                      <NumberBalls numbers={contest.numbers} size="sm" />
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={statusBadge(contest.status)}>
                        {contest.status === 'ABERTO'
                          ? 'Aberto'
                          : contest.status === 'FINALIZADO'
                            ? 'Finalizado'
                            : 'Cancelado'}
                      </Badge>
                    </TableCell>
                    <TableCell>{contest.resultsCount}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(contest.updatedAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Editar concurso"
                          onClick={() => openEdit(contest)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Reprocessar conferência"
                          onClick={() => {
                            setRecheckTarget(contest);
                            setDialog('recheck');
                          }}
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          title="Excluir concurso"
                          onClick={() => {
                            setDeleteTarget(contest);
                            setDialog('delete');
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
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

      <Modal
        open={dialog === 'create' || dialog === 'edit'}
        onClose={() => {
          setDialog(null);
          setEditing(null);
        }}
        title={dialog === 'create' ? 'Novo concurso' : 'Editar concurso'}
        description={
          dialog === 'create'
            ? 'Cadastre um sorteio manualmente.'
            : `Concurso ${editing?.contestNumber ?? ''}`
        }
        size="lg"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDialog(null);
                setEditing(null);
              }}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={submitContest} disabled={isSaving}>
              {isSaving ? 'Salvando...' : 'Salvar concurso'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="contest-number">Número do concurso</Label>
              <Input
                id="contest-number"
                value={form.contestNumber}
                onChange={(event) =>
                  updateForm(
                    'contestNumber',
                    event.target.value.replace(/\D/g, ''),
                  )
                }
                disabled={dialog === 'edit'}
                inputMode="numeric"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contest-date">Data do sorteio</Label>
              <Input
                id="contest-date"
                type="date"
                value={form.drawDate}
                onChange={(event) => updateForm('drawDate', event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contest-status">Status do concurso</Label>
              <select
                id="contest-status"
                value={form.status}
                onChange={(event) => updateForm('status', event.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                {CONTEST_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contest-numbers">Dezenas</Label>
            <Input
              id="contest-numbers"
              value={form.numbers}
              onChange={(event) => updateForm('numbers', event.target.value)}
              placeholder="Ex.: 4, 11, 23, 31, 45, 60"
            />
            <p className="text-xs text-muted-foreground">
              Informe 6 dezenas entre 1 e 60.
            </p>
            {previewNumbers.length > 0 ? (
              <div className="pt-1">
                <NumberBalls numbers={previewNumbers} size="sm" />
              </div>
            ) : null}
          </div>

          {dialog === 'edit' ? (
            <div className="space-y-2">
              <Label htmlFor="contest-reason">Motivo da alteração</Label>
              <Textarea
                id="contest-reason"
                value={form.reason}
                onChange={(event) => updateForm('reason', event.target.value)}
                placeholder="Ex.: correção de dezena divulgada errada"
                className="min-h-[80px]"
                maxLength={500}
              />
            </div>
          ) : null}
        </div>
      </Modal>

      <Modal
        open={dialog === 'recheck'}
        onClose={() => {
          setDialog(null);
          setRecheckTarget(null);
        }}
        title="Reprocessar conferência"
        description={
          recheckTarget
            ? `Concurso ${recheckTarget.contestNumber} · ${formatDate(recheckTarget.drawDate)}`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDialog(null);
                setRecheckTarget(null);
              }}
              disabled={recheckMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (recheckTarget) {
                  recheckMutation.mutate(recheckTarget.id);
                }
              }}
              disabled={recheckMutation.isPending}
            >
              {recheckMutation.isPending ? 'Processando...' : 'Reprocessar'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Todos os jogos vinculados ao concurso serão conferidos novamente com
          as dezenas atuais.
        </p>
      </Modal>

      <Modal
        open={dialog === 'delete'}
        onClose={() => {
          setDialog(null);
          setDeleteTarget(null);
        }}
        title="Excluir concurso"
        description={
          deleteTarget
            ? `Concurso ${deleteTarget.contestNumber} · ${formatDate(deleteTarget.drawDate)}`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDialog(null);
                setDeleteTarget(null);
              }}
              disabled={deleteMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (deleteTarget) {
                  deleteMutation.mutate(deleteTarget.id);
                }
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Excluindo...' : 'Confirmar exclusão'}
            </Button>
          </>
        }
      >
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            Esta ação remove o concurso independentemente do status (
            {deleteTarget?.status === 'ABERTO'
              ? 'Aberto'
              : deleteTarget?.status === 'FINALIZADO'
                ? 'Finalizado'
                : 'Cancelado'}
            ) e todas as conferências vinculadas a ele.
          </p>
          <p>
            {deleteTarget && deleteTarget.resultsCount > 0
              ? `${deleteTarget.resultsCount} conferência(s) serão removidas, sem deixar registros órfãos.`
              : 'Não existem conferências vinculadas a este concurso.'}
          </p>
          <p className="font-medium text-foreground">
            O histórico da exclusão ficará registrado na auditoria.
          </p>
        </div>
      </Modal>

      <Modal
        open={dialog === 'import'}
        onClose={() => setDialog(null)}
        title="Importar concursos"
        description="Importe um arquivo ou busque os resultados oficiais."
        size="md"
        footer={
          importSummary ? (
            <Button type="button" onClick={() => setDialog(null)}>
              Concluir
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialog(null)}
                disabled={importMutation.isPending}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={submitImport}
                disabled={importMutation.isPending}
              >
                {importMutation.isPending ? 'Importando...' : 'Importar'}
              </Button>
            </>
          )
        }
      >
        {importSummary ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Registros', value: importSummary.totalRecords },
                { label: 'Novos', value: importSummary.imported },
                { label: 'Atualizados', value: importSummary.updated },
                { label: 'Duplicados', value: importSummary.duplicates },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border bg-secondary/30 p-3 text-center"
                >
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="mt-1 text-lg font-semibold">{item.value}</p>
                </div>
              ))}
            </div>
            {importSummary.importedContests.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                Concursos: {importSummary.importedContests.join(', ')}
              </p>
            ) : null}
            {importSummary.errors.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-amber-400">
                  Ocorrências ({importSummary.errors.length})
                </p>
                <ul className="max-h-40 space-y-1 overflow-auto rounded-lg border p-3 text-xs text-muted-foreground">
                  {importSummary.errors.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={importMode === 'url' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setImportMode('url')}
              >
                URL oficial
              </Button>
              <Button
                type="button"
                variant={importMode === 'file' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setImportMode('file')}
              >
                Arquivo
              </Button>
            </div>

            {importMode === 'url' ? (
              <div className="space-y-2">
                <Label htmlFor="import-url">URL de origem</Label>
                <Input
                  id="import-url"
                  value={importUrl}
                  onChange={(event) => setImportUrl(event.target.value)}
                  placeholder="https://..."
                />
                <p className="text-xs text-muted-foreground">
                  URL HTTPS de um arquivo JSON/CSV em host permitido pela
                  configuração MEGA_SENA_IMPORT_HOSTS do backend.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="import-file">Arquivo</Label>
                <Input
                  id="import-file"
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  onChange={(event) =>
                    setImportFile(event.target.files?.[0] ?? null)
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Formatos aceitos: JSON ou CSV com os resultados oficiais.
                </p>
                {importFile ? (
                  <p className="text-xs text-foreground">{importFile.name}</p>
                ) : null}
                <div className="rounded-lg border border-dashed p-3">
                  <p className="text-sm font-medium">Precisa de um modelo?</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Baixe o modelo, preencha os concursos (6 dezenas entre 1 e
                    60) e envie o arquivo acima.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => downloadContestTemplate('json')}
                    >
                      <Download className="h-4 w-4" />
                      Modelo JSON
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => downloadContestTemplate('csv')}
                    >
                      <Download className="h-4 w-4" />
                      Modelo CSV
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
