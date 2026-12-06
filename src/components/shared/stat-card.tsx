import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type StatTone = 'primary' | 'success' | 'warning' | 'destructive' | 'neutral';

const toneClasses: Record<StatTone, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-emerald-500/15 text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-400',
  destructive: 'bg-destructive/15 text-destructive',
  neutral: 'bg-secondary text-secondary-foreground',
};

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: StatTone;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
}: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              toneClasses[tone],
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
          {hint ? (
            <span className="text-right text-xs text-muted-foreground">
              {hint}
            </span>
          ) : null}
        </div>
        <p className="mt-4 text-2xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
