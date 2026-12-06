import { CircleDollarSign, ShieldCheck, Sparkles, Trophy } from 'lucide-react';

const highlights = [
  {
    icon: Sparkles,
    title: 'Jogos com inteligência',
    description:
      'Combinações geradas a partir do histórico real dos concursos.',
  },
  {
    icon: ShieldCheck,
    title: 'Pagamento confirmado',
    description:
      'Cada participação só entra no bolão depois do PIX aprovado.',
  },
  {
    icon: CircleDollarSign,
    title: 'Tudo transparente',
    description: 'Acompanhe jogos, pagamentos e resultados em um só lugar.',
  },
];

export function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden border-r bg-card/30 lg:flex lg:flex-col lg:justify-between lg:p-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,hsl(160_84%_39%_/_0.18),transparent_55%)]" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold">Bolão dos Amigos</p>
            <p className="text-xs text-muted-foreground">Mega-Sena</p>
          </div>
        </div>

        <div className="mt-16 max-w-md">
          <h1 className="text-balance text-4xl font-bold tracking-tight">
            Seu bolão organizado, do PIX ao resultado.
          </h1>
          <p className="mt-4 text-balance text-muted-foreground">
            Participe de forma simples, acompanhe cada jogo e confira os
            resultados oficiais sem planilhas e sem bagunça.
          </p>
        </div>
      </div>

      <div className="relative mt-12 space-y-4">
        {highlights.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="flex gap-3 rounded-xl border bg-background/40 p-4 backdrop-blur"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
