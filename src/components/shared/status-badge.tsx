import { Badge } from '@/components/ui/badge';
import type {
  AiGenerationStatus,
  GameOrigin,
  ParticipationStatusView,
  PaymentStatus,
  ResultLabel,
} from '@/types/api';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

const paymentLabels: Record<
  ParticipationStatusView,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: 'Pendente', variant: 'warning' },
  PAID: { label: 'Pago', variant: 'success' },
  CANCELLED: { label: 'Cancelado', variant: 'destructive' },
  NONE: { label: 'Sem participação', variant: 'secondary' },
};

const aiLabels: Record<
  AiGenerationStatus,
  { label: string; variant: BadgeVariant }
> = {
  NOT_STARTED: { label: 'IA não iniciada', variant: 'secondary' },
  PENDING: { label: 'IA na fila', variant: 'warning' },
  PROCESSING: { label: 'IA gerando', variant: 'warning' },
  DONE: { label: 'IA gerada', variant: 'success' },
  FAILED: { label: 'IA falhou', variant: 'destructive' },
};

const resultLabels: Record<
  Exclude<ResultLabel, null>,
  { label: string; variant: BadgeVariant }
> = {
  QUADRA: { label: 'Quadra', variant: 'success' },
  QUINA: { label: 'Quina', variant: 'success' },
  SENA: { label: 'Sena', variant: 'success' },
};

export function PaymentStatusBadge({
  status,
}: {
  status: PaymentStatus | ParticipationStatusView;
}) {
  const item = paymentLabels[status];

  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function AiStatusBadge({ status }: { status: AiGenerationStatus }) {
  const item = aiLabels[status];

  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function OriginBadge({ origin }: { origin: GameOrigin }) {
  return (
    <Badge variant={origin === 'AI' ? 'default' : 'secondary'}>
      {origin === 'AI' ? 'IA' : 'Manual'}
    </Badge>
  );
}

export function ResultLabelBadge({ label }: { label: ResultLabel }) {
  if (!label) {
    return null;
  }

  const item = resultLabels[label];
  const highlight =
    label === 'SENA'
      ? 'border-emerald-500/50 bg-emerald-500/25 font-bold uppercase tracking-wide text-emerald-300 ring-1 ring-emerald-400/40'
      : label === 'QUINA'
        ? 'border-blue-500/50 bg-blue-500/25 font-bold uppercase tracking-wide text-blue-300 ring-1 ring-blue-400/40'
        : undefined;

  return (
    <Badge variant={item.variant} className={highlight}>
      {item.label}
    </Badge>
  );
}
