import { z } from 'zod';
import { digitsOnly } from '@/utils/format';

const cpfField = z
  .string()
  .min(1, 'Informe o CPF')
  .refine((value) => digitsOnly(value).length === 11, {
    message: 'CPF deve ter 11 digitos',
  });

export const cpfCheckSchema = z.object({
  cpf: cpfField,
});

export type CpfCheckFormData = z.infer<typeof cpfCheckSchema>;

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'O nome deve ter pelo menos 3 caracteres')
      .max(120, 'O nome deve ter no maximo 120 caracteres'),
    cpf: cpfField,
  })
  .refine((data) => digitsOnly(data.cpf).length === 11, {
    message: 'CPF invalido',
    path: ['cpf'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
