import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, Trophy } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BrandPanel } from '@/components/shared/brand-panel';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/auth-context';
import { cpfCheckSchema, type CpfCheckFormData } from '@/schemas/auth';
import { getApiErrorMessage } from '@/services/api';
import { digitsOnly, formatCpfInput } from '@/utils/format';

export function CpfCheckPage() {
  const { checkCpf, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);

  const cpfFromUrl = searchParams.get('cpf') ?? '';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CpfCheckFormData>({
    resolver: zodResolver(cpfCheckSchema),
    defaultValues: {
      cpf: formatCpfInput(cpfFromUrl),
    },
  });

  async function onSubmit(data: CpfCheckFormData) {
    setFormError(null);

    try {
      const { registered } = await checkCpf(digitsOnly(data.cpf));

      if (registered) {
        await login(digitsOnly(data.cpf));
        navigate('/dashboard', { replace: true });
        return;
      }

      navigate(`/register?cpf=${digitsOnly(data.cpf)}`);
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <BrandPanel />

      <div className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold">Bolão dos Amigos</p>
              <p className="text-xs text-muted-foreground">Mega-Sena</p>
            </div>
          </div>

          <Card className="border-border/60 bg-card/60 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-2xl">Entrar no bolão</CardTitle>
              <CardDescription>
                Informe seu CPF para verificar se ja possui cadastro.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form
                className="space-y-4"
                onSubmit={handleSubmit(onSubmit)}
                noValidate
              >
                {formError ? (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{formError}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="cpf">CPF</Label>
                  <Input
                    id="cpf"
                    inputMode="numeric"
                    autoComplete="username"
                    placeholder="000.000.000-00"
                    aria-invalid={Boolean(errors.cpf)}
                    className={errors.cpf ? 'border-destructive' : undefined}
                    {...register('cpf')}
                    onChange={(event) =>
                      setValue('cpf', formatCpfInput(event.target.value), {
                        shouldValidate: true,
                      })
                    }
                  />
                  {errors.cpf ? (
                    <p className="text-xs text-destructive">
                      {errors.cpf.message}
                    </p>
                  ) : null}
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  {isSubmitting ? 'Verificando...' : 'Verificar CPF'}
                </Button>
              </form>
            </CardContent>

            <CardFooter className="justify-center gap-1 border-t pt-6 text-sm text-muted-foreground">
              <span>Nao tem cadastro?</span>
              <Link
                to={`/register?cpf=${digitsOnly(cpfFromUrl)}`}
                className="font-medium text-primary hover:underline"
              >
                Criar conta
              </Link>
            </CardFooter>
          </Card>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            O acesso e feito apenas pelo CPF. Nao e necessario senha.
          </p>
        </div>
      </div>
    </div>
  );
}
