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
  Info,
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
  NivelSeveridade,
  PendenciaAuditoria,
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

const BADGE_SEVERIDADE: Record<
  NivelSeveridade,
  { label: string; cor: string; Icone: React.ComponentType<{ className?: string }> }
> = {
  CRITICA: {
    label: 'CRÍTICA',
    cor: 'bg-rose-600 text-white',
    Icone: ShieldAlert,
  },
  ALTA: {
    label: 'ALTA',
    cor: 'bg-orange-600 text-white',
    Icone: AlertTriangle,
  },
  MEDIA: {
    label: 'MÉDIA',
    cor: 'bg-amber-500 text-slate-950',
    Icone: AlertCircle,
  },
  BAIXA: {
    label: 'BAIXA',
    cor: 'bg-sky-600 text-white',
    Icone: Info,
  },
};

export const PainelDiagnostico: React.FC<PainelProps> = ({
  formData,
  auditoria,
  statusLiberacao,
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
    const dataServ = new Date(formData.dataAtividade + 'T12:00:00');
    const diffTempo = dataServ.getTime() - hoje.getTime();
    return Math.ceil(diffTempo / (1000 * 60 * 60 * 24));
  };

  const diasAntecedencia = calcularDiasAntecedencia();

  const statusConfig = {
    LIBERADO: {
      borda: 'border-emerald-500',
      badgeBg: 'bg-emerald-600 text-white',
      Icone: CheckCircle2,
      tag: 'PRONTO PARA ENVIO',
      desc: 'Todos os controles obrigatórios foram contemplados na análise.',
    },
    LIBERADO_RESSALVAS: {
      borda: 'border-amber-500',
      badgeBg: 'bg-amber-500 text-slate-950',
      Icone: AlertCircle,
      tag: 'AJUSTES RECOMENDADOS',
      desc: 'Toque em "Aplicar Alterações" para gerar a nova APR corrigida e revisar camada por camada.',
    },
    NAO_LIBERAR: {
      borda: 'border-rose-500',
      badgeBg: 'bg-rose-600 text-white',
      Icone: ShieldAlert,
      tag: 'NÃO LIBERAR AINDA',
      desc: 'Existem pontos críticos obrigatórios que precisam ser corrigidos antes da liberação.',
    },
  }[statusLiberacao];

  const StatusIcone = statusConfig.Icone;
  const nomeRevisor = formData.revisadoPor?.trim() || '[Nome do TM]';
  const { corpo } = gerarComunicacaoComissao(
    formData,
    statusLiberacao,
    auditoria.pendencias,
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
      'https://api.whatsapp.com/send?text=' + textoCodificado,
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

  const renderItemPendencia = (item: PendenciaAuditoria) => {
    const cfg = BADGE_SEVERIDADE[item.nivel];
    const IconeItem = cfg.Icone;
    return (
      <li
        key={item.id}
        className="p-3 rounded-2xl border space-y-1.5"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className={
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ' +
              cfg.cor
            }
          >
            <IconeItem className="w-3 h-3" />
            <span>{cfg.label}</span>
          </span>
          <span className="text-[11px] font-semibold opacity-75">
            {item.etapaAlvo ? 'Etapa ' + item.etapaAlvo + ' · ' : ''}
            {item.referenciaDC82}
          </span>
        </div>
        <p className="texto-leitura leading-relaxed">{item.mensagem}</p>
      </li>
    );
  };

  const itensChecklistTM = [
    {
      id: 'ficha',
      texto: 'Confirmar vínculo com a ficha: ' + auditoria.fichaPrincipalNome,
    },
    {
      id: 'etapas',
      texto:
        'Conferir se o passo a passo tem começo (preparação), meio (execução) e fim (limpeza)',
    },
    {
      id: 'responsaveis',
      texto: 'Verificar se cada etapa possui um irmão responsável nominal definido',
    },
    {
      id: 'dc80',
      texto:
        'Repassar os ' +
        auditoria.esbocosRecomendados.length +
        ' esboço(s) do DC-80 com o encarregado da equipe',
    },
    {
      id: 'impressao',
      texto:
        'Conferir no Visualizador (' +
        auditoria.comunicacao.paginasEstimadas +
        ' pág.) se toda a APR está legível',
    },
  ];

  return (
    <div className="space-y-4">
      {diasAntecedencia < 15 && (
        <div
          className="p-3.5 rounded-2xl border flex items-start gap-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--brand-primary)',
          }}
        >
          <CalendarClock
            className="w-5 h-5 shrink-0 mt-0.5"
            style={{ color: 'var(--brand-primary)' }}
          />
          <div className="texto-leitura leading-relaxed">
            <strong>
              Lembrete de planejamento ({diasAntecedencia} dias para o serviço):
            </strong>{' '}
            O prazo ideal é 15 dias antes da atividade, mas você pode concluir a
            revisão e gerar o PDF normalmente.
          </div>
        </div>
      )}

      {/* Status + Ficha Identificada */}
      <div
        className={'p-4 rounded-3xl border-2 space-y-3 shadow-sm ' + statusConfig.borda}
        style={{ backgroundColor: 'var(--bg-card)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={
              'inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold ' +
              statusConfig.badgeBg
            }
          >
            <StatusIcone className="w-4 h-4 shrink-0" />
            <span>{statusConfig.tag}</span>
          </span>
          <span
            className="text-xs font-bold px-2.5 py-1 rounded-lg border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
          >
            {formData.formulario}
          </span>
        </div>

        <p className="texto-leitura leading-relaxed">{statusConfig.desc}</p>

        <div
          className="rounded-2xl p-3 border space-y-1.5"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-color)',
          }}
        >
          <span
            className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5"
            style={{ color: 'var(--brand-primary)' }}
          >
            <FolderCheck className="w-3.5 h-3.5" />
            <span>Ficha de Trabalho Principal</span>
          </span>
          <select
            value={auditoria.fichaPrincipalId}
            onChange={(e) => onTrocarFicha(e.target.value)}
            className="w-full rounded-xl px-3 py-2 text-xs font-semibold border outline-none"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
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

      {/* Diagnóstico Técnico por Severidade */}
      <div
        className="rounded-3xl border p-4 space-y-3 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="flex items-center justify-between border-b pb-2.5"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <h3 className="font-bold text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Diagnóstico Técnico da APR ({auditoria.pendencias.length})</span>
          </h3>
        </div>

        {auditoria.pendencias.length > 0 ? (
          <ul className="space-y-2.5">
            {auditoria.pendencias.map((item) => renderItemPendencia(item))}
          </ul>
        ) : (
          <div className="p-3 rounded-2xl bg-emerald-600/15 border border-emerald-500/40 texto-leitura flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Nenhuma pendência pendente. A APR atende aos critérios do manual DC-82.
            </span>
          </div>
        )}

        {auditoria.pontosPositivos.length > 0 && (
          <div
            className="space-y-2 pt-2 border-t"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Pontos Positivos Já Atendidos ({auditoria.pontosPositivos.length})
              </span>
            </p>
            <ul className="space-y-1.5">
              {auditoria.pontosPositivos.map((ok, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 px-3 py-2 rounded-xl border texto-leitura"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{ok}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Clareza e Impressão */}
      <div
        className="rounded-3xl border p-4 space-y-2.5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="flex items-center gap-2 border-b pb-2"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <FileCheck2
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
          <h3 className="font-bold text-sm">Clareza e Legibilidade Impressa</h3>
        </div>

        <div className="space-y-2 texto-leitura">
          <div
            className="p-3 rounded-2xl border flex items-start gap-2.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
          >
            <Printer
              className="w-4 h-4 shrink-0 mt-1"
              style={{ color: 'var(--brand-primary)' }}
            />
            <div>
              <p className="font-bold">
                Estimativa de Impressão ({auditoria.comunicacao.paginasEstimadas}{' '}
                página{auditoria.comunicacao.paginasEstimadas > 1 ? 's' : ''})
              </p>
              <p className="opacity-85 mt-0.5">
                {auditoria.comunicacao.parecerImpressao}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Esboços DC-80 Baixáveis */}
      <div
        className="rounded-3xl border p-4 space-y-2.5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="border-b pb-2"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <h3 className="font-bold text-sm">
            Esboços DC-80 Recomendados (Toque para abrir e baixar)
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {auditoria.esbocosRecomendados.map((esb, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => abrirEsboco(esb)}
              className="px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 text-left transition-colors"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--brand-primary)',
              }}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{esb}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mensagem para a Comissão (CF) */}
      <div
        className="rounded-3xl border p-4 space-y-3 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="flex items-center justify-between border-b pb-2"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <h3 className="font-bold text-sm">
            Mensagem para a Comissão (com citações DC-82)
          </h3>
        </div>

        <pre
          className="whitespace-pre-wrap font-sans texto-leitura border rounded-2xl p-3 max-h-48 overflow-y-auto leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-color)',
          }}
        >
          {corpo}
        </pre>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopiarEmail}
            className="w-full py-3 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-2"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
          >
            {copiado ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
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
            className="w-full py-3 px-3 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Enviar no WhatsApp</span>
          </button>
        </div>
      </div>

      {/* Checklist do TM */}
      <div
        className="rounded-3xl border p-4 space-y-2.5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="flex items-center gap-2 border-b pb-2"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <ClipboardList
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
          <h3 className="font-bold text-sm">Checklist Rápido do TM</h3>
        </div>

        <div className="space-y-2">
          {itensChecklistTM.map((item) => {
            const marcado = Boolean(checklistTM[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setChecklistTM((prev) => ({
                    ...prev,
                    [item.id]: !prev[item.id],
                  }))
                }
                className={
                  'w-full text-left p-3 rounded-2xl border texto-leitura flex items-start gap-2.5 ' +
                  (marcado ? 'opacity-60 line-through' : '')
                }
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-color)',
                }}
              >
                {marcado ? (
                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                ) : (
                  <Square className="w-4 h-4 opacity-50 shrink-0 mt-1" />
                )}
                <span>{item.texto}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Botões de Ação */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onAplicarAlteracoes}
          className="w-full py-4 px-4 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.99] transition-all"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          <Wand2 className="w-4 h-4" />
          <span>Aplicar Alterações e Ir para Revisão Manual</span>
        </button>

        <button
          type="button"
          onClick={onRevisaoManualSemAlterar}
          className="w-full py-3 px-4 rounded-xl font-bold text-xs border flex items-center justify-center gap-2"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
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
