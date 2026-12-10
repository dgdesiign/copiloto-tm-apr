import { z } from 'zod';

export const controlesHierarquiaSchema = z
  .object({
    eliminacao: z.string().max(800).optional(),
    substituicao: z.string().max(800).optional(),
    engenharia: z.string().max(800).optional(),
    administrativo: z.string().max(1000).optional(),
    epi: z.string().max(800).optional(),
  })
  .refine(
    (c) =>
      Boolean(
        c.eliminacao?.trim() ||
          c.substituicao?.trim() ||
          c.engenharia?.trim() ||
          c.administrativo?.trim() ||
          c.epi?.trim()
      ),
    { message: 'Informe pelo menos uma medida de controle para cada etapa.' }
  );

export const etapaSchema = z.object({
  numero: z.number().int().positive(),
  etapaServico: z
    .string()
    .min(2, 'Descreva a etapa do serviço.')
    .max(600, 'Mantenha a etapa objetiva (máx. 600 caracteres).'),
  perigos: z
    .string()
    .min(2, 'Informe os perigos da etapa.')
    .max(600, 'Resuma os perigos (máx. 600 caracteres).'),
  controles: controlesHierarquiaSchema,
  responsavel: z.string().min(2, 'Defina o responsável.').default('DEFINIR NOME'),
});

export const aprFormSchema = z.object({
  id: z.string().optional(),
  formulario: z.enum(['DC-85', 'DC-83', 'DC-97']),
  fichaIdentificadaId: z.string().optional(),
  nomeProjeto: z.string().optional(),
  predio: z.string().min(2, 'Informe o prédio ou Salão do Reino.'),
  servico: z.string().min(3, 'Informe a descrição do serviço.'),
  dataAtividade: z.string().min(1, 'Data prevista é obrigatória.'),
  telefonesEmergencia: z
    .string()
    .default('SAMU 192 | Bombeiros 193 | Polícia 190'),
  encarregado: z.string().min(2, 'Nome do responsável pela preparação é obrigatório.'),
  revisadoPor: z.string().optional(),
  equipeQtd: z.number().int().positive(),
  etapas: z.array(etapaSchema).min(1, 'Adicione ao menos uma etapa.').max(12),
  criteriosParada: z.array(z.string()).min(1),
  esbocosDC80: z.array(z.string()),
  origemArquivoCF: z.string().optional(),
  observacoesTM: z.string().optional(),
});

export type ControlesHierarquia = z.infer<typeof controlesHierarquiaSchema>;
export type EtapaAPR = z.infer<typeof etapaSchema>;
export type APRFormData = z.infer<typeof aprFormSchema>;
