import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CreditCard,
  QrCode,
  RefreshCw,
  Save,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/services/api';
import { settingsService } from '@/services/settings.service';
import {
  centsToInput,
  formatDateTime,
  parseCurrencyToCents,
} from '@/utils/format';

interface PixForm {
  pixKey: string;
  receiverName: string;
  receiverCity: string;
  pixCopyPaste: string;
  amount: string;
  qrCodeImage: string;
}

const emptyPixForm: PixForm = {
  pixKey: '',
  receiverName: '',
  receiverCity: '',
  pixCopyPaste: '',
  amount: '',
  qrCodeImage: '',
};

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [pixForm, setPixForm] = useState<PixForm>(emptyPixForm);
  const [contestNumber, setContestNumber] = useState('');

  const pixQuery = useQuery({
    queryKey: ['admin', 'settings', 'pix'],
    queryFn: settingsService.getPix,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const bolaoQuery = useQuery({
    queryKey: ['admin', 'settings', 'bolao'],
    queryFn: settingsService.getBolao,
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!pixQuery.data) {
      return;
    }

    setPixForm({
      pixKey: pixQuery.data.pixKey,
      receiverName: pixQuery.data.receiverName,
      receiverCity: pixQuery.data.receiverCity,
      pixCopyPaste: pixQuery.data.pixCopyPaste,
      amount: centsToInput(pixQuery.data.amountCents),
      qrCodeImage: pixQuery.data.qrCodeImage ?? '',
    });
  }, [pixQuery.data]);

  useEffect(() => {
    if (!bolaoQuery.data) {
      return;
    }

    setContestNumber(
      bolaoQuery.data.currentContestNumber !== null
        ? String(bolaoQuery.data.currentContestNumber)
        : '',
    );
  }, [bolaoQuery.data]);

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['participations'] });
    void queryClient.invalidateQueries({ queryKey: ['payments'] });
  }

  const pixMutation = useMutation({
    mutationFn: settingsService.updatePix,
    onSuccess: (updated) => {
      toast.success('Configuração de PIX salva.');
      queryClient.setQueryData(['admin', 'settings', 'pix'], updated);
      invalidate();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const bolaoMutation = useMutation({
    mutationFn: settingsService.updateBolao,
    onSuccess: (updated) => {
      toast.success('Concurso vigente atualizado.');
      queryClient.setQueryData(['admin', 'settings', 'bolao'], updated);
      invalidate();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  function updateForm<K extends keyof PixForm>(key: K, value: PixForm[K]) {
    setPixForm((current) => ({ ...current, [key]: value }));
  }

  function handleQrFile(file: File | undefined) {
    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem.');
      return;
    }

    if (file.size > 1.4 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 1,4 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');

      if (dataUrl.length > 2_000_000) {
        toast.error('A imagem codificada excede o limite permitido.');
        return;
      }

      updateForm('qrCodeImage', dataUrl);
      toast.success('Imagem carregada. Salve para aplicar.');
    };
    reader.onerror = () => {
      toast.error('Não foi possível ler a imagem.');
    };
    reader.readAsDataURL(file);
  }

  function handleSavePix() {
    const amountCents = parseCurrencyToCents(pixForm.amount);
    if (amountCents === null) {
      toast.error('Informe um valor válido em reais.');
      return;
    }

    if (
      !pixForm.pixKey.trim() ||
      !pixForm.receiverName.trim() ||
      !pixForm.receiverCity.trim() ||
      !pixForm.pixCopyPaste.trim()
    ) {
      toast.error('Preencha chave, recebedor, cidade e código copia e cola.');
      return;
    }

    pixMutation.mutate({
      pixKey: pixForm.pixKey.trim(),
      receiverName: pixForm.receiverName.trim(),
      receiverCity: pixForm.receiverCity.trim(),
      pixCopyPaste: pixForm.pixCopyPaste.trim(),
      amountCents,
      ...(pixForm.qrCodeImage
        ? { qrCodeImage: pixForm.qrCodeImage }
        : {}),
    });
  }

  function handleSaveBolao() {
    const parsed = Number.parseInt(contestNumber, 10);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      toast.error('Informe um número de concurso válido.');
      return;
    }

    bolaoMutation.mutate(parsed);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description="PIX do bolão, concurso vigente e QR Code de pagamento."
      />

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              Pagamento PIX
            </CardTitle>
            <CardDescription>
              Dados exibidos ao participante no momento do pagamento.
            </CardDescription>
          </div>
          {pixQuery.data ? (
            <Badge variant="success">Configurado</Badge>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-5">
          {pixQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : null}

          {pixQuery.isError ? (
            <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-medium">PIX ainda não configurado</p>
                <p className="mt-1 text-muted-foreground">
                  {getApiErrorMessage(pixQuery.error)} Preencha os dados abaixo
                  para liberar as participações.
                </p>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pix-key">Chave PIX</Label>
              <Input
                id="pix-key"
                value={pixForm.pixKey}
                onChange={(event) => updateForm('pixKey', event.target.value)}
                placeholder="CPF, e-mail, telefone ou chave aleatória"
                maxLength={200}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pix-amount">Valor por combinação (R$)</Label>
              <Input
                id="pix-amount"
                value={pixForm.amount}
                onChange={(event) => updateForm('amount', event.target.value)}
                placeholder="12,00"
                inputMode="decimal"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pix-receiver">Nome do recebedor</Label>
              <Input
                id="pix-receiver"
                value={pixForm.receiverName}
                onChange={(event) =>
                  updateForm('receiverName', event.target.value)
                }
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pix-city">Cidade do recebedor</Label>
              <Input
                id="pix-city"
                value={pixForm.receiverCity}
                onChange={(event) =>
                  updateForm('receiverCity', event.target.value)
                }
                maxLength={60}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pix-copy-paste">Código PIX copia e cola</Label>
            <Textarea
              id="pix-copy-paste"
              value={pixForm.pixCopyPaste}
              onChange={(event) =>
                updateForm('pixCopyPaste', event.target.value)
              }
              placeholder="00020126..."
              className="min-h-[100px] font-mono text-xs"
              maxLength={2000}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <div className="flex flex-col items-center justify-center rounded-lg border bg-secondary/20 p-3">
              {pixForm.qrCodeImage ? (
                <img
                  src={pixForm.qrCodeImage}
                  alt="QR Code PIX"
                  className="h-36 w-36 rounded bg-white object-contain p-1"
                />
              ) : (
                <div className="flex h-36 w-36 flex-col items-center justify-center gap-2 rounded bg-secondary/40 text-muted-foreground">
                  <QrCode className="h-10 w-10" />
                  <span className="px-2 text-center text-xs">
                    QR gerado pelo backend
                  </span>
                </div>
              )}
            </div>
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="pix-qr">Imagem do QR Code</Label>
                <Input
                  id="pix-qr"
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    handleQrFile(file);
                    event.target.value = '';
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  Envie uma imagem (até 1,4 MB) ou deixe vazio para o backend
                  gerar a partir do código copia e cola.
                </p>
              </div>
              {pixForm.qrCodeImage ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => updateForm('qrCodeImage', '')}
                >
                  <Trash2 className="h-4 w-4" />
                  Remover imagem
                </Button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t pt-4">
            <Button
              type="button"
              onClick={handleSavePix}
              disabled={pixMutation.isPending || pixQuery.isLoading}
            >
              <Save className="h-4 w-4" />
              {pixMutation.isPending ? 'Salvando...' : 'Salvar PIX'}
            </Button>
            {pixQuery.data ? (
              <span className="text-xs text-muted-foreground">
                Atualizado em {formatDateTime(pixQuery.data.updatedAt)}
              </span>
            ) : null}
            <Button
              type="button"
              variant="outline"
              className="ml-auto"
              onClick={() => {
                void pixQuery.refetch();
                void bolaoQuery.refetch();
              }}
              disabled={pixQuery.isFetching || bolaoQuery.isFetching}
            >
              <RefreshCw
                className={
                  pixQuery.isFetching || bolaoQuery.isFetching
                    ? 'animate-spin'
                    : undefined
                }
              />
              Recarregar
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            Concurso vigente
          </CardTitle>
          <CardDescription>
            Número do concurso alvo das novas participações.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {bolaoQuery.isLoading ? (
            <Skeleton className="h-9 w-48" />
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="w-full space-y-2 sm:max-w-[220px]">
                <Label htmlFor="current-contest">Número do concurso</Label>
                <Input
                  id="current-contest"
                  value={contestNumber}
                  onChange={(event) =>
                    setContestNumber(event.target.value.replace(/\D/g, ''))
                  }
                  placeholder="Ex.: 2850"
                  inputMode="numeric"
                />
              </div>
              <Button
                type="button"
                onClick={handleSaveBolao}
                disabled={bolaoMutation.isPending || bolaoQuery.isLoading}
              >
                <Save className="h-4 w-4" />
                {bolaoMutation.isPending ? 'Salvando...' : 'Salvar concurso'}
              </Button>
            </div>
          )}

          {bolaoQuery.data?.updatedAt ? (
            <p className="text-xs text-muted-foreground">
              Atualizado em {formatDateTime(bolaoQuery.data.updatedAt)}
            </p>
          ) : null}

          {bolaoQuery.isError ? (
            <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p className="text-muted-foreground">
                {getApiErrorMessage(bolaoQuery.error)}
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Upload className="h-3.5 w-3.5" />
        Alterações em concurso ou PIX ficam registradas nos logs de auditoria.
      </p>
    </div>
  );
}
