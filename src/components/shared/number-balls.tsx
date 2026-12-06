import { cn } from '@/lib/utils';

type BallSize = 'sm' | 'md' | 'lg';

const sizeClasses: Record<BallSize, string> = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-11 w-11 text-base',
};

interface NumberBallsProps {
  numbers: number[];
  hitNumbers?: number[];
  size?: BallSize;
  className?: string;
}

export function NumberBalls({
  numbers,
  hitNumbers = [],
  size = 'md',
  className,
}: NumberBallsProps) {
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {numbers.map((number) => {
        const isHit = hitNumbers.includes(number);

        return (
          <span
            key={number}
            className={cn(
              'flex items-center justify-center rounded-full font-semibold ring-1',
              sizeClasses[size],
              isHit
                ? 'bg-emerald-500 text-emerald-950 ring-2 ring-emerald-300 shadow-sm shadow-emerald-500/40'
                : 'bg-primary/10 text-primary ring-primary/20',
            )}
          >
            {String(number).padStart(2, '0')}
          </span>
        );
      })}
    </div>
  );
}
