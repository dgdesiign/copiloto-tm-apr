import { APRFormData } from '../rules/schemaZod';

export function gerarComunicacaoComissao(
  data: APRFormData,
  status: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR',
  pendencias: string[],
  nomeTM: string = '[Nome do TM]',
  pontosPositivos: string[] = []
): { assunto: string; corpo: string } {
  const statusMap = {
    LIBERADO: 'LIBERADO PARA EXECUÇÃO',
    LIBERADO_RESSALVAS: 'LIBERADO COM RESSALVAS (Confirmar ajustes)',
    NAO_LIBERAR: 'NÃO LIBERAR AINDA — Ajustes Obrigatórios Necessários',
  };

  const assunto = `Revisão da análise de risco — ${data.servico} — ${data.predio}`;

  const blocoPositivos =
    pontosPositivos.length > 0
      ? `Pontos positivos já atendidos na análise:\n${pontosPositivos
          .map((p) => `✓ ${p}`)
          .join('\n')}\n\n`
      : '';

  const listaAjustes =
    pendencias.length > 0
      ? `Pontos de melhoria e ajustes necessários antes de iniciar o serviço:\n${pendencias
          .map((p) => `• ${p}`)
          .join('\n')}\n`
      : 'A análise foi revisada e contempla todos os controles necessários para a realização segura da atividade.\n';

  const esbocosTexto =
    data.esbocosDC80.length > 0
      ? `Esboços do DC-80 para repassar com a equipe:\n${data.esbocosDC80
          .map((e) => `- ${e}`)
          .join('\n')}\n`
      : '';

  const corpo = `Queridos irmãos da Comissão de Funcionamento,

Obrigado por enviarem a análise de risco referente ao serviço de ${data.servico} (${data.formulario}) no ${data.predio}, programado para ${data.dataAtividade}. O documento foi revisado com base no manual Trabalhar Juntos em Segurança (DC-82) e nas fichas de manutenção.

Status da Revisão: ${statusMap[status]}

${blocoPositivos}${listaAjustes}
${esbocosTexto}Esses cuidados protegem a vida de todos os voluntários e mantêm a nossa meta de zero acidente. Por favor, confirmem a correção desses pontos de melhoria, repassem a APR atualizada com a equipe antes de iniciar o trabalho e respondam a esta mensagem, mesmo que o serviço não possa ser realizado na data prevista.

O serviço não deve ser iniciado se as medidas de segurança não puderem ser cumpridas integralmente.

Com carinho fraterno,
${nomeTM}
Treinador de Manutenção (TM)`;

  return { assunto, corpo };
}
