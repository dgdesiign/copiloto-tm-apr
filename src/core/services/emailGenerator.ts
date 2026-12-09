import { APRFormData } from '../rules/schemaZod';

export function gerarComunicacaoComissao(
  data: APRFormData,
  status: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR',
  pendencias: string[],
  nomeTM: string = '[Nome do TM]'
): { assunto: string; corpo: string } {
  const statusMap = {
    LIBERADO: 'LIBERADO',
    LIBERADO_RESSALVAS: 'LIBERADO COM RESSALVAS',
    NAO_LIBERAR: 'NÃO LIBERAR — Ajustes Necessários',
  };

  const assunto = `Revisão da análise de risco — ${data.servico} — ${data.predio}`;

  const listaAjustes =
    pendencias.length > 0
      ? `Principais ajustes a confirmar antes da execução:\n${pendencias
          .map((p) => `- ${p}`)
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

Status da Análise: ${statusMap[status]}

${listaAjustes}${esbocosTexto}Esses cuidados protegem a vida de todos os voluntários e mantêm a nossa meta de zero acidente. Por favor, confirmem a correção dessas pendências, repassem a APR com a equipe antes de iniciar o trabalho e respondam a esta mensagem, mesmo que o serviço não possa ser realizado na data prevista.

O serviço não deve ser iniciado se as medidas de segurança não puderem ser cumpridas integralmente.

Com carinho fraterno,
${nomeTM}
Treinador de Manutenção (TM)`;

  return { assunto, corpo };
}
