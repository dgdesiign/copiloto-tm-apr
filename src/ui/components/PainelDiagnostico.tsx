import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  FileEdit,
  MessageSquare,
  ShieldAlert,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { APRFormData } from '../../core/rules/schemaZod';
import { gerarComunicacaoComissao } from '../../core/services/emailGenerator';
import { CATALOGO_DC80, EsbocoDC80 } from '../../core/rules/dc80Catalog';
import { ModalDC80 } from './ModalDC80';

interface PainelProps {
  formData: APRFormData;
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
  pendencias: string[];
  pontosPositivos?: string[];
  gerandoPDF: boolean;
  onEditarAPR: () => void;
  onExportarPDF: () => void;
}

export const PainelDiagnostico: React.FC<PainelProps> = ({
  formData,
  statusLiberacao,
  pendencias,
  pontosPositivos = [],
  gerandoPDF,
  onEditarAPR,
  onExportarPDF,
}) => {
  const [copiado, setCopiado] = useState(false);
  const [esbocoSelecionado, setEsbocoSelecionado] =
    useState<EsbocoDC80 | null>(null);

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
      tag: 'ENVIAR COM RESSALVAS',
      desc: 'Envie os pontos de melhoria abaixo para a Comissão confirmar antes do início.',
    },
    NAO_LIBERAR: {
      corBg: 'bg-rose-950/40 border-rose-500/40 text-rose-300',
      Icone: ShieldAlert,
      tag: 'NÃO LIBERAR AINDA',
      desc: 'Existem falhas críticas que precisam ser corrigidas antes da liberação.',
    },
  }[statusLiberacao];

  const StatusIcone = statusConfig.Icone;
  const nomeRevisor = formData.revisadoPor?.trim() || '[Nome do TM]';
  const { corpo } = gerarComunicacaoComissao(
    formData,
    statusLiberacao,
    pendencias,
    nomeRevisor,
    pontosPositivos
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

  return (
    <div className="space-y-4">
      {diasAntecedencia < 15 && (
        <div className="p-3.5 rounded-2xl bg-sky-950/50 border border-sky-500/30 text-sky-200 text-xs leading-relaxed flex items-start gap-3">
          <CalendarClock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold text-white">
              Lembrete de planejamento ({diasAntecedencia} dias para a data):
            </strong>{' '}
            Recomenda-se enviar a APR com pelo menos 15 dias de antecedência, mas
            o feedback e o PDF editável seguem liberados normalmente.
          </div>
        </div>
      )}

      <div className={`p-4 rounded-2xl border ${statusConfig.corBg}`}>
        <div className="flex items-center justify-between mb-1.5">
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
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <h4 className="text-white font-bold text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Feedback e Pontos de Melhoria (CF)</span>
          </h4>
          <button
            type="button"
            onClick={onEditarAPR}
            className="text-xs px-3 py-1.5 rounded-xl bg-sky-950 hover:bg-sky-900 border border-sky-700/60 text-sky-300 font-semibold flex items-center gap-1.5 transition-colors"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Corrigir na APR</span>
          </button>
        </div>

        {criticas.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Ajustes Obrigatórios ({criticas.length})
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
              Melhorias Recomendadas · DC-82 ({melhorias.length})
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
              Nenhuma pendência ou ajuste pendente encontrado nesta APR.
            </span>
          </div>
        )}

        {pontosPositivos.length > 0 && (
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pontos Positivos Já Atendidos ({pontosPositivos.length})</span>
            </p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {pontosPositivos.map((ok, idx) => (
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

      {formData.esbocosDC80.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
          <h4 className="text-slate-300 font-semibold text-xs uppercase tracking-wider">
            Esboços do DC-80 Recomendados (Toque para consultar)
          </h4>
          <div className="flex flex-wrap gap-2">
            {formData.esbocosDC80.map((esb, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => abrirEsboco(esb)}
                className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700/80 text-sky-300 text-xs font-medium transition-colors flex items-center gap-2"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{esb}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <h4 className="text-white font-semibold text-sm border-b border-slate-800 pb-2.5">
          Resumo da APR ({formData.etapas.length} etapas)
        </h4>

        {formData.etapas.map((etapa) => (
          <div
            key={etapa.numero}
            className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2"
          >
            <div className="flex justify-between items-start gap-2 text-xs">
              <span className="font-semibold text-sky-400">
                {etapa.numero}. {etapa.etapaServico}
              </span>
              <span className="text-slate-400 shrink-0 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                Resp.: {etapa.responsavel}
              </span>
            </div>

            <div className="text-xs space-y-1.5 text-slate-300 leading-relaxed">
              <p>
                <strong className="text-rose-400 font-medium">Perigos:</strong>{' '}
                {etapa.perigos}
              </p>

              <div className="pt-1 space-y-1 border-t border-slate-900">
                {etapa.controles.eliminacao && (
                  <p>
                    <strong className="text-slate-200 font-medium">
                      Eliminação:
                    </strong>{' '}
                    {etapa.controles.eliminacao}
                  </p>
                )}
                {etapa.controles.substituicao && (
                  <p>
                    <strong className="text-slate-200 font-medium">
                      Substituição:
                    </strong>{' '}
                    {etapa.controles.substituicao}
                  </p>
                )}
                {etapa.controles.engenharia && (
                  <p>
                    <strong className="text-slate-200 font-medium">
                      Engenharia:
                    </strong>{' '}
                    {etapa.controles.engenharia}
                  </p>
                )}
                {etapa.controles.administrativo && (
                  <p>
                    <strong className="text-slate-200 font-medium">
                      Administrativo:
                    </strong>{' '}
                    {etapa.controles.administrativo}
                  </p>
                )}
                {etapa.controles.epi && (
                  <p>
                    <strong className="text-slate-200 font-medium">EPI:</strong>{' '}
                    {etapa.controles.epi}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={handleEnviarWhatsApp}
          className="w-full py-4 px-4 rounded-2xl font-semibold text-sm bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-950/40 active:scale-[0.99] transition-all"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Enviar Feedback pelo WhatsApp</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopiarEmail}
            className="w-full py-3.5 px-3 rounded-xl font-semibold text-xs bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
          >
            {copiado ? (
              <>
                <Check className="w-4 h-4" />
                <span>Texto Copiado</span>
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
            onClick={onExportarPDF}
            disabled={gerandoPDF}
            className="w-full py-3.5 px-3 rounded-xl font-semibold text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center gap-2 active:scale-[0.99] transition-all disabled:opacity-50"
          >
            <FileDown className="w-4 h-4" />
            <span>{gerandoPDF ? 'Gerando PDF...' : 'PDF Oficial Editável'}</span>
          </button>
        </div>
      </div>

      <ModalDC80
        esboco={esbocoSelecionado}
        onFechar={() => setEsbocoSelecionado(null)}
      />
    </div>
  );
};
