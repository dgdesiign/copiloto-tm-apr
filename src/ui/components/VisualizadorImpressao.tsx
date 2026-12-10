import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Printer,
  Share2,
} from 'lucide-react';
import { APRFormData } from '../../core/rules/schemaZod';

interface VisualizadorProps {
  formData: APRFormData;
  pdfBytes: Uint8Array;
  totalPages: number;
  usedOfficialTemplate: boolean;
  legivelParaImpressao: boolean;
  onVoltarRevisao: () => void;
}

export const VisualizadorImpressao: React.FC<VisualizadorProps> = ({
  formData,
  pdfBytes,
  totalPages,
  usedOfficialTemplate,
  legivelParaImpressao,
  onVoltarRevisao,
}) => {
  const nomePadrao = `APR_${formData.formulario}_${(
    formData.predio || 'Salao_do_Reino'
  )
    .trim()
    .replace(/\s+/g, '_')}.pdf`;

  const [nomeArquivo, setNomeArquivo] = useState(nomePadrao);
  const [mensagemStatus, setMensagemStatus] = useState<string | null>(null);

  const blobUrl = useMemo(() => {
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  }, [pdfBytes]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const garantirExtensaoPdf = (nome: string) => {
    const limpo = nome.trim() || nomePadrao;
    return limpo.toLowerCase().endsWith('.pdf') ? limpo : `${limpo}.pdf`;
  };

  const handleImprimir = () => {
    const janela = window.open(blobUrl, '_blank');
    if (janela) {
      janela.addEventListener('load', () => {
        janela.focus();
        janela.print();
      });
    } else {
      window.print();
    }
  };

  const handleBaixar = async () => {
    const finalName = garantirExtensaoPdf(nomeArquivo);
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });

    const picker = (
      window as unknown as {
        showSaveFilePicker?: (opts: unknown) => Promise<{
          createWritable: () => Promise<{
            write: (data: Blob) => Promise<void>;
            close: () => Promise<void>;
          }>;
        }>;
      }
    ).showSaveFilePicker;

    if (typeof picker === 'function') {
      try {
        const handle = await picker({
          suggestedName: finalName,
          types: [
            {
              description: 'Documento PDF',
              accept: { 'application/pdf': ['.pdf'] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        setMensagemStatus(`Arquivo salvo com sucesso: ${finalName}`);
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = finalName;
    link.click();
    setMensagemStatus(`Download iniciado: ${finalName}`);
  };

  const handleCompartilhar = async () => {
    const finalName = garantirExtensaoPdf(nomeArquivo);
    const arquivo = new File([pdfBytes], finalName, {
      type: 'application/pdf',
    });

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [arquivo] })
    ) {
      try {
        await navigator.share({
          title: `APR ${formData.formulario} — ${formData.predio}`,
          text: `Análise de Risco revisada: ${formData.servico}`,
          files: [arquivo],
        });
        setMensagemStatus('Arquivo compartilhado.');
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }

    setMensagemStatus(
      'Compartilhamento direto indisponível neste navegador. Use "Baixar" e envie pelo WhatsApp ou E-mail.'
    );
  };

  const etapasPorPagina = 4;
  const paginasSimuladas = Array.from({ length: totalPages }, (_, idx) =>
    formData.etapas.slice(idx * etapasPorPagina, (idx + 1) * etapasPorPagina)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onVoltarRevisao}
          className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar à Revisão Manual</span>
        </button>

        <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300">
          {totalPages} {totalPages === 1 ? 'Página' : 'Páginas'}
        </span>
      </div>

      {/* Indicador de Legibilidade e Memória */}
      <div
        className={`p-4 rounded-2xl border space-y-1.5 ${
          legivelParaImpressao
            ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
            : 'bg-amber-950/35 border-amber-500/35 text-amber-200'
        }`}
      >
        <div className="flex items-center gap-2 font-bold text-xs">
          {legivelParaImpressao ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Visualização pronta em memória · Fonte legível para impressão
              </span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Atenção: há células extensas que podem reduzir a letra na
                impressão
              </span>
            </>
          )}
        </div>
        <p className="text-[11px] opacity-90 leading-relaxed">
          Nenhum arquivo foi salvo no seu aparelho ainda. Confira as páginas
          abaixo e escolha <strong>Imprimir</strong>, <strong>Baixar</strong>{' '}
          ou <strong>Compartilhar</strong> somente se estiver de acordo.
        </p>
      </div>

      {/* Pré-visualização Página a Página (Legível no Celular) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Pré-visualização das Páginas ({formData.formulario}{' '}
            {usedOfficialTemplate ? '· Modelo Oficial' : ''})
          </span>
          <a
            href={blobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1"
          >
            <span>Abrir PDF Nativo</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {paginasSimuladas.map((etapasPag, pageIdx) => (
          <div
            key={pageIdx}
            className="bg-white text-slate-900 rounded-2xl p-4 shadow-xl border border-slate-300 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-300 pb-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Formulário {formData.formulario} · Versão Editável
                </p>
                <h4 className="text-xs font-bold text-slate-900">
                  {formData.servico}
                </h4>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                Página {pageIdx + 1} de {totalPages}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-100 p-2.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500">Prédio: </span>
                <strong className="text-slate-900">{formData.predio}</strong>
              </div>
              <div>
                <span className="text-slate-500">Data: </span>
                <strong className="text-slate-900">
                  {formData.dataAtividade.split('-').reverse().join('/')}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Preparado por: </span>
                <strong className="text-slate-900">
                  {formData.encarregado}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Revisado por: </span>
                <strong className="text-slate-900">
                  {formData.revisadoPor || 'Pendente'}
                </strong>
              </div>
            </div>

            <div className="space-y-2">
              {etapasPag.map((etapa) => (
                <div
                  key={etapa.numero}
                  className="border border-slate-300 rounded-xl p-2.5 text-[11px] space-y-1 bg-slate-50/70"
                >
                  <div className="flex justify-between gap-2 font-bold text-slate-900">
                    <span>
                      {etapa.numero}ª Etapa — {etapa.etapaServico}
                    </span>
                    <span className="text-[10px] text-slate-600 shrink-0">
                      Resp.: {etapa.responsavel}
                    </span>
                  </div>
                  <p className="text-rose-800">
                    <strong>Perigos:</strong> {etapa.perigos}
                  </p>
                  <div className="text-slate-800 space-y-0.5">
                    {etapa.controles.eliminacao && (
                      <p>
                        <strong>Eliminação:</strong> {etapa.controles.eliminacao}
                      </p>
                    )}
                    {etapa.controles.substituicao && (
                      <p>
                        <strong>Substituição:</strong>{' '}
                        {etapa.controles.substituicao}
                      </p>
                    )}
                    {etapa.controles.engenharia && (
                      <p>
                        <strong>Engenharia:</strong> {etapa.controles.engenharia}
                      </p>
                    )}
                    {etapa.controles.administrativo && (
                      <p>
                        <strong>Administrativo:</strong>{' '}
                        {etapa.controles.administrativo}
                      </p>
                    )}
                    {etapa.controles.epi && (
                      <p>
                        <strong>EPI:</strong> {etapa.controles.epi}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Nome do Arquivo para Baixar / Compartilhar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <FileText className="w-4 h-4 text-sky-400" />
          <span>Nome do arquivo PDF (edite se quiser antes de baixar)</span>
        </label>
        <input
          type="text"
          value={nomeArquivo}
          onChange={(e) => setNomeArquivo(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:border-sky-500 outline-none"
        />
      </div>

      {mensagemStatus && (
        <div className="p-3 rounded-xl bg-sky-950/60 border border-sky-500/40 text-xs text-sky-200">
          {mensagemStatus}
        </div>
      )}

      {/* Botões Finais: Imprimir, Baixar e Compartilhar */}
      <div className="grid grid-cols-3 gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleImprimir}
          className="py-3.5 px-2 rounded-2xl font-bold text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
        >
          <Printer className="w-4 h-4 text-sky-400" />
          <span>Imprimir</span>
        </button>

        <button
          type="button"
          onClick={handleBaixar}
          className="py-3.5 px-2 rounded-2xl font-bold text-xs bg-sky-600 hover:bg-sky-500 text-white flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-sky-950/40 active:scale-[0.98] transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Baixar</span>
        </button>

        <button
          type="button"
          onClick={handleCompartilhar}
          className="py-3.5 px-2 rounded-2xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/40 active:scale-[0.98] transition-all"
        >
          <Share2 className="w-4 h-4" />
          <span>Compartilhar</span>
        </button>
      </div>
    </div>
  );
};
