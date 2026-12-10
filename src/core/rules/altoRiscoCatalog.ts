import { APRFormData, EtapaAPR } from './schemaZod';

export interface FichaAltoRisco {
  id: string;
  palavrasChaveTitulo: string[];
  palavrasChaveCorpo: string[];
  termosExclusao?: string[];
  nomeFicha: string;
  controlesCriticos: {
    termo: string;
    sinonimos?: string[];
    mensagemErro: string;
    nivel: 'CRITICA' | 'ALTA' | 'MEDIA';
    campoDestino: 'engenharia' | 'administrativo' | 'epi';
    textoAutoCorrecao: string;
  }[];
  esbocosDC80Recomendados: string[];
}

export interface ItemFeedbackAPR {
  mensagem: string;
  nivel: 'CRITICA' | 'ALTA' | 'MEDIA';
  categoria: string;
}

export interface AnaliseComunicacaoAPR {
  claraParaQualquerPessoa: boolean;
  possuiComecoMeioFim: boolean;
  concisaParaImpressao: boolean;
  paginasEstimadas: number;
  parecerClareza: string;
  parecerEstrutura: string;
  parecerImpressao: string;
}

export interface ResultadoAuditoriaAPR {
  fichaPrincipalId: string;
  fichaPrincipalNome: string;
  fichasDetectadas: string[];
  pendencias: ItemFeedbackAPR[];
  pontosPositivos: string[];
  esbocosRecomendados: string[];
  comunicacao: AnaliseComunicacaoAPR;
}

