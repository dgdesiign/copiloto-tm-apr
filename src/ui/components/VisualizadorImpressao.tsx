import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { LIMITE_TEXTO_PDF } from '../../core/rules/pdfTextLimits';

interface VisualizadorProps {
  formData: APRFormData;
  pdfBytes: Uint8Array;
  totalPages: number;
  usedOfficialTemplate: boolean;
  onVoltarRevisao: () => void;
}

export const VisualizadorImpressao: React.FC<VisualizadorProps> = ({
  formData,
  pdfBytes,
  totalPages,
  usedOfficialTemplate,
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
  const urlsAbertas = useRef(new Set<string>());

  const blobUrl = useMemo(() => {
    const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  }, [pdfBytes]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(blobUrl);
      urlsAbertas.current.forEach((url) => URL.revokeObjectURL(url));
      urlsAbertas.current.clear();
    };
  }, [blobUrl]);

  const garantirExtensaoPdf = (nome: string) => {
    const limpo = nome.trim() || nomePadrao;
    return limpo.toLowerCase().endsWith('.pdf') ? limpo : limpo + '.pdf';
  };

  const handleAbrirPdfNativo = () => {
    const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    urlsAbertas.current.add(url);
    const janela = window.open('about:blank', '_blank');
    if (janela) {
      janela.opener = null;
      janela.location.href = url;
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = nomePadrao;
      link.click();
    }
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
      urlsAbertas.current.delete(url);
    }, 60_000);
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

  const etapasPorPagina = 5;
  const temCelulasExtensas = formData.etapas.some((etapa) => {
    const partesControles = [
      etapa.controles.eliminacao?.trim() &&
        'Eliminação: ' + etapa.controles.eliminacao.trim(),
      etapa.controles.substituicao?.trim() &&
        'Substituição: ' + etapa.controles.substituicao.trim(),
      etapa.controles.engenharia?.trim() &&
        'Engenharia: ' + etapa.controles.engenharia.trim(),
      etapa.controles.administrativo?.trim() &&
        'Administrativo: ' + etapa.controles.administrativo.trim(),
      etapa.controles.epi?.trim() &&
        'EPI: ' + etapa.controles.epi.trim().replace(/^Usar:\s*/i, ''),
      etapa.responsavel?.trim() &&
        'Responsável: ' + etapa.responsavel.trim(),
    ].filter((parte): parte is string => Boolean(parte));
    const tamanhoControles = partesControles
      .join('. ')
      .replace(/\.{2,}/g, '.')
      .replace(/;\./g, '.')
      .replace(/\.\s*;/g, ';')
      .replace(/\s+,/g, ',')
      .trim().length;

    return (
      etapa.etapaServico.length > LIMITE_TEXTO_PDF.etapaServico ||
      etapa.perigos.length > LIMITE_TEXTO_PDF.perigos ||
      tamanhoControles > LIMITE_TEXTO_PDF.controles
    );
  });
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
          (temCelulasExtensas ? 'border-amber-500' : 'border-emerald-500')
        }
        style={{ backgroundColor: 'var(--bg-card)' }}
      >
        <div className="flex items-center gap-2 font-bold text-xs">
          {temCelulasExtensas ? (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                Atenção: há células extensas que podem reduzir a letra na folha
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Prévia pronta em memória · Fonte legível para impressão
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

      <div className="mx-auto max-w-6xl space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider opacity-75">
            Pré-visualização ({formData.formulario}{' '}
            {usedOfficialTemplate ? '· Modelo Oficial' : ''})
          </span>
          <button
            type="button"
            onClick={handleAbrirPdfNativo}
            className="text-xs font-bold flex items-center gap-1 underline"
            style={{ color: 'var(--brand-primary)' }}
          >
            <span>Abrir PDF Nativo</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {paginasSimuladas.map((etapasPag, pageIdx) => (
          <div
            key={pageIdx}
            className="space-y-3 rounded-2xl border p-4 shadow-md md:p-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--border-color)' }}>
              <div>
                <p className="text-[13px] font-medium tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                  Formulário {formData.formulario} · Prévia de Impressão
                </p>
                <h4 className="rz-section-title">
                  {formData.servico}
                </h4>
              </div>
              <span className="rounded-lg px-2.5 py-1 text-[13px] font-medium" style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}>
                Página {pageIdx + 1} de {totalPages}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-xl border p-3 text-[13px] sm:grid-cols-2" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-color)' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)' }}>Prédio: </span>
                <strong>{formData.predio}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)' }}>Data: </span>
                <strong>
                  {formData.dataAtividade.split('-').reverse().join('/')}
                </strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)' }}>Preparado por: </span>
                <strong>
                  {formData.encarregado}
                </strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)' }}>Revisado por: </span>
                <strong>
                  {formData.revisadoPor || 'Pendente'}
                </strong>
              </div>
            </div>

            <div className="space-y-2 texto-leitura">
              {etapasPag.map((etapa) => (
                <div key={etapa.numero} className="overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="flex flex-col justify-between gap-1 border-b px-3 py-2 font-semibold sm:flex-row sm:items-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-color)' }}>
                    <span>Etapa {etapa.numero}</span>
                    <span className="font-medium">Responsável: {etapa.responsavel}</span>
                  </div>
                  <div className="grid grid-cols-1 divide-y lg:grid-cols-[24%_26%_50%] lg:divide-x lg:divide-y-0" style={{ '--tw-divide-opacity': '1', '--tw-divide-color': 'var(--border-color)' } as React.CSSProperties}>
                    <div className="min-w-0 p-3">
                      <h5 className="mb-1 text-[13px] font-semibold">Etapa do Serviço</h5>
                      <p className="text-[13px] leading-relaxed">{etapa.etapaServico}</p>
                    </div>
                    <div className="min-w-0 p-3">
                      <h5 className="mb-1 text-[13px] font-semibold">Riscos Identificados</h5>
                      <p className="text-[13px] leading-relaxed">{etapa.perigos}</p>
                    </div>
                    <div className="min-w-0 p-3">
                      <h5 className="mb-1 text-[13px] font-semibold">Medidas de Controle</h5>
                      <div className="space-y-1 text-[13px] leading-relaxed">
                        {[
                          etapa.controles.eliminacao && ['Eliminação', etapa.controles.eliminacao],
                          etapa.controles.substituicao && ['Substituição', etapa.controles.substituicao],
                          etapa.controles.engenharia && ['Engenharia', etapa.controles.engenharia],
                          etapa.controles.administrativo && ['Administrativo', etapa.controles.administrativo],
                          etapa.controles.epi && ['EPI', etapa.controles.epi.replace(/^Usar:\s*/i, '')],
                        ].filter((item): item is [string, string] => Boolean(item)).map(([label, texto]) => (
                          <p key={label}><strong>{label}:</strong> {texto}</p>
                        ))}
                      </div>
                    </div>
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
