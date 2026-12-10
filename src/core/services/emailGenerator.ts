import { APRFormData } from '../rules/schemaZod';
import { PendenciaAuditoria } from '../rules/altoRiscoCatalog';

export function gerarComunicacaoComissao(
  formData: APRFormData,
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR',
  pendenciasEstruturadas: PendenciaAuditoria[],
  nomeRevisor: string,
  pontosPositivos: string[] = []
): { assunto: string; corpo: string } {
  const statusTexto = {
    LIBERADO: 'LIBERADO PARA EXECUÇÃO',
    LIBERADO_RESSALVAS: 'LIBERADO COM RESSALVAS (Confirmar ajustes)',
    NAO_LIBERAR: 'NÃO LIBERAR AINDA (Ajustes obrigatórios pendentes)',
  }[statusLiberacao];

  const dataFormatada = formData.dataAtividade.split('-').reverse().join('/');
  const assunto =
    'Retorno APR (' +
    formData.formulario +
    ') — ' +
    formData.predio +
    ' (' +
    dataFormatada +
    ')';

  const linhas: string[] = [
    'Queridos irmãos da Comissão de Funcionamento,',
    '',
    'Obrigado por enviarem a análise de risco referente ao serviço "' +
      formData.servico +
      '" (' +
      formData.formulario +
      ') no ' +
      formData.predio +
      ', programado para ' +
      dataFormatada +
      '. O documento foi revisado com base no manual Trabalhar Juntos em Segurança (DC-82) e nas fichas de trabalho.',
    '',
    'Status da Revisão: ' + statusTexto,
  ];

  if (pontosPositivos.length > 0) {
    linhas.push('', 'Pontos positivos já atendidos na análise:');
    pontosPositivos.forEach((ok) => {
      linhas.push('✓ ' + ok);
    });
  }

  if (pendenciasEstruturadas.length > 0) {
    linhas.push(
      '',
      'Pontos de melhoria e orientações do manual DC-82 antes de iniciar o serviço:'
    );
    pendenciasEstruturadas.forEach((p) => {
      linhas.push(
        '• [' +
          p.nivel +
          '] ' +
          p.mensagem +
          '\n   → Base no manual (' +
          p.referenciaDC82 +
          '): ' +
          p.explicacaoCF
      );
    });
  }

  if (formData.esbocosDC80 && formData.esbocosDC80.length > 0) {
    linhas.push('', 'Esboços do DC-80 para repassar com a equipe antes do início:');
    formData.esbocosDC80.forEach((esb) => {
      linhas.push('• ' + esb);
    });
  }

  linhas.push(
    '',
    'Esses cuidados protegem a vida de todos os voluntários e mantêm nossa meta de zero acidente. Por favor, confirmem a aplicação dos ajustes e repassem a APR atualizada com a equipe antes de iniciar o trabalho.',
    '',
    'O serviço não deve ser iniciado se as medidas de segurança não puderem ser cumpridas integralmente.',
    '',
    'Com carinho fraterno,',
    nomeRevisor,
    'Treinador de Manutenção (TM)'
  );

  return { assunto, corpo: linhas.join('\n') };
}
