import { APRFormData } from './schemaZod';

export interface FichaAltoRisco {
  id: string;
  palavrasChave: string[];
  nomeFicha: string;
  controlesCriticos: {
    termo: string;
    mensagemErro: string;
    nivel: 'CRITICA' | 'ALTA' | 'MEDIA';
  }[];
  esbocosDC80Recomendados: string[];
}

export interface ItemFeedbackAPR {
  mensagem: string;
  nivel: 'CRITICA' | 'ALTA' | 'MEDIA';
  categoria: string;
}

export interface ResultadoAuditoriaAPR {
  fichasDetectadas: string[];
  pendencias: ItemFeedbackAPR[];
  pontosPositivos: string[];
  esbocosRecomendados: string[];
}

export const CATALOGO_ALTO_RISCO: FichaAltoRisco[] = [
  {
    id: 'SISTEMA_FOTOVOLTAICO',
    palavrasChave: [
      'solar',
      'fotovoltaico',
      'fotovoltaica',
      'painel',
      'módulo',
      'inversor',
      'microinversor',
      'string box',
    ],
    nomeFicha: 'Predial / Elétrica — Sistema Fotovoltaico (DC-85)',
    controlesCriticos: [
      {
        termo: 'ancoragem',
        mensagemErro:
          'Indicar ponto de ancoragem ou linha de vida antes de acessar o telhado (DC-82 2:8.3).',
        nivel: 'CRITICA',
      },
      {
        termo: 'loto',
        mensagemErro:
          'Incluir procedimento de bloqueio e etiquetagem (LOTO) na desenergização elétrica.',
        nivel: 'CRITICA',
      },
      {
        termo: 'tábua',
        mensagemErro:
          'Especificar uso de tábuas ou pranchas travadas para caminhar sem pisar direto nas telhas.',
        nivel: 'ALTA',
      },
      {
        termo: 'cat iii',
        mensagemErro:
          'Informar o teste de ausência de tensão com multímetro ou alicate amperímetro CAT III.',
        nivel: 'ALTA',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'E5 — Como usar o equipamento do SPQ',
      'J1 — Limpeza e organização do local de trabalho',
    ],
  },
  {
    id: 'TELHADO',
    palavrasChave: ['telhado', 'telha', 'cobertura', 'cumeeira', 'altura'],
    nomeFicha: 'Predial — Estrutura do Telhado e Altura',
    controlesCriticos: [
      {
        termo: 'ancoragem',
        mensagemErro:
          'Especificar Ponto de Ancoragem, linha de vida ou SPQ para trabalho acima de 1,80 m.',
        nivel: 'CRITICA',
      },
      {
        termo: 'resgate',
        mensagemErro:
          'Citar plano de resgate para trabalho em altura nas medidas de controle.',
        nivel: 'CRITICA',
      },
      {
        termo: 'tábua',
        mensagemErro:
          'Indicar tábuas ou pranchas travadas sobre telhas frágeis (fibrocimento).',
        nivel: 'ALTA',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'E3 — Montar e trabalhar em andaimes',
      'E5 — Como usar o equipamento do SPQ',
      'J2 — Risco de escorregar, tropeçar e cair',
    ],
  },
  {
    id: 'CALHAS_BEIRAIS',
    palavrasChave: ['calha', 'beiral', 'rufo', 'condutor'],
    nomeFicha: 'Predial — Calhas e Beirais',
    controlesCriticos: [
      {
        termo: 'fibra',
        mensagemErro:
          'Especificar escada de fibra de vidro (nunca metálica) próxima a redes elétricas.',
        nivel: 'ALTA',
      },
      {
        termo: 'spq',
        mensagemErro:
          'Detalhar uso de cinto paraquedista / SPQ ancorado para trabalho na borda.',
        nivel: 'CRITICA',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'E2 — Trabalhar em altura com segurança',
      'E5 — Como usar o equipamento do SPQ',
    ],
  },
  {
    id: 'CAIXA_DAGUA',
    palavrasChave: ["caixa d'água", 'caixa d agua', 'reservatório', 'cisterna', 'confinado'],
    nomeFicha: "Sistemas Mecânicos — Caixa d'Água / Espaço Confinado",
    controlesCriticos: [
      {
        termo: 'vigia',
        mensagemErro:
          'Trabalho em reservatório/espaço confinado exige vigia externo permanente.',
        nivel: 'CRITICA',
      },
      {
        termo: 'fds',
        mensagemErro:
          'Manuseio de produto sanitizante exige Ficha de Dados de Segurança (FDS) no local.',
        nivel: 'ALTA',
      },
      {
        termo: 'respirador',
        mensagemErro:
          'Especificar uso de respirador com filtro químico adequado ao sanitizante.',
        nivel: 'ALTA',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'G4 — Segurança ao trabalhar em espaços confinados',
      'D4 — Riscos no manuseio de produtos químicos',
      'D2 — Como usar e cuidar de máscaras',
    ],
  },
  {
    id: 'FORRO',
    palavrasChave: ['forro', 'entreforro', 'gesso', 'pvc'],
    nomeFicha: 'Predial — Forro e Entreforro',
    controlesCriticos: [
      {
        termo: 'viga',
        mensagemErro:
          'Especificar apoio em tábuas sobre as vigas para não pisar direto nas placas do forro.',
        nivel: 'CRITICA',
      },
      {
        termo: 'pff2',
        mensagemErro:
          'Recomendar respirador PFF2 contra poeira e mofo no entreforro.',
        nivel: 'MEDIA',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'D2 — Como usar e cuidar de máscaras',
      'G4 — Segurança ao trabalhar em espaços confinados',
    ],
  },
  {
    id: 'INSTALACOES_ELETRICAS',
    palavrasChave: ['elétrica', 'eletrica', 'quadro', 'disjuntor', 'circuito', 'fiação', 'lâmpada', 'refletor'],
    nomeFicha: 'Sistemas Elétricos — Quadros e Circuitos',
    controlesCriticos: [
      {
        termo: 'loto',
        mensagemErro:
          'Incluir bloqueio e etiquetagem (LOTO) com cadeado no disjuntor antes de iniciar.',
        nivel: 'CRITICA',
      },
      {
        termo: 'multímetro',
        mensagemErro:
          'Citar teste de ausência de tensão com multímetro antes de tocar nos condutores.',
        nivel: 'CRITICA',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'J1 — Limpeza e organização do local de trabalho',
    ],
  },
];

export function auditarAPRCompleta(formData: APRFormData): ResultadoAuditoriaAPR {
  const pendencias: ItemFeedbackAPR[] = [];
  const pontosPositivos: string[] = [];
  const esbocosSet = new Set<string>([
    'A2 — Seu local de trabalho é seguro?',
    'J1 — Limpeza e organização do local de trabalho',
  ]);

  const textoEtapas = formData.etapas
    .map(
      (e) =>
        `${e.etapaServico} ${e.perigos} ${Object.values(e.controles).join(' ')}`
    )
    .join(' ');
  const textoTotalLower = `${formData.servico} ${textoEtapas}`.toLowerCase();

  let etapasSemResponsavel = 0;
  formData.etapas.forEach((etapa) => {
    const resp = etapa.responsavel?.trim() || '';
    if (!resp || resp.toUpperCase() === 'DEFINIR NOME') {
      etapasSemResponsavel++;
      pendencias.push({
        mensagem: `Definir o nome do irmão responsável na Etapa ${etapa.numero} ("${etapa.etapaServico.slice(0, 45)}...").`,
        nivel: 'CRITICA',
        categoria: 'Responsabilidade',
      });
    }
  });
  if (etapasSemResponsavel === 0 && formData.etapas.length > 0) {
    pontosPositivos.push(
      'Todas as etapas possuem responsável nominal definido.'
    );
  }

  let etapasComBarreiraColetiva = 0;
  let etapasApenasEPI = 0;
  formData.etapas.forEach((etapa) => {
    const temPrevencao = Boolean(
      etapa.controles.eliminacao?.trim() ||
        etapa.controles.substituicao?.trim() ||
        etapa.controles.engenharia?.trim() ||
        etapa.controles.administrativo?.trim()
    );
    const temEPI = Boolean(etapa.controles.epi?.trim());
    if (temPrevencao) {
      etapasComBarreiraColetiva++;
    } else if (temEPI) {
      etapasApenasEPI++;
    }
  });

  if (etapasApenasEPI > 0) {
    pendencias.push({
      mensagem: `${etapasApenasEPI} etapa(s) dependem apenas de EPI. Pela hierarquia do DC-82, acrescente controles preventivos (Eliminação, Substituição, Engenharia ou Administrativo) antes do EPI.`,
      nivel: 'ALTA',
      categoria: 'Hierarquia de Controles (DC-82)',
    });
  } else if (etapasComBarreiraColetiva > 0) {
    pontosPositivos.push(
      'Hierarquia de controles aplicada com medidas preventivas além do EPI.'
    );
  }

  if (formData.etapas.length < 2) {
    pendencias.push({
      mensagem:
        'A APR possui apenas 1 etapa. Recomenda-se dividir em preparação/isolamento, execução e desmobilização.',
      nivel: 'MEDIA',
      categoria: 'Estrutura da APR',
    });
  }

  const termosVagos = ['usar epi', 'ter cuidado', 'atenção', 'cuidado geral'];
  formData.etapas.forEach((etapa) => {
    const resumoControle = Object.values(etapa.controles).join(' ').trim();
    if (etapa.perigos.trim().length < 10) {
      pendencias.push({
        mensagem: `Detalhar melhor os perigos específicos na Etapa ${etapa.numero} (ex.: queda, choque, corte, poeira).`,
        nivel: 'ALTA',
        categoria: 'Clareza dos Perigos',
      });
    }
    if (
      resumoControle.length < 12 ||
      termosVagos.includes(resumoControle.toLowerCase())
    ) {
      pendencias.push({
        mensagem: `Especificar medidas concretas na Etapa ${etapa.numero} em vez de termos genéricos ("ter cuidado" / "usar EPI").`,
        nivel: 'ALTA',
        categoria: 'Clareza dos Controles',
      });
    }
  });

  if (!formData.telefonesEmergencia?.trim()) {
    pendencias.push({
      mensagem:
        'Preencher os números de emergência (SAMU 192, Bombeiros 193 e unidade de saúde mais próxima).',
      nivel: 'CRITICA',
      categoria: 'Emergência',
    });
  } else {
    pontosPositivos.push('Telefones de emergência informados no cabeçalho.');
  }

  if (!formData.revisadoPor?.trim()) {
    pendencias.push({
      mensagem:
        'Preencher o campo "Revisado por" com o nome do Treinador de Manutenção (TM) ou responsável pela revisão antes da liberação.',
      nivel: 'MEDIA',
      categoria: 'Aprovação',
    });
  } else {
    pontosPositivos.push(`Revisão registrada por ${formData.revisadoPor}.`);
  }

  const fichasEncontradas = CATALOGO_ALTO_RISCO.filter((f) =>
    f.palavrasChave.some((kw) => textoTotalLower.includes(kw))
  );

  fichasEncontradas.forEach((ficha) => {
    ficha.esbocosDC80Recomendados.forEach((esb) => esbocosSet.add(esb));

    ficha.controlesCriticos.forEach((c) => {
      if (!textoTotalLower.includes(c.termo)) {
        pendencias.push({
          mensagem: `[${ficha.nomeFicha.split('—')[1]?.trim() || ficha.nomeFicha}] ${c.mensagemErro}`,
          nivel: c.nivel,
          categoria: 'Controle Crítico de Alto Risco',
        });
      }
    });

    if (ficha.id === 'SISTEMA_FOTOVOLTAICO') {
      if (textoTotalLower.includes('microinversor')) {
        if (
          !textoTotalLower.includes('end cap') &&
          !textoTotalLower.includes('tampa')
        ) {
          pendencias.push({
            mensagem:
              'Para microinversores, especificar instalação da tampa estanque (End Cap) no fim do cabo tronco CA.',
            nivel: 'ALTA',
            categoria: 'Controle Crítico Solar',
          });
        }
      } else if (
        textoTotalLower.includes('string') ||
        textoTotalLower.includes('padrão')
      ) {
        if (!textoTotalLower.includes('seccionadora')) {
          pendencias.push({
            mensagem:
              'Para Inversor Padrão (String), especificar desligamento da chave seccionadora CC antes de desconectar cabos MC4.',
            nivel: 'CRITICA',
            categoria: 'Controle Crítico Solar',
          });
        }
      }
    }
  });

  if (
    ['tinta', 'solvente', 'verniz', 'químico', 'quimico', 'cloro', 'selante'].some(
      (kw) => textoTotalLower.includes(kw)
    )
  ) {
    esbocosSet.add('D4 — Riscos no manuseio de produtos químicos');
    if (
      !textoTotalLower.includes('fds') &&
      !textoTotalLower.includes('fispq')
    ) {
      pendencias.push({
        mensagem:
          'Uso de produto químico/tinta identificado: manter Ficha de Dados de Segurança (FDS) no local e repassar à equipe.',
        nivel: 'ALTA',
        categoria: 'Produtos Químicos',
      });
    }
  }

  if (textoTotalLower.includes('escada')) {
    esbocosSet.add('E1 — Como usar escadas com segurança');
    if (
      !textoTotalLower.includes('amarr') &&
      !textoTotalLower.includes('fixar') &&
      !textoTotalLower.includes('base')
    ) {
      pendencias.push({
        mensagem:
          'Uso de escada citado: especificar fixação/amarração no topo e base ou apoio de ajudante.',
        nivel: 'ALTA',
        categoria: 'Acesso em Altura',
      });
    }
  }
  if (textoTotalLower.includes('andaime')) {
    esbocosSet.add('E3 — Montar e trabalhar em andaimes');
    if (
      !textoTotalLower.includes('guarda-corpo') &&
      !textoTotalLower.includes('rodapé')
    ) {
      pendencias.push({
        mensagem:
          'Uso de andaime citado: exigir guarda-corpo, rodapé e travamento das rodas/sapatas.',
        nivel: 'CRITICA',
        categoria: 'Andaime',
      });
    }
  }

  return {
    fichasDetectadas: fichasEncontradas.map((f) => f.nomeFicha),
    pendencias,
    pontosPositivos,
    esbocosRecomendados: Array.from(esbocosSet),
  };
}

export function auditarAPR(
  descricaoServico: string,
  textoCompletoAPR: string
): {
  fichaDetectada: string | null;
  pendencias: { mensagem: string; nivel: 'CRITICA' | 'ALTA' | 'MEDIA' }[];
  esbocosRecomendados: string[];
} {
  const servicoLower = descricaoServico.toLowerCase();
  const corpoLower = textoCompletoAPR.toLowerCase();
  const tudo = `${servicoLower} ${corpoLower}`;

  const ficha = CATALOGO_ALTO_RISCO.find((f) =>
    f.palavrasChave.some((kw) => tudo.includes(kw))
  );

  if (!ficha) {
    return {
      fichaDetectada: null,
      pendencias: [],
      esbocosRecomendados: [
        'A2 — Seu local de trabalho é seguro?',
        'J1 — Limpeza e organização do local de trabalho',
      ],
    };
  }

  const pendencias: { mensagem: string; nivel: 'CRITICA' | 'ALTA' | 'MEDIA' }[] = [];
  ficha.controlesCriticos.forEach((c) => {
    if (!tudo.includes(c.termo)) {
      pendencias.push({ mensagem: c.mensagemErro, nivel: c.nivel });
    }
  });

  return {
    fichaDetectada: ficha.nomeFicha,
    pendencias,
    esbocosRecomendados: ficha.esbocosDC80Recomendados,
  };
}
