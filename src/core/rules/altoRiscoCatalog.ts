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

export const CATALOGO_ALTO_RISCO: FichaAltoRisco[] = [
  {
    id: 'SISTEMA_FOTOVOLTAICO',
    palavrasChave: [
      'solar',
      'fotovoltaico',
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
          'Falta indicar ponto de ancoragem ou linha de vida antes de acessar o telhado (DC-82 2:8.3).',
        nivel: 'CRITICA',
      },
      {
        termo: 'loto',
        mensagemErro:
          'Procedimento de bloqueio e etiquetagem (LOTO) não citado na desenergização.',
        nivel: 'CRITICA',
      },
      {
        termo: 'tábua',
        mensagemErro:
          'Especifique o uso de tábuas ou pranchas travadas para caminhar sem pisar direto nas telhas.',
        nivel: 'ALTA',
      },
      {
        termo: 'cat iii',
        mensagemErro:
          'Informe o uso de multímetro ou alicate amperímetro CAT III para confirmar ausência de tensão.',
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
    palavrasChave: ['telhado', 'telha', 'cobertura', 'viga', 'cumeeira'],
    nomeFicha: 'Predial — Estrutura do Telhado e Telhas',
    controlesCriticos: [
      {
        termo: 'ancoragem',
        mensagemErro:
          'Ausência de indicação de Ponto de Ancoragem, linha de vida ou SPQ.',
        nivel: 'CRITICA',
      },
      {
        termo: 'resgate',
        mensagemErro:
          'Plano de resgate para trabalho em altura não citado nas medidas de controle.',
        nivel: 'CRITICA',
      },
      {
        termo: 'tábua',
        mensagemErro:
          'Falta indicação de tábuas ou pranchas travadas sobre telhas frágeis.',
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
          'Indique o uso de escada de fibra de vidro (nunca metálica) próxima a redes elétricas.',
        nivel: 'ALTA',
      },
      {
        termo: 'spq',
        mensagemErro:
          'Falta especificar o uso de cinto/SPQ ancorado para trabalho na borda.',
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
    palavrasChave: ["caixa d'água", 'caixa d agua', 'reservatório', 'cisterna'],
    nomeFicha: "Sistemas Mecânicos — Caixa d'Água",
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
          'Manuseio de produto sanitizante exige a Ficha de Dados de Segurança (FDS) no local.',
        nivel: 'ALTA',
      },
      {
        termo: 'respirador',
        mensagemErro:
          'Especifique o uso de respirador com filtro químico adequado ao produto.',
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
          'Especifique o apoio em tábuas sobre as vigas para não pisar nas placas do forro.',
        nivel: 'CRITICA',
      },
      {
        termo: 'pff2',
        mensagemErro:
          'Recomenda-se respirador PFF2 contra poeira e mofo no entreforro.',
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
    palavrasChave: ['elétrica', 'eletrica', 'quadro', 'disjuntor', 'circuito', 'fiação'],
    nomeFicha: 'Sistemas Elétricos — Quadros e Circuitos',
    controlesCriticos: [
      {
        termo: 'loto',
        mensagemErro:
          'Bloqueio e etiquetagem (LOTO) com cadeado é obrigatório antes de abrir o circuito.',
        nivel: 'CRITICA',
      },
      {
        termo: 'multímetro',
        mensagemErro:
          'Informe o teste de ausência de tensão com multímetro antes de tocar nos condutores.',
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

  const ficha = CATALOGO_ALTO_RISCO.find((f) =>
    f.palavrasChave.some((kw) => servicoLower.includes(kw))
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
    if (!corpoLower.includes(c.termo)) {
      pendencias.push({ mensagem: c.mensagemErro, nivel: c.nivel });
    }
  });

  // Regras condicionais específicas por topologia solar
  if (ficha.id === 'SISTEMA_FOTOVOLTAICO') {
    if (servicoLower.includes('microinversor') || corpoLower.includes('microinversor')) {
      if (!corpoLower.includes('end cap') && !corpoLower.includes('tampa')) {
        pendencias.push({
          mensagem:
            'Para microinversores, cite a instalação da tampa estanque (End Cap) no fim do cabo tronco CA.',
          nivel: 'ALTA',
        });
      }
    } else if (servicoLower.includes('string') || servicoLower.includes('padrão')) {
      if (!corpoLower.includes('seccionadora')) {
        pendencias.push({
          mensagem:
            'Para Inversor Padrão (String), especifique o desligamento da chave seccionadora CC antes de desconectar cabos MC4.',
          nivel: 'CRITICA',
        });
      }
    }
  }

  return {
    fichaDetectada: ficha.nomeFicha,
    pendencias,
    esbocosRecomendados: ficha.esbocosDC80Recomendados,
  };
}
