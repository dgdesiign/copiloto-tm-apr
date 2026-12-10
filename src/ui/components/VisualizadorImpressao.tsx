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
  const nomePadrao =
    'APR_' +
    formData.formulario +
    '_' +
    (formData.predio || 'Salao_do_Reino').trim().replace(/\s+/g, '_') +
    '.pdf';

  const [nomeArquivo, setNomeArquivo] = useState(nomePadrao);
  const [mensagemStatus, setMensagemStatus] = useState<string | null>(null);

  const blobUrl = useMemo(() => {
    const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  }, [new Uint8Array(pdfBytes)]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const garantirExtensaoPdf = (nome: string) => {
    const limpo = nome.trim() || nomePadrao;
    return limpo.toLowerCase().endsWith('.pdf') ? limpo : limpo + '.pdf';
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
    const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });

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
        setMensagemStatus('Arquivo salvo na pasta escolhida: ' + finalName);
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = finalName;
    link.click();
    setMensagemStatus('Download iniciado: ' + finalName);
  };

  const handleCompartilhar = async () => {
    const finalName = garantirExtensaoPdf(nomeArquivo);
    const arquivo = new File([new Uint8Array(pdfBytes)], finalName, {
      type: 'application/pdf',
    });

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [arquivo] })
    ) {
      try {
        await navigator.share({
          title: 'APR ' + formData.formulario + ' — ' + formData.predio,
          text: 'Análise de Risco revisada: ' + formData.servico,
          files: [arquivo],
        });
        setMensagemStatus('Arquivo compartilhado com sucesso.');
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }

    setMensagemStatus(
      'Compartilhamento direto indisponível neste navegador. Use "Baixar" e anexe no WhatsApp ou Google Drive.'
    );
  };

  const etapasPorPagina = formData.formulario === 'DC-83' ? 5 : 4;
  const paginasSimuladas = Array.from({ length: totalPages }, (_, idx) =>
    formData.etapas.slice(idx * etapasPorPagina, (idx + 1) * etapasPorPagina)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onVoltarRevisao}
          className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar à Revisão Manual</span>
        </button>

        <span
          className="text-xs font-bold px-3 py-1.5 rounded-xl text-white"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          {totalPages} {totalPages === 1 ? 'Página' : 'Páginas'}
        </span>
      </div>

      <div
        className={
          'p-4 rounded-3xl border-2 space-y-1.5 ' +
          (legivelParaImpressao ? 'border-emerald-500' : 'border-amber-500')
        }
        style={{ backgroundColor: 'var(--bg-card)' }}
      >
        <div className="flex items-center gap-2 font-bold text-xs">
          {legivelParaImpressao ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Prévia pronta em memória · Fonte legível para impressão
              </span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                Atenção: há células extensas que podem reduzir a letra na folha
              </span>
            </>
          )}
        </div>
        <p className="texto-leitura opacity-85 leading-relaxed">
          Nenhum arquivo foi baixado ainda. Confira as páginas abaixo e toque em{' '}
          <strong>Imprimir</strong>, <strong>Baixar</strong> ou{' '}
          <strong>Compartilhar</strong> quando estiver satisfeito.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider opacity-75">
            Pré-visualização ({formData.formulario}{' '}
            {usedOfficialTemplate ? '· Modelo Oficial' : ''})
          </span>
          <a
            href={blobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold flex items-center gap-1 underline"
            style={{ color: 'var(--brand-primary)' }}
          >
            <span>Abrir PDF Nativo</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {paginasSimuladas.map((etapasPag, pageIdx) => (
          <div
            key={pageIdx}
            className="bg-white text-slate-900 rounded-2xl p-4 shadow-md border border-slate-300 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-300 pb-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Formulário {formData.formulario} · Prévia de Impressão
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

            <div className="space-y-2 texto-leitura">
              {etapasPag.map((etapa) => (
                <div
                  key={etapa.numero}
                  className="border border-slate-300 rounded-xl p-2.5 space-y-1 bg-slate-50"
                >
                  <div className="flex justify-between gap-2 font-bold text-slate-900">
                    <span>
                      {etapa.numero}ª Etapa — {etapa.etapaServico}
                    </span>
                    <span className="text-[11px] text-slate-600 shrink-0">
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

      <div
        className="rounded-2xl border p-4 space-y-2"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <label className="flex items-center gap-1.5 text-xs font-bold">
          <FileText
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
          <span>Nome do arquivo PDF (edite se desejar antes de baixar)</span>
        </label>
        <input
          type="text"
          value={nomeArquivo}
          onChange={(e) => setNomeArquivo(e.target.value)}
          className="w-full rounded-xl p-2.5 text-xs font-semibold border outline-none"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      {mensagemStatus && (
        <div
          className="p-3 rounded-xl border text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--brand-primary)',
          }}
        >
          {mensagemStatus}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleImprimir}
          className="py-3.5 px-2 rounded-2xl font-bold text-xs border flex flex-col items-center justify-center gap-1.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <Printer
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
          <span>Imprimir</span>
        </button>

        <button
          type="button"
          onClick={handleBaixar}
          className="py-3.5 px-2 rounded-2xl font-bold text-xs text-white flex flex-col items-center justify-center gap-1.5 shadow-md"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          <Download className="w-4 h-4" />
          <span>Baixar</span>
        </button>

        <button
          type="button"
          onClick={handleCompartilhar}
          className="py-3.5 px-2 rounded-2xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white flex flex-col items-center justify-center gap-1.5 shadow-md"
        >
          <Share2 className="w-4 h-4" />
          <span>Compartilhar</span>
        </button>
      </div>
    </div>
  );
};
