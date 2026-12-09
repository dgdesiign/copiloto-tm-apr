import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Copy,
  Trash2,
  FolderOpen,
  Search,
  Download,
  Upload,
  Calendar,
  MapPin,
  FileCheck2,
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
  const [busca, setBusca] = useState('');
  const [filtroForm, setFiltroForm] = useState<'TODOS' | 'DC-85' | 'DC-83'>(
    'TODOS'
  );

  const registros = useLiveQuery(
    () => db.aprs.orderBy('dataAtualizacao').reverse().toArray(),
    []
  );

  const filtrados = (registros ?? []).filter((item) => {
    const bateForm = filtroForm === 'TODOS' || item.formulario === filtroForm;
    const q = busca.toLowerCase().trim();
    if (!q) return bateForm;
    return (
      bateForm &&
      (item.servico.toLowerCase().includes(q) ||
        item.predio.toLowerCase().includes(q) ||
        item.encarregado.toLowerCase().includes(q))
    );
  });

  const handleExcluir = async (id: string, titulo: string) => {
    if (!window.confirm(`Excluir permanentemente a APR "${titulo}"?`)) return;
    await db.aprs.delete(id);
  };

  const handleExportarBackup = async () => {
    const todos = await db.aprs.toArray();
    const blob = new Blob([JSON.stringify(todos, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Copiloto_TM_Backup_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportarBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as APRRegistro[];
      if (!Array.isArray(parsed)) throw new Error('Formato inválido');
      await db.aprs.bulkPut(parsed);
      alert(`${parsed.length} APR(s) importada(s) com sucesso.`);
    } catch {
      alert('Arquivo inválido. Selecione um backup JSON do Copiloto TM.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por prédio, serviço ou responsável..."
            className="w-full pl-10 pr-3 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:border-sky-500 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex gap-1.5">
            {(['TODOS', 'DC-85', 'DC-83'] as const).map((tipo) => (
              <button
                key={tipo}
                type="button"
                onClick={() => setFiltroForm(tipo)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  filtroForm === tipo
                    ? 'bg-sky-600 text-white border-sky-500'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {tipo === 'TODOS' ? 'Todos' : tipo}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportarBackup}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar</span>
            </button>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Importar</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleImportarBackup}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {filtrados.length === 0 ? (
        <div className="bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-8 text-center space-y-2">
          <FileCheck2 className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-medium text-slate-300">
            Nenhuma APR salva no aparelho
          </p>
          <p className="text-xs text-slate-500">
            Todas as análises revisadas ficam salvas automaticamente aqui para
            reutilização offline.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((item) => (
            <div
              key={item.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-sky-950 border border-sky-800/60 text-sky-400">
                      {item.formulario}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {item.etapas.length} etapa(s)
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white">
                    {item.servico}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleExcluir(item.id, item.servico)}
                  className="p-2 text-slate-500 hover:text-rose-400 rounded-lg transition-colors"
                  aria-label="Excluir registro"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  {item.predio}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  {item.dataAtividade}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onDuplicarAPR(item)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicar APR</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAbrirAPR(item)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Abrir</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
