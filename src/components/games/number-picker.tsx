import { Dices, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NumberBalls } from '@/components/shared/number-balls';
import { cn } from '@/lib/utils';

const NUMBERS = Array.from({ length: 60 }, (_, index) => index + 1);

interface NumberPickerProps {
  selected: number[];
  onChange: (numbers: number[]) => void;
  disabled?: boolean;
}

function sortNumbers(numbers: number[]): number[] {
  return [...numbers].sort((a, b) => a - b);
}

export function NumberPicker({
  selected,
  onChange,
  disabled = false,
}: NumberPickerProps) {
  const isComplete = selected.length === 6;

  function toggleNumber(number: number) {
    if (selected.includes(number)) {
      onChange(selected.filter((item) => item !== number));
      return;
    }

    if (selected.length < 6) {
      onChange(sortNumbers([...selected, number]));
    }
  }

  function pickRandom() {
    const pool = [...NUMBERS];
    const picked: number[] = [];

    while (picked.length < 6) {
      const index = Math.floor(Math.random() * pool.length);
      const [number] = pool.splice(index, 1);
      if (number !== undefined) {
        picked.push(number);
      }
    }

    onChange(sortNumbers(picked));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">Escolha 6 números</p>
          <p className="text-sm text-muted-foreground">
            {selected.length} de 6 selecionados
            {isComplete ? ' — combinação completa' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={pickRandom}
            disabled={disabled}
          >
            <Dices className="h-4 w-4" />
            Surpresinha
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange([])}
            disabled={disabled || selected.length === 0}
          >
            <Eraser className="h-4 w-4" />
            Limpar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
        {NUMBERS.map((number) => {
          const isSelected = selected.includes(number);
          const isDisabled =
            disabled || (!isSelected && selected.length >= 6);

          return (
            <button
              key={number}
              type="button"
              aria-pressed={isSelected}
              disabled={isDisabled}
              onClick={() => toggleNumber(number)}
              className={cn(
                'flex h-10 items-center justify-center rounded-lg border text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40',
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                  : 'border-input bg-background/40 text-foreground hover:border-primary/50 hover:bg-primary/5',
              )}
            >
              {String(number).padStart(2, '0')}
            </button>
          );
        })}
      </div>

      {selected.length > 0 ? (
        <div className="rounded-lg border bg-secondary/30 p-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Sua combinação
          </p>
          <NumberBalls numbers={selected} size="sm" />
        </div>
      ) : null}
    </div>
  );
}