function normalizarTexto(txt: string): string {
  return (txt || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ');
}

export const CATALOGO_ALTO_RISCO: FichaAltoRisco[] = [
  {
    id: 'CAIXA_DAGUA',
    palavrasChaveTitulo: [
      "caixa d'agua",
      'caixa d agua',
      'caixa dagua',
      'reservatorio',
      'cisterna',
      'castelo d agua',
    ],
    palavrasChaveCorpo: [
      "caixa d'agua",
      'caixa d agua',
      'reservatorio',
      'cisterna',
      'agua sanitaria',
      'hipoclorito',
      'cloro',
      'boia',
      'esgotamento',
      'sanitizacao',
      'higienizacao',
    ],
    nomeFicha: "Sistemas Mecânicos — Caixa d'Água e Reservatório (DC-85)",
    controlesCriticos: [
      {
        termo: 'vigia',
        sinonimos: ['observador externo', 'ajudante na boca', 'acompanhamento externo'],
        mensagemErro:
          'Manter vigia externo permanente durante o acesso ao interior do reservatório (espaço confinado).',
        nivel: 'CRITICA',
        campoDestino: 'administrativo',
        textoAutoCorrecao: 'Manter vigia externo permanente e comunicação contínua com quem acessar o reservatório.',
      },
      {
        termo: 'fds',
        sinonimos: ['fispq', 'ficha de dados', 'rotulo'],
        mensagemErro:
          'Manter Ficha de Dados de Segurança (FDS) da água sanitária/cloro no local e diluir conforme orientação.',
        nivel: 'ALTA',
        campoDestino: 'administrativo',
        textoAutoCorrecao: 'Manter FDS da água sanitária/cloro no local e realizar diluição em área ventilada.',
      },
      {
        termo: 'respirador',
        sinonimos: ['mascara', 'filtro quimico', 'pff2', 'ventilacao'],
        mensagemErro:
          'Garantir ventilação aberta e uso de respirador adequado, óculos de proteção e luvas impermeáveis ao aplicar cloro.',
        nivel: 'ALTA',
        campoDestino: 'epi',
        textoAutoCorrecao: 'Respirador com filtro para vapores/cloro, óculos de ampla visão, luvas nitrílicas e botas.',
      },
      {
        termo: 'escada',
        sinonimos: ['spq', 'cinto', 'ancoragem', 'amarrar'],
        mensagemErro:
          'Especificar fixação/amarração da escada de acesso e uso de SPQ se houver risco de queda acima de 1,80 m.',
        nivel: 'ALTA',
        campoDestino: 'engenharia',
        textoAutoCorrecao: 'Fixar/amarrar a escada na base e no topo antes de subir; usar SPQ acima de 1,80 m.',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'G4 — Segurança ao trabalhar em espaços confinados',
      'D4 — Riscos no manuseio de produtos químicos',
      'D2 — Como usar e cuidar de máscaras',
      'J1 — Limpeza e organização do local de trabalho',
    ],
  },
  {
    id: 'SISTEMA_FOTOVOLTAICO',
    palavrasChaveTitulo: [
      'fotovoltaico',
      'fotovoltaica',
      'energia solar',
      'sistema solar',
      'painel solar',
      'paineis solares',
      'placa solar',
      'placas solares',
      'inversor',
      'microinversor',
    ],
    palavrasChaveCorpo: [
      'fotovoltaico',
      'fotovoltaica',
      'modulo fotovoltaico',
      'painel solar',
      'placa solar',
      'microinversor',
      'string box',
      'conector mc4',
      'corrente continua cc',
    ],
    nomeFicha: 'Predial / Elétrica — Sistema Fotovoltaico (DC-85)',
    controlesCriticos: [
      {
        termo: 'ancoragem',
        sinonimos: ['linha de vida', 'spq'],
        mensagemErro:
          'Indicar ponto de ancoragem ou linha de vida antes de acessar o telhado (DC-82 2:8.3).',
        nivel: 'CRITICA',
        campoDestino: 'engenharia',
        textoAutoCorrecao: 'Instalar linha de vida e ancorar SPQ antes de acessar a cobertura.',
      },
      {
        termo: 'loto',
        sinonimos: ['bloqueio', 'etiquetagem', 'cadeado'],
        mensagemErro:
          'Incluir procedimento de bloqueio e etiquetagem (LOTO) na desenergização elétrica.',
        nivel: 'CRITICA',
        campoDestino: 'administrativo',
        textoAutoCorrecao: 'Aplicar bloqueio e etiquetagem (LOTO) nos disjuntores CA e seccionadora CC.',
      },
      {
        termo: 'tabua',
        sinonimos: ['prancha', 'passarela'],
        mensagemErro:
          'Especificar uso de tábuas ou pranchas travadas para caminhar sem pisar direto nas telhas.',
        nivel: 'ALTA',
        campoDestino: 'engenharia',
        textoAutoCorrecao: 'Posicionar tábuas/pranchas travadas sobre os apoios para circulação no telhado.',
      },
      {
        termo: 'cat iii',
        sinonimos: ['multimetro', 'ausencia de tensao'],
        mensagemErro:
          'Informar o teste de ausência de tensão com multímetro ou alicate amperímetro CAT III.',
        nivel: 'ALTA',
        campoDestino: 'administrativo',
        textoAutoCorrecao: 'Confirmar ausência de tensão com multímetro CAT III antes de tocar nos cabos.',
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
    palavrasChaveTitulo: ['telhado', 'telha', 'cobertura', 'cumeeira', 'fibrocimento'],
    palavrasChaveCorpo: ['telhado', 'telha', 'cumeeira', 'fibrocimento', 'madeiramento do telhado'],
    nomeFicha: 'Predial — Estrutura do Telhado e Altura (DC-85)',
    controlesCriticos: [
      {
        termo: 'ancoragem',
        sinonimos: ['linha de vida', 'spq'],
        mensagemErro:
          'Especificar Ponto de Ancoragem, linha de vida ou SPQ para trabalho acima de 1,80 m.',
        nivel: 'CRITICA',
        campoDestino: 'engenharia',
        textoAutoCorrecao: 'Instalar linha de vida e conectar SPQ antes de iniciar atividades acima de 1,80 m.',
      },
      {
        termo: 'resgate',
        sinonimos: ['plano de resgate', 'salvamento'],
        mensagemErro:
          'Citar plano de resgate para trabalho em altura nas medidas de controle.',
        nivel: 'CRITICA',
        campoDestino: 'administrativo',
        textoAutoCorrecao: 'Definir plano de resgate rápido em altura e manter escada de apoio pronta.',
      },
      {
        termo: 'tabua',
        sinonimos: ['prancha', 'passarela'],
        mensagemErro:
          'Indicar tábuas ou pranchas travadas sobre telhas frágeis (fibrocimento).',
        nivel: 'ALTA',
        campoDestino: 'engenharia',
        textoAutoCorrecao: 'Usar tábuas travadas sobre as terças; nunca pisar diretamente sobre telhas.',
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
    palavrasChaveTitulo: ['calha', 'beiral', 'rufo', 'condutor'],
    palavrasChaveCorpo: ['calha', 'beiral', 'rufo', 'desentupimento de calha'],
    nomeFicha: 'Predial — Calhas e Beirais (DC-85)',
    controlesCriticos: [
      {
        termo: 'fibra',
        sinonimos: ['escada de fibra', 'nao metalica'],
        mensagemErro:
          'Especificar escada de fibra de vidro (nunca metálica) próxima a redes elétricas.',
        nivel: 'ALTA',
        campoDestino: 'engenharia',
        textoAutoCorrecao: 'Utilizar escada de fibra de vidro devidamente amarrada na base e topo.',
      },
      {
        termo: 'spq',
        sinonimos: ['cinto', 'ancoragem', 'linha de vida'],
        mensagemErro:
          'Detalhar uso de cinto paraquedista / SPQ ancorado para trabalho na borda.',
        nivel: 'CRITICA',
        campoDestino: 'epi',
        textoAutoCorrecao: 'Cinto paraquedista com talabarte duplo/SPQ ancorado em ponto resistente.',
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
    id: 'FORRO',
    palavrasChaveTitulo: ['forro', 'entreforro', 'gesso', 'pvc'],
    palavrasChaveCorpo: ['forro', 'entreforro', 'placa de gesso', 'laje do forro'],
    nomeFicha: 'Predial — Forro e Entreforro (DC-85)',
    controlesCriticos: [
      {
        termo: 'viga',
        sinonimos: ['tabua', 'prancha', 'madeiramento'],
        mensagemErro:
          'Especificar apoio em tábuas sobre as vigas para não pisar direto nas placas do forro.',
        nivel: 'CRITICA',
        campoDestino: 'engenharia',
        textoAutoCorrecao: 'Apoiar tábuas resistentes sobre as vigas; proibido pisar nas placas do forro.',
      },
      {
        termo: 'pff2',
        sinonimos: ['mascara', 'respirador'],
        mensagemErro:
          'Recomendar respirador PFF2 contra poeira e mofo no entreforro.',
        nivel: 'MEDIA',
        campoDestino: 'epi',
        textoAutoCorrecao: 'Respirador PFF2, óculos de proteção e lanterna frontal.',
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
    palavrasChaveTitulo: [
      'eletrica',
      'quadro eletrico',
      'quadro de distribuicao',
      'disjuntor',
      'circuito',
      'fiacao',
      'iluminacao',
      'refletor',
    ],
    palavrasChaveCorpo: [
      'quadro eletrico',
      'quadro de distribuicao',
      'disjuntor',
      'fiacao',
      'barramento',
      'choque eletrico',
    ],
    nomeFicha: 'Sistemas Elétricos — Quadros e Circuitos (DC-85)',
    controlesCriticos: [
      {
        termo: 'loto',
        sinonimos: ['bloqueio', 'etiquetagem', 'cadeado'],
        mensagemErro:
          'Incluir bloqueio e etiquetagem (LOTO) com cadeado no disjuntor antes de iniciar.',
        nivel: 'CRITICA',
        campoDestino: 'administrativo',
        textoAutoCorrecao: 'Desligar disjuntor geral, aplicar cadeado e etiqueta de bloqueio (LOTO).',
      },
      {
        termo: 'multimetro',
        sinonimos: ['ausencia de tensao', 'teste de tensao'],
        mensagemErro:
          'Citar teste de ausência de tensão com multímetro antes de tocar nos condutores.',
        nivel: 'CRITICA',
        campoDestino: 'administrativo',
        textoAutoCorrecao: 'Testar ausência de tensão com multímetro calibrado antes de manusear fios.',
      },
    ],
    esbocosDC80Recomendados: [
      'A2 — Seu local de trabalho é seguro?',
      'E1 — Como usar escadas com segurança',
      'J1 — Limpeza e organização do local de trabalho',
    ],
  },
];

export function identificarFichaTrabalho(formData: APRFormData): {
  fichaPrincipal: FichaAltoRisco | null;
  fichasRelacionadas: FichaAltoRisco[];
} {
  if (formData.fichaIdentificadaId) {
    const manual = CATALOGO_ALTO_RISCO.find(
      (f) => f.id === formData.fichaIdentificadaId
    );
    if (manual) {
      return { fichaPrincipal: manual, fichasRelacionadas: [manual] };
    }
  }

  const tituloNorm = normalizarTexto(
    `${formData.origemArquivoCF || ''} ${formData.servico || ''} ${formData.nomeProjeto || ''}`
  );
  const corpoNorm = normalizarTexto(
    formData.etapas
      .map(
        (e) =>
          `${e.etapaServico} ${e.perigos} ${Object.values(e.controles).join(' ')}`
      )
      .join(' ')
  );

  const pontuacoes = CATALOGO_ALTO_RISCO.map((ficha) => {
    let score = 0;

    ficha.palavrasChaveTitulo.forEach((kw) => {
      const kwNorm = normalizarTexto(kw);
      if (tituloNorm.includes(kwNorm)) score += 10;
      if (corpoNorm.includes(kwNorm)) score += 4;
    });

    ficha.palavrasChaveCorpo.forEach((kw) => {
      const kwNorm = normalizarTexto(kw);
      if (corpoNorm.includes(kwNorm)) score += 3;
    });

    return { ficha, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (pontuacoes.length === 0) {
    return { fichaPrincipal: null, fichasRelacionadas: [] };
  }

  const principal = pontuacoes[0];
  // Só inclui fichas secundárias se tiverem pontuação relevante (>= 6 e pelo menos 50% da principal)
  const relacionadas = pontuacoes
    .filter(
      (p) =>
        p.ficha.id === principal.ficha.id ||
        (p.score >= 6 && p.score >= principal.score * 0.5)
    )
    .map((p) => p.ficha);

  return {
    fichaPrincipal: principal.ficha,
    fichasRelacionadas: relacionadas,
  };
}

function avaliarComunicacaoEEstrutura(
  formData: APRFormData
): AnaliseComunicacaoAPR {
  const etapas = formData.etapas;
  const primeiraNorm = normalizarTexto(etapas[0]?.etapaServico || '');
  const ultimaNorm = normalizarTexto(
    etapas[etapas.length - 1]?.etapaServico || ''
  );

  const temInicio = [
    'preparar',
    'preparacao',
    'isolar',
    'sinalizar',
    'conferir',
    'inspecionar',
    'desligar',
    'planejar',
  ].some((v) => primeiraNorm.includes(v));

  const temFim = [
    'limpeza',
    'organizar',
    'organizacao',
    'desmobilizar',
    'recolher',
    'finalizar',
    'encerrar',
    'religar',
    'fechar',
  ].some((v) => ultimaNorm.includes(v));

  const possuiComecoMeioFim = etapas.length >= 3 && temInicio && temFim;

  // Verifica clareza (sem siglas soltas sem contexto e sem etapas curtas demais)
  const etapasMuitoCurtas = etapas.filter(
    (e) =>
      e.etapaServico.trim().length < 12 ||
      Object.values(e.controles).join(' ').trim().length < 15
  );
  const claraParaQualquerPessoa =
    etapas.length >= 2 && etapasMuitoCurtas.length === 0;

  // Verifica concisão e legibilidade na impressão (4 etapas por página no DC-85/DC-83)
  const rowsPorPagina = 4;
  const paginasEstimadas = Math.max(
    1,
    Math.ceil(etapas.length / rowsPorPagina)
  );

  const celulasLongas = etapas.filter((e) => {
    const lenControles = Object.values(e.controles).join(' ').length;
    return (
      e.etapaServico.length > 220 ||
      e.perigos.length > 220 ||
      lenControles > 360
    );
  });

  const concisaParaImpressao = celulasLongas.length === 0;

  const parecerClareza = claraParaQualquerPessoa
    ? 'Linguagem direta e compreensível: qualquer voluntário consegue entender o que fazer e o que evitar.'
    : 'Algumas etapas estão curtas ou sem contexto prático. Detalhe o "como fazer" em linguagem simples para que qualquer irmão entenda.';

  const parecerEstrutura = possuiComecoMeioFim
    ? 'Sequência lógica completa: possui Começo (preparação/isolamento), Meio (execução) e Fim (limpeza/encerramento).'
    : !temInicio && !temFim
    ? 'Faltam etapas claras de Começo (isolamento/preparação) e Fim (limpeza e desmobilização do local).'
    : !temInicio
    ? 'Recomenda-se iniciar com uma Etapa 1 de preparação, conferência de ferramentas e isolamento da área.'
    : 'Recomenda-se encerrar com uma etapa final de limpeza, recolhimento de materiais e liberação do local.';

  const parecerImpressao = concisaParaImpressao
    ? paginasEstimadas > 1
      ? `Texto sucinto. Como há ${etapas.length} etapas, o PDF gerará ${paginasEstimadas} páginas para manter as letras grandes e legíveis na impressão.`
      : 'Texto sucinto e bem dimensionado: cabe em 1 página com boa leitura na impressão.'
    : `${celulasLongas.length} etapa(s) têm texto muito longo. Ao clicar em "Aplicar Alterações", o texto será enxugado e distribuído em ${paginasEstimadas} página(s) para não diminuir a letra na impressão.`;

  return {
    claraParaQualquerPessoa,
    possuiComecoMeioFim,
    concisaParaImpressao,
    paginasEstimadas,
    parecerClareza,
    parecerEstrutura,
    parecerImpressao,
  };
}

export function auditarAPRCompleta(
  formData: APRFormData
): ResultadoAuditoriaAPR {
  const pendencias: ItemFeedbackAPR[] = [];
  const pontosPositivos: string[] = [];
  const esbocosSet = new Set<string>([
    'A2 — Seu local de trabalho é seguro?',
    'J1 — Limpeza e organização do local de trabalho',
  ]);

  const { fichaPrincipal, fichasRelacionadas } =
    identificarFichaTrabalho(formData);
  const comunicacao = avaliarComunicacaoEEstrutura(formData);

  const textoTotalNorm = normalizarTexto(
    `${formData.servico} ${formData.etapas
      .map(
        (e) =>
          `${e.etapaServico} ${e.perigos} ${Object.values(e.controles).join(' ')}`
      )
      .join(' ')}`
  );

  // 1. Responsáveis nominais
  let etapasSemResponsavel = 0;
  formData.etapas.forEach((etapa) => {
    const resp = etapa.responsavel?.trim() || '';
    if (!resp || resp.toUpperCase() === 'DEFINIR NOME') {
      etapasSemResponsavel++;
      pendencias.push({
        mensagem: `Definir o nome do irmão responsável na Etapa ${etapa.numero} ("${etapa.etapaServico.slice(0, 42)}...").`,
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

  // 2. Hierarquia de Controles (DC-82)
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
      mensagem: `${etapasApenasEPI} etapa(s) dependem apenas de EPI. Acrescente medidas preventivas (Engenharia ou Administrativo) antes do EPI.`,
      nivel: 'ALTA',
      categoria: 'Hierarquia de Controles (DC-82)',
    });
  } else if (etapasComBarreiraColetiva > 0) {
    pontosPositivos.push(
      'Hierarquia de controles aplicada com medidas preventivas além do EPI.'
    );
  }

  // 3. Estrutura Começo, Meio e Fim + Concisão
  if (comunicacao.possuiComecoMeioFim) {
    pontosPositivos.push(
      'Estrutura passo a passo completa com começo, meio e fim definidos.'
    );
  } else {
    pendencias.push({
      mensagem: comunicacao.parecerEstrutura,
      nivel: 'MEDIA',
      categoria: 'Estrutura Passo a Passo',
    });
  }

  if (!comunicacao.concisaParaImpressao) {
    pendencias.push({
      mensagem:
        'Algumas células estão longas demais e podem deixar a fonte pequena ao imprimir o formulário. Enxugue os textos mantendo a objetividade.',
      nivel: 'MEDIA',
      categoria: 'Concisão e Impressão',
    });
  } else {
    pontosPositivos.push(
      `Textos objetivos e legíveis para impressão (${comunicacao.paginasEstimadas} pág.).`
    );
  }

  // 4. Cabeçalho e Aprovação
  if (!formData.telefonesEmergencia?.trim()) {
    pendencias.push({
      mensagem:
        'Preencher os números de emergência (SAMU 192, Bombeiros 193 e unidade de saúde próxima).',
      nivel: 'CRITICA',
      categoria: 'Emergência',
    });
  } else {
    pontosPositivos.push('Telefones de emergência informados no cabeçalho.');
  }

  if (!formData.revisadoPor?.trim()) {
    pendencias.push({
      mensagem:
        'Preencher o campo "Revisado por" com o nome do Treinador de Manutenção (TM).',
      nivel: 'MEDIA',
      categoria: 'Aprovação',
    });
  } else {
    pontosPositivos.push(`Revisão registrada por ${formData.revisadoPor}.`);
  }

  // 5. Controles específicos das fichas identificadas
  fichasRelacionadas.forEach((ficha) => {
    ficha.esbocosDC80Recomendados.forEach((esb) => esbocosSet.add(esb));

    ficha.controlesCriticos.forEach((c) => {
      const termosBusca = [c.termo, ...(c.sinonimos || [])].map(
        normalizarTexto
      );
      const atendido = termosBusca.some((t) => textoTotalNorm.includes(t));

      if (!atendido) {
        pendencias.push({
          mensagem: `[${ficha.nomeFicha.split('—')[1]?.trim() || ficha.nomeFicha}] ${c.mensagemErro}`,
          nivel: c.nivel,
          categoria: 'Controle Crítico da Ficha',
        });
      }
    });
  });

  // 6. Regras transversais leves (escada / produto químico)
  if (
    ['tinta', 'solvente', 'verniz', 'cloro', 'agua sanitaria', 'hipoclorito'].some(
      (kw) => textoTotalNorm.includes(kw)
    )
  ) {
    esbocosSet.add('D4 — Riscos no manuseio de produtos químicos');
  }

  if (textoTotalNorm.includes('escada')) {
    esbocosSet.add('E1 — Como usar escadas com segurança');
  }

  return {
    fichaPrincipalId: fichaPrincipal?.id || 'GERAL',
    fichaPrincipalNome:
      fichaPrincipal?.nomeFicha || 'Manutenção Geral (DC-85)',
    fichasDetectadas: fichasRelacionadas.map((f) => f.nomeFicha),
    pendencias,
    pontosPositivos,
    esbocosRecomendados: Array.from(esbocosSet),
    comunicacao,
  };
}

function enxugarTextoImpressao(texto: string, limite: number): string {
  const limpo = texto.replace(/\s+/g, ' ').trim();
  if (limpo.length <= limite) return limpo;
  const cortado = limpo.slice(0, limite - 3);
  const ultimoEspaco = cortado.lastIndexOf(' ');
  return (ultimoEspaco > limite * 0.6 ? cortado.slice(0, ultimoEspaco) : cortado) + '...';
}

export function aplicarMelhoriasAutomaticas(
  formData: APRFormData,
  auditoria: ResultadoAuditoriaAPR
): APRFormData {
  const copia: APRFormData = structuredClone(formData);
  const responsavelPadrao =
    copia.encarregado?.trim() || 'Encarregado da Equipe';

  // 1. Garante Começo (Etapa de Preparação) se não existir
  const primeiraNorm = normalizarTexto(copia.etapas[0]?.etapaServico || '');
  const temInicio = [
    'preparar',
    'preparacao',
    'isolar',
    'sinalizar',
    'conferir',
    'desligar',
  ].some((v) => primeiraNorm.includes(v));

  if (!temInicio && copia.etapas.length < 11) {
    copia.etapas.unshift({
      numero: 1,
      etapaServico: 'Preparar o local, isolar a área e conferir ferramentas e EPIs',
      perigos: 'Acesso de pessoas não autorizadas, tropeços e falha em equipamentos.',
      controles: {
        administrativo: 'Isolar e sinalizar a área de trabalho; repassar a APR e esboços DC-80 com a equipe.',
        epi: 'Calçado de segurança, óculos de proteção e luvas adequadas.',
      },
      responsavel: responsavelPadrao,
    });
  }

  // 2. Injeta controles críticos faltantes da ficha principal na etapa de execução
  const ficha = CATALOGO_ALTO_RISCO.find(
    (f) => f.id === auditoria.fichaPrincipalId
  );
  if (ficha && copia.etapas.length > 0) {
    const idxAlvo = copia.etapas.length > 1 ? 1 : 0;
    const textoTotalNorm = normalizarTexto(
      copia.etapas
        .map(
          (e) =>
            `${e.etapaServico} ${e.perigos} ${Object.values(e.controles).join(' ')}`
        )
        .join(' ')
    );

    ficha.controlesCriticos.forEach((c) => {
      const termos = [c.termo, ...(c.sinonimos || [])].map(normalizarTexto);
      const jaTem = termos.some((t) => textoTotalNorm.includes(t));
      if (!jaTem) {
        const atual = copia.etapas[idxAlvo].controles[c.campoDestino] || '';
        copia.etapas[idxAlvo].controles[c.campoDestino] = atual
          ? `${atual} ${c.textoAutoCorrecao}`
          : c.textoAutoCorrecao;
      }
    });
  }

  // 3. Garante Fim (Limpeza e Desmobilização) se não existir
  const ultimaNorm = normalizarTexto(
    copia.etapas[copia.etapas.length - 1]?.etapaServico || ''
  );
  const temFim = [
    'limpeza',
    'organizar',
    'organizacao',
    'desmobilizar',
    'recolher',
    'finalizar',
    'encerrar',
  ].some((v) => ultimaNorm.includes(v));

  if (!temFim && copia.etapas.length < 12) {
    copia.etapas.push({
      numero: copia.etapas.length + 1,
      etapaServico: 'Limpeza, organização do local e desmobilização',
      perigos: 'Queda de materiais, escorregões e ferramentas esquecidas.',
      controles: {
        administrativo: 'Recolher ferramentas, retirar isolamento e conferir organização final do ambiente.',
        epi: 'Calçado de segurança e luvas de proteção.',
      },
      responsavel: responsavelPadrao,
    });
  }

  // 4. Ajusta responsáveis e enxuga textos para manter legibilidade na impressão
  copia.etapas = copia.etapas.map((etapa, index) => {
    const resp =
      !etapa.responsavel?.trim() ||
      etapa.responsavel.toUpperCase() === 'DEFINIR NOME'
        ? responsavelPadrao
        : etapa.responsavel.trim();

    const controlesEnxutos = { ...etapa.controles };
    (Object.keys(controlesEnxutos) as Array<keyof typeof controlesEnxutos>).forEach(
      (k) => {
        if (controlesEnxutos[k]) {
          controlesEnxutos[k] = enxugarTextoImpressao(controlesEnxutos[k]!, 210);
        }
      }
    );

    return {
      ...etapa,
      numero: index + 1,
      etapaServico: enxugarTextoImpressao(etapa.etapaServico, 180),
      perigos: enxugarTextoImpressao(etapa.perigos, 180),
      controles: controlesEnxutos,
      responsavel: resp,
    };
  });

  if (!copia.telefonesEmergencia?.trim()) {
    copia.telefonesEmergencia = 'SAMU 192 | Bombeiros 193 | Polícia 190';
  }

  copia.fichaIdentificadaId = auditoria.fichaPrincipalId;
  copia.esbocosDC80 = Array.from(
    new Set([...copia.esbocosDC80, ...auditoria.esbocosRecomendados])
  );

  return copia;
}

export function auditarAPR(
  descricaoServico: string,
  textoCompletoAPR: string
): {
  fichaDetectada: string | null;
  pendencias: { mensagem: string; nivel: 'CRITICA' | 'ALTA' | 'MEDIA' }[];
  esbocosRecomendados: string[];
} {
  const tudoNorm = normalizarTexto(`${descricaoServico} ${textoCompletoAPR}`);

  const ficha = CATALOGO_ALTO_RISCO.find((f) =>
    [...f.palavrasChaveTitulo, ...f.palavrasChaveCorpo].some((kw) =>
      tudoNorm.includes(normalizarTexto(kw))
    )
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
    const termos = [c.termo, ...(c.sinonimos || [])].map(normalizarTexto);
    if (!termos.some((t) => tudoNorm.includes(t))) {
      pendencias.push({ mensagem: c.mensagemErro, nivel: c.nivel });
    }
  });

  return {
    fichaDetectada: ficha.nomeFicha,
    pendencias,
    esbocosRecomendados: ficha.esbocosDC80Recomendados,
  };
}
