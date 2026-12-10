import React, { useEffect, useState } from 'react';
import {
  CopyPlus,
  FolderOpen,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { db, APRRegistro } from '../../core/database/db';

interface HistoricoProps {
  onAbrirAPR: (registro: APRRegistro) => void;
  onDuplicarAPR: (registro: APRRegistro) => void;
}

export const HistoricoAPR: React.FC<HistoricoProps> = ({
  onAbrirAPR,
  onDuplicarAPR,
}) => {
  const [registros, setRegistros] = useState<APRRegistro[]>([]);
  const [busca, setBusca] = useState('');
  const [somenteModelos, setSomenteModelos] = useState(false);

  const carregar = async () => {
    const lista = await db.aprs.orderBy('dataAtualizacao').reverse().toArray();
    setRegistros(lista);
  };

  useEffect(() => {
    carregar();
  }, []);

  const toggleModeloAprovado = async (reg: APRRegistro) => {
    await db.aprs.update(reg.id, {
      modeloAprovado: !reg.modeloAprovado,
    });
    await carregar();
  };

  const excluirRegistro = async (id: string) => {
    await db.aprs.delete(id);
    await carregar();
  };

  const filtrados = registros.filter((r) => {
    if (somenteModelos && !r.modeloAprovado) return false;
    if (!busca.trim()) return true;
    const q = busca.toLowerCase();
    return (
      r.predio.toLowerCase().includes(q) ||
      r.servico.toLowerCase().includes(q) ||
      r.formulario.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div
        className="rounded-3xl border p-4 space-y-3 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="relative">
          <Search className="w-4 h-4 opacity-50 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Buscar por Salão do Reino, serviço ou formulário..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <button
          type="button"
          onClick={() => setSomenteModelos(!somenteModelos)}
          className={
            'px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 ' +
            (somenteModelos ? 'text-white' : '')
          }
          style={{
            backgroundColor: somenteModelos
              ? 'var(--brand-primary)'
              : 'var(--bg-subtle)',
            borderColor: 'var(--border-color)',
          }}
        >
          <Star className="w-3.5 h-3.5" />
          <span>Filtrar Modelos Aprovados</span>
        </button>
      </div>

      {filtrados.length === 0 ? (
        <div
          className="rounded-3xl border p-8 text-center texto-leitura opacity-75"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          Nenhuma APR encontrada no histórico local.
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((reg) => (
            <div
              key={reg.id}
              className="rounded-3xl border p-4 space-y-3 shadow-sm"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: 'var(--brand-primary)' }}
                    >
                      {reg.formulario}
                    </span>
                    {reg.modeloAprovado && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                        Modelo Aprovado
                      </span>
                    )}
                    <span className="text-xs opacity-70">
                      {reg.dataAtividade.split('-').reverse().join('/')}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm mt-1">{reg.servico}</h4>
                  <p className="texto-leitura opacity-80">{reg.predio}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleModeloAprovado(reg)}
                  className={
                    'p-2 rounded-xl border ' +
                    (reg.modeloAprovado ? 'text-amber-500' : 'opacity-45')
                  }
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                  }}
                  title="Marcar como Modelo Aprovado"
                >
                  <Star className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onAbrirAPR(reg)}
                  className="py-2.5 px-2 rounded-xl font-bold text-xs text-white flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Abrir</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDuplicarAPR(reg)}
                  className="py-2.5 px-2 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  <span>Reaproveitar</span>
                </button>

                <button
                  type="button"
                  onClick={() => excluirRegistro(reg.id)}
                  className="py-2.5 px-2 rounded-xl font-bold text-xs border text-rose-600 flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
