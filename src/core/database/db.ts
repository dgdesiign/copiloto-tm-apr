import Dexie, { Table } from 'dexie';
import { APRFormData } from '../rules/schemaZod';

export interface APRRegistro extends APRFormData {
  id: string;
  dataCriacao: string;
  dataAtualizacao: string;
  statusLiberacao: 'LIBERADO' | 'LIBERADO_RESSALVAS' | 'NAO_LIBERAR';
  pendencias: string[];
}

export class APRDatabase extends Dexie {
  aprs!: Table<APRRegistro, string>;

  constructor() {
    super('CopilotoTM_DB');
    this.version(1).stores({
      aprs: 'id, predio, servico, formulario, dataAtividade, statusLiberacao, dataAtualizacao',
    });
  }
}

export const db = new APRDatabase();
