import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Copy,
  FileCheck2,
  FileEdit,
  FolderCheck,
  MessageSquare,
  Printer,
  ShieldAlert,
  AlertCircle,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react';
import { APRFormData } from '../../core/rules/schemaZod';
import {
  CATALOGO_ALTO_RISCO,
  ResultadoAuditoriaAPR,
} from '../../core/rules/altoRiscoCatalog';
import { gerarComunicacaoComissao } from '../../core/services/emailGenerator';
import { CATALOGO_DC80, EsbocoDC80 } from '../../core/rules/dc80Catalog';
import { ModalDC80 } from './ModalDC80';

interface PainelProps {
  formData: APRFormData;
  auditoria: ResultadoAuditoriaAPR;
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
  pendencias: string[];
  onAplicarAlteracoes: () => void;
  onRevisaoManualSemAlterar: () => void;
  onTrocarFicha: (fichaId: string) => void;
}

export const PainelDiagnostico: React.FC<PainelProps> = ({
  formData,
  auditoria,
  statusLiberacao,
  pendencias,
  onAplicarAlteracoes,
  onRevisaoManualSemAlterar,
  onTrocarFicha,
}) => {
  const [copiado, setCopiado] = useState(false);
  const [esbocoSelecionado, setEsbocoSelecionado] =
    useState<EsbocoDC80 | null>(null);
  const [checklistTM, setChecklistTM] = useState<Record<string, boolean>>({});

  const calcularDiasAntecedencia = () => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataServ = new Date(`${formData.dataAtividade}T12:00:00`);
    const diffTempo = dataServ.getTime() - hoje.getTime();
    return Math.ceil(diffTempo / (1000 * 60 * 60 * 24));
  };

  const diasAntecedencia = calcularDiasAntecedencia();

  const statusConfig = {
    LIBERADO: {
      corBg: 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300',
      Icone: CheckCircle2,
      tag: 'PRONTO PARA ENVIO',
      desc: 'Todos os controles obrigatórios foram contemplados na análise.',
    },
    LIBERADO_RESSALVAS: {
      corBg: 'bg-amber-950/40 border-amber-500/40 text-amber-300',
      Icone: AlertCircle,
      tag: 'AJUSTES RECOMENDADOS',
      desc: 'Revise os pontos de melhoria abaixo e aplique as alterações antes da revisão manual.',
    },
    NAO_LIBERAR: {
      corBg: 'bg-rose-950/40 border-rose-500/40 text-rose-300',
      Icone: ShieldAlert,
      tag: 'NÃO LIBERAR AINDA',
      desc: 'Existem pontos críticos obrigatórios que precisam ser corrigidos.',
    },
  }[statusLiberacao];

  const StatusIcone = statusConfig.Icone;
  const nomeRevisor = formData.revisadoPor?.trim() || '[Nome do TM]';
  const { corpo } = gerarComunicacaoComissao(
    formData,
    statusLiberacao,
    pendencias,
    nomeRevisor,
    auditoria.pontosPositivos
  );

  const handleCopiarEmail = () => {
    navigator.clipboard.writeText(corpo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3500);
  };

  const handleEnviarWhatsApp = () => {
    const textoCodificado = encodeURIComponent(corpo);
    window.open(
      `https://api.whatsapp.com/send?text=${textoCodificado}`,
      '_blank'
    );
  };

  const abrirEsboco = (textoEsboco: string) => {
    const codigo = textoEsboco.split('—')[0].trim().toUpperCase();
    const encontrado = CATALOGO_DC80[codigo];
    if (encontrado) {
      setEsbocoSelecionado(encontrado);
    }
  };

  const criticas = pendencias.filter(
    (p) => p.includes('[Crítica]') || p.includes('[CRITICA]')
  );
  const melhorias = pendencias.filter(
    (p) => !p.includes('[Crítica]') && !p.includes('[CRITICA]')
  );

  const fichaAtualObj = CATALOGO_ALTO_RISCO.find(
    (f) => f.id === auditoria.fichaPrincipalId
  );

  const itensChecklistTM = [
    {
      id: 'ficha',
      texto: `Confirmar vínculo com a ficha: ${auditoria.fichaPrincipalNome}`,
    },
    {
      id: 'etapas',
      texto:
        'Verificar se o passo a passo tem começo (preparação), meio (execução) e fim (limpeza)',
    },
    {
      id: 'responsaveis',
      texto: 'Conferir se cada etapa possui um irmão responsável nominal definido',
    },
    {
      id: 'dc80',
      texto: `Repassar os ${auditoria.esbocosRecomendados.length} esboço(s) do DC-80 com o encarregado da equipe`,
    },
    {
      id: 'impressao',
      texto: `Conferir na versão impressa (${auditoria.comunicacao.paginasEstimadas} pág.) se a fonte está legível`,
    },
  ];

  const toggleCheck = (id: string) => {
    setChecklistTM((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {diasAntecedencia < 15 && (
        <div className="p-3.5 rounded-2xl bg-sky-950/50 border border-sky-500/30 text-sky-200 text-xs leading-relaxed flex items-start gap-3">
          <CalendarClock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold text-white">
              Lembrete de planejamento ({diasAntecedencia} dias para o serviço):
            </strong>{' '}
            O prazo ideal de envio é 15 dias antes da atividade, mas você pode
            concluir a análise e gerar o PDF normalmente.
          </div>
        </div>
      )}

      {/* 1. Status + Ficha de Trabalho Identificada */}
      <div className={`p-4 rounded-2xl border space-y-3 ${statusConfig.corBg}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StatusIcone className="w-5 h-5 shrink-0" />
            <span className="font-bold text-sm tracking-wide">
              {statusConfig.tag}
            </span>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-black/30 border border-white/10">
            {formData.formulario}
          </span>
        </div>
        <p className="text-xs opacity-90 leading-relaxed">{statusConfig.desc}</p>

        <div className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
              <FolderCheck className="w-3.5 h-3.5" />
              <span>Ficha de Trabalho Identificada</span>
            </span>
          </div>
          <select
            value={auditoria.fichaPrincipalId}
            onChange={(e) => onTrocarFicha(e.target.value)}
            className="w-full bg-slate-950/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-medium focus:border-sky-400 outline-none"
          >
            {CATALOGO_ALTO_RISCO.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nomeFicha}
              </option>
            ))}
            <option value="GERAL">Manutenção Geral / Baixo Risco (DC-85)</option>
          </select>
        </div>
      </div>

      {/* 2. Avaliação de Clareza, Passo a Passo e Impressão */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
          <FileCheck2 className="w-4 h-4 text-sky-400" />
          <h4 className="text-white font-bold text-sm">
            Clareza, Estrutura e Legibilidade
          </h4>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${
                auditoria.comunicacao.claraParaQualquerPessoa
                  ? 'bg-emerald-400'
                  : 'bg-amber-400'
              }`}
            />
            <div>
              <p className="font-semibold text-white">
                Compreensão para qualquer voluntário
              </p>
              <p className="text-slate-300 mt-0.5 leading-relaxed">
                {auditoria.comunicacao.parecerClareza}
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${
                auditoria.comunicacao.possuiComecoMeioFim
                  ? 'bg-emerald-400'
                  : 'bg-amber-400'
              }`}
            />
            <div>
              <p className="font-semibold text-white">
                Passo a passo (Começo, Meio e Fim)
              </p>
              <p className="text-slate-300 mt-0.5 leading-relaxed">
                {auditoria.comunicacao.parecerEstrutura}
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
            <Printer className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">
                Impressão ({auditoria.comunicacao.paginasEstimadas} página
                {auditoria.comunicacao.paginasEstimadas > 1 ? 's' : ''})
              </p>
              <p className="text-slate-300 mt-0.5 leading-relaxed">
                {auditoria.comunicacao.parecerImpressao}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Pontos Críticos, Pontos a Melhorar e Pontos Positivos */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <h4 className="text-white font-bold text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Diagnóstico Técnico da APR</span>
          </h4>
        </div>

        {criticas.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Pontos Críticos que Não Podem Faltar ({criticas.length})
            </p>
            <ul className="space-y-2 text-xs text-slate-200">
              {criticas.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 bg-rose-950/25 p-3 rounded-xl border border-rose-500/30 leading-relaxed"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {melhorias.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Pontos a Melhorar · DC-82 ({melhorias.length})
            </p>
            <ul className="space-y-2 text-xs text-slate-200">
              {melhorias.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 bg-slate-950 p-3 rounded-xl border border-amber-500/25 leading-relaxed"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {pendencias.length === 0 && (
          <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-xs text-emerald-200 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Nenhuma pendência crítica ou melhoria pendente nesta APR.
            </span>
          </div>
        )}

        {auditoria.pontosPositivos.length > 0 && (
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Pontos Positivos Já Atendidos ({auditoria.pontosPositivos.length})
              </span>
            </p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {auditoria.pontosPositivos.map((ok, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 bg-slate-950/70 px-3 py-2 rounded-xl border border-slate-800/80"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{ok}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* 4. Dossiê da Atividade + Esboços DC-80 */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3.5">
        <div className="border-b border-slate-800 pb-2.5">
          <h4 className="text-white font-bold text-sm">
            Dossiê Necessário para a Atividade
          </h4>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Controles obrigatórios da ficha e esboços DC-80 para instrução da equipe
          </p>
        </div>

        {fichaAtualObj && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              Requisitos Essenciais ({fichaAtualObj.nomeFicha.split('—')[0].trim()})
            </p>
            <div className="space-y-1.5 text-xs text-slate-300">
              {fichaAtualObj.controlesCriticos.map((c, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2"
                >
                  <span className="text-sky-400 font-bold">•</span>
                  <span>{c.textoAutoCorrecao}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Esboços de Segurança DC-80 (Toque para ver Resumo e Íntegra)
          </p>
          <div className="flex flex-wrap gap-2">
            {auditoria.esbocosRecomendados.map((esb, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => abrirEsboco(esb)}
                className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700/80 text-sky-300 text-xs font-medium transition-colors flex items-center gap-2 text-left"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{esb}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Comunicação para a Comissão (E-mail / WhatsApp) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <h4 className="text-white font-bold text-sm">
            Mensagem para a Comissão (CF)
          </h4>
          <span className="text-[11px] text-slate-400">Pronta para envio</span>
        </div>

        <pre className="whitespace-pre-wrap font-sans text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-xl p-3 max-h-44 overflow-y-auto leading-relaxed">
          {corpo}
        </pre>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopiarEmail}
            className="w-full py-3 px-3 rounded-xl font-semibold text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center gap-2 transition-all"
          >
            {copiado ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>E-mail Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copiar E-mail</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleEnviarWhatsApp}
            className="w-full py-3 px-3 rounded-xl font-semibold text-xs bg-emerald-700 hover:bg-emerald-600 text-white flex items-center justify-center gap-2 transition-all"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Enviar no WhatsApp</span>
          </button>
        </div>
      </div>

      {/* 6. Checklist do TM */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
          <ClipboardList className="w-4 h-4 text-sky-400" />
          <h4 className="text-white font-bold text-sm">
            Checklist do TM antes de Liberar
          </h4>
        </div>

        <div className="space-y-2">
          {itensChecklistTM.map((item) => {
            const marcado = Boolean(checklistTM[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCheck(item.id)}
                className={`w-full text-left p-3 rounded-xl border text-xs flex items-start gap-2.5 transition-colors ${
                  marcado
                    ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-400 line-through'
                    : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-700'
                }`}
              >
                {marcado ? (
                  <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                )}
                <span>{item.texto}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. Botão Principal: Aplicar Alterações -> Revisão Manual */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onAplicarAlteracoes}
          className="w-full py-4 px-4 rounded-2xl font-bold text-sm bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center gap-2.5 shadow-lg shadow-sky-950/50 active:scale-[0.99] transition-all"
        >
          <Wand2 className="w-4 h-4" />
          <span>Aplicar Alterações e Ir para Revisão Manual</span>
        </button>

        <button
          type="button"
          onClick={onRevisaoManualSemAlterar}
          className="w-full py-3 px-4 rounded-xl font-semibold text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 flex items-center justify-center gap-2 transition-all"
        >
          <FileEdit className="w-3.5 h-3.5" />
          <span>Abrir Revisão Manual sem aplicar melhorias</span>
        </button>
      </div>

      <ModalDC80
        esboco={esbocoSelecionado}
        onFechar={() => setEsbocoSelecionado(null)}
      />
    </div>
  );
};
