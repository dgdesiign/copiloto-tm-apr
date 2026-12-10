import { z } from 'zod';

export const controlesHierarquiaSchema = z.object({
  eliminacao: z.string().optional(),
  substituicao: z.string().optional(),
  engenharia: z.string().optional(),
  administrativo: z.string().optional(),
  epi: z.string().optional(),
});

export type ControlesHierarquia = z.infer<typeof controlesHierarquiaSchema>;

export const etapaAPRSchema = z.object({
  numero: z.number().int().min(1),
  etapaServico: z.string().min(3, 'Descreva a etapa do serviço.'),
  perigos: z.string().min(3, 'Informe os perigos da etapa.'),
  controles: controlesHierarquiaSchema,
  responsavel: z.string().min(2, 'Informe o responsável pela etapa.'),
});

export type EtapaAPR = z.infer<typeof etapaAPRSchema>;

export const aprFormSchema = z.object({
  id: z.string().optional(),
  formulario: z.enum(['DC-85', 'DC-83', 'DC-97']),
  fichaIdentificadaId: z.string().optional(),
  tipoTelhado: z
    .enum(['ceramica', 'metalica', 'fibrocimento', 'nao_aplicavel'])
    .optional(),
  acessoCaixaAgua: z
    .enum(['telhado', 'alcapao_forro', 'externo_escada_andaime', 'nao_aplicavel'])
    .optional(),
  nomeProjeto: z.string().optional(),
  predio: z.string().min(2, 'Informe o prédio ou Salão do Reino.'),
  servico: z.string().min(3, 'Descreva o serviço a ser realizado.'),
  dataAtividade: z.string().min(8, 'Informe a data prevista do serviço.'),
  telefonesEmergencia: z.string().min(5, 'Informe os telefones de emergência.'),
  encarregado: z.string().min(2, 'Informe quem preparou a APR.'),
  revisadoPor: z.string().optional(),
  preparadoEm: z.string().optional(),
  revisadoEm: z.string().optional(),
  equipeQtd: z.number().int().min(1).default(2),
  etapas: z.array(etapaAPRSchema).min(1, 'Adicione pelo menos uma etapa.'),
  criteriosParada: z.array(z.string()).default([]),
  esbocosDC80: z.array(z.string()).default([]),
  origemArquivoCF: z.string().optional(),
  observacoesTM: z.string().optional(),
  modeloAprovado: z.boolean().optional(),
  originaisCF: z.record(z.string(), z.string()).optional(),
});

export type APRFormData = z.infer<typeof aprFormSchema>;
