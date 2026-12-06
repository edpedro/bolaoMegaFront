import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState, useEffect } from 'react';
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
import jsQR from 'jsqr';

export function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState<'camera' | 'file'>('camera');
  const [scanning, setScanning] = useState(false);
  const [scannedData, setScannedData] = useState<string | null>(null);
  const scannerRef = useRef<HTMLDivElement | null>(null);
  const cameraStopRef = useRef<(() => void) | null>(null);

  const stopScanner = useCallback(() => {
    if (cameraStopRef.current) {
      void cameraStopRef.current();
      cameraStopRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  const handleCameraScan = async () => {
    setScanning(true);
    try {
      const Html5Qrcode = await import('html5-qrcode');
      const elementId = 'qr-scanner-camera';
      scannerRef.current = document.getElementById(elementId) as HTMLDivElement;

      if (!scannerRef.current) return;

      const Scanner = Html5Qrcode.default as unknown as new (
        elementId: string
      ) => {
        start: (
          config: { facingMode: string },
          options: { fps: number; qrbox: number; aspectRatio: number },
          onDecode: (text: string) => void,
          onError: (error: string) => void
        ) => Promise<void>;
        stop: () => Promise<void>;
        clear: () => Promise<void>;
      };
      const scanner = new Scanner(elementId);
      cameraStopRef.current = async () => {
        try {
          await scanner.stop();
          await scanner.clear();
        } catch {}
        cameraStopRef.current = null;
      };

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: 250,
          aspectRatio: 1.0,
        },
        (decodedText: string) => {
          setScannedData(decodedText);
          void cameraStopRef.current?.();
        },
        () => {}
      );
    } catch (error) {
      setScanning(false);
      setIsScannerOpen(false);
    }
  };

  const handleFileScan = async (file: File) => {
    setScanning(true);
    try {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setScanning(false);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(
          imageData.data,
          imageData.width,
          imageData.height
        );
        if (code) {
          setScannedData(code.data);
        } else {
          setScanning(false);
        }
      };
      img.src = URL.createObjectURL(file);
    } catch (error) {
      setScanning(false);
    }
  };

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
                        <div className="flex h-64 w-64 shrink-0 items-center justify-center rounded-lg bg-white p-6">
                          {data.pix.qrCodeImage ? (
                            <img
                              src={data.pix.qrCodeImage}
                              alt="QR Code PIX"
                              className="h-full w-full max-h-full max-w-full"
                              style={{
                                imageRendering: 'crisp-edges',
                              }}
                            />
                          ) : (
                            <QrCode className="h-24 w-24 text-slate-400" />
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
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setScannerMode('camera');
                              setIsScannerOpen(true);
                            }}
                          >
                            <QrCode className="h-3 w-3" />
                            Ler QR Code
                          </Button>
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

      {isScannerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setIsScannerOpen(false)}>
          <div className="relative z-10 w-full max-w-lg mx-4 bg-card p-6 rounded-lg shadow-2xl border" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Ler QR Code PIX</h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsScannerOpen(false)}>
                <XCircle className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex gap-2 mb-4">
              <Button
                type="button"
                variant={scannerMode === 'camera' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setScannerMode('camera')}
              >
                Câmera
              </Button>
              <Button
                type="button"
                variant={scannerMode === 'file' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setScannerMode('file')}
              >
                Enviar imagem
              </Button>
            </div>

            {scannerMode === 'camera' ? (
              <div className="space-y-3">
                <div id="qr-scanner-camera" className="w-full aspect-square bg-secondary/20 rounded-lg flex items-center justify-center">
                  {scanning ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <p className="text-sm text-muted-foreground">Acessando câmera…</p>
                    </div>
                  ) : (
                    <Button type="button" onClick={handleCameraScan}>
                      <QrCode className="h-4 w-4 mr-2" />
                      Ativar câmera
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Aponte a câmera para o QR Code PIX. O código será lido
                  automaticamente.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block text-sm font-medium mb-2">Selecione uma imagem do QR Code</label>
                <input
                  type="file"
                  accept="image/*"
                  className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileScan(file);
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  Faça upload de uma foto ou screenshot do QR Code PIX.
                </p>
              </div>
            )}

            {scannedData && (
              <div className="mt-4 p-4 rounded-lg border border-primary/20 bg-primary/5">
                <p className="text-sm font-medium mb-1">Código lido:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 overflow-hidden text-xs truncate text-primary font-mono">
                    {scannedData}
                  </code>
                  <Button type="button" variant="outline" size="sm" onClick={() => {
                    navigator.clipboard.writeText(scannedData ?? '');
                    setScannedData(null);
                  }}>
                    Copiar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
