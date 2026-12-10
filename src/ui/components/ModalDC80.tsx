import React from 'react';
import { BookOpen, Download, MessageSquare, X } from 'lucide-react';
import { EsbocoDC80 } from '../../core/rules/dc80Catalog';

interface ModalDC80Props {
  esboco: EsbocoDC80 | null;
  onFechar: () => void;
}

export const ModalDC80: React.FC<ModalDC80Props> = ({ esboco, onFechar }) => {
  if (!esboco) return null;

  const handleBaixarTxt = () => {
    const blob = new Blob([esboco.textoIntegral], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'DC-80_' + esboco.codigo + '.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCompartilharWhatsApp = () => {
    const encoded = encodeURIComponent(esboco.textoIntegral);
    window.open('https://api.whatsapp.com/send?text=' + encoded, '_blank');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onFechar}
    >
      <div
        className="w-full max-w-lg rounded-3xl border shadow-2xl p-5 space-y-4 max-h-[88vh] flex flex-col"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 border-b pb-3"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="p-2 rounded-xl text-white shrink-0"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--brand-primary)' }}
              >
                Esboço DC-80 · {esboco.codigo}
              </span>
              <h3 className="text-base font-bold leading-snug">
                {esboco.titulo}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onFechar}
            className="p-2 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-3 pr-1 texto-leitura">
          <div
            className="p-3.5 rounded-2xl border space-y-1.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
          >
            <p className="font-bold uppercase tracking-wider opacity-75 text-[0.78em]">
              Pontos principais para repassar à equipe:
            </p>
            <ul className="space-y-1.5">
              {esboco.resumoPontos.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-bold text-emerald-600">✓</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="p-3.5 rounded-2xl border space-y-1.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
          >
            <p className="font-bold uppercase tracking-wider opacity-75 text-[0.78em]">
              Texto completo do esboço:
            </p>
            <pre className="whitespace-pre-wrap font-sans leading-relaxed">
              {esboco.textoIntegral}
            </pre>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleBaixarTxt}
            className="py-3 px-3 rounded-xl font-bold text-xs text-white flex items-center justify-center gap-2"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Download className="w-4 h-4" />
            <span>Baixar Esboço</span>
          </button>

          <button
            type="button"
            onClick={handleCompartilharWhatsApp}
            className="py-3 px-3 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Enviar no WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
};
