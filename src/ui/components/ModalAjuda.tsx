import React, { useEffect } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  HelpCircle,
  PencilLine,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

interface ModalAjudaProps {
  aberto: boolean;
  onFechar: () => void;
}

export const ModalAjuda: React.FC<ModalAjudaProps> = ({ aberto, onFechar }) => {
  useEffect(() => {
    if (!aberto) return;

    const fecharComEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFechar();
    };

    document.addEventListener('keydown', fecharComEsc);
    return () => document.removeEventListener('keydown', fecharComEsc);
  }, [aberto, onFechar]);

  if (!aberto) return null;

  const passos = [
    {
      numero: 1,
      titulo: 'Escolha como começar (Início)',
      texto:
        'Clique em Avaliar APR da CF para importar um PDF recebido e revisar pendências, ou em Criar Nova APR do Zero para montar uma análise nova.',
      Icone: Search,
    },
    {
      numero: 2,
      titulo: 'Marque os cenários de risco (Assistente)',
      texto:
        'No topo do Editor, selecione os tipos de serviço (por exemplo, Trabalho em Altura, Telhado, Elétrica ou Energia Solar) e clique em Montar APR Base — ou escolha um modelo pronto na lista.',
      Icone: ClipboardList,
    },
    {
      numero: 3,
      titulo: 'Revise e enxugue as etapas (Editor)',
      texto:
        'Preencha o Responsável no topo de cada etapa e ajuste Etapa, Riscos e Medidas de Controle. Use Aplicar Melhorias para incluir normas DC-82 e Enxugar Textos para manter o texto dentro do espaço da folha.',
      Icone: PencilLine,
    },
    {
      numero: 4,
      titulo: 'Confira e baixe o PDF (Pré-visualização)',
      texto:
        'Verifique a montagem da folha em Pré-visualização e clique em Abrir PDF Nativo para baixar o formulário oficial DC-85-T editável.',
      Icone: Download,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center backdrop-blur-sm p-4"
      style={{ backgroundColor: 'color-mix(in srgb, var(--text-primary) 70%, transparent)' }}
      onClick={onFechar}
      role="presentation"
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden antialiased"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--text-primary)',
        }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-ajuda"
      >
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <HelpCircle className="w-5 h-5" />
            </span>
            <h2 id="titulo-ajuda" className="text-[20px] font-bold leading-tight sm:text-[22px]">
              Como usar o Risco Zero
            </h2>
          </div>
          <button
            type="button"
            onClick={onFechar}
            className="w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
            aria-label="Fechar ajuda"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-3">
          {passos.map(({ numero, titulo, texto, Icone }) => (
            <article
              key={numero}
              className="rounded-xl border p-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="flex items-start gap-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--bg-app)',
                  }}
                >
                  {numero}
                </span>
                <div className="min-w-0 space-y-1.5">
                  <h3 className="flex items-center gap-2 text-[15px] font-semibold sm:text-[16px]">
                    <Icone className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    <span>{titulo}</span>
                  </h3>
                  <p
                    className="text-[14px] leading-relaxed sm:text-[15px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {texto}
                  </p>
                </div>
              </div>
            </article>
          ))}

          <aside
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
            }}
          >
            <h3 className="flex items-center gap-2 text-[15px] font-semibold">
              <Sparkles className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
              Dicas Rápidas
            </h3>
            <p
              className="mt-2 text-[14px] leading-relaxed sm:text-[15px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              As APRs ficam salvas automaticamente em <strong>Histórico</strong>. O tema de cores (Tradicional, Escuro ou Alto Contraste) pode ser alterado a qualquer momento no menu ≡.
            </p>
          </aside>
        </div>

        <div
          className="border-t px-4 py-3 sm:px-5 flex justify-end"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
        >
          <button
            type="button"
            onClick={onFechar}
            className="rz-btn rz-btn-primary h-11 px-5 rounded-xl text-sm font-semibold ml-auto"
          >
            <CheckCircle2 className="w-5 h-5" />
            Entendi, fechar
          </button>
        </div>
      </div>
    </div>
  );
};
