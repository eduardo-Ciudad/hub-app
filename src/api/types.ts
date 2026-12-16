export type UUID = string;
export type LocalDate = string;
export type Instant = string;
export type LocalTime = string;
export type DayOfWeek =
  'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type Categoria = 'FITNESS' | 'ESTUDO' | 'LEMBRETE' | 'OUTRO';
export type TipoTransacao = 'ENTRADA' | 'SAIDA';
export type TipoSessao = 'CORRIDA' | 'ACADEMIA' | 'OUTRO_TREINO' | 'ESTUDO';
export type Modulo = 'FITNESS' | 'ESTUDO';

export type GrupoMuscular =
  | 'PEITO'
  | 'DORSAIS'
  | 'MEIO_COSTAS'
  | 'LOMBAR'
  | 'OMBROS'
  | 'TRAPEZIO'
  | 'BICEPS'
  | 'TRICEPS'
  | 'ANTEBRACO'
  | 'ABDOMEN'
  | 'QUADRICEPS'
  | 'POSTERIOR_COXA'
  | 'GLUTEOS'
  | 'PANTURRILHA'
  | 'ADUTORES'
  | 'ABDUTORES'
  | 'PESCOCO';

export type Equipamento =
  | 'BARRA'
  | 'BARRA_W'
  | 'HALTER'
  | 'CABO'
  | 'MAQUINA'
  | 'PESO_CORPORAL'
  | 'KETTLEBELL'
  | 'ELASTICO'
  | 'MEDICINE_BALL'
  | 'BOLA_SUICA'
  | 'ROLO'
  | 'OUTRO';

export type Exercicio = {
  id: UUID;
  nome: string;
  nomeOriginal: string;
  grupoMuscular: GrupoMuscular;
  equipamento: Equipamento | null;
  categoria: string;
  imagens: string[];
  instrucoes: string[];
  proprio: boolean;
};

export type ExercicioResumo = {
  id: UUID;
  nome: string;
  grupoMuscular: GrupoMuscular;
  equipamento: Equipamento | null;
  imagem: string | null;
  ativo: boolean;
};

export type ExerciciosPage = {
  itens: Exercicio[];
  pagina: number;
  tamanho: number;
  total: number;
};

export type FichaResumo = {
  id: UUID;
  letra: string;
  titulo: string;
  descricao: string | null;
  quantidadeExercicios: number;
  gruposMusculares: GrupoMuscular[];
};

export type Ficha = {
  id: UUID;
  letra: string;
  titulo: string;
  descricao: string | null;
  exercicios: ExercicioResumo[];
};

export type ExercicioRequest = {
  nome: string;
  grupoMuscular: GrupoMuscular;
  equipamento?: Equipamento | null;
};

export type FichaRequest = {
  letra: string;
  titulo: string;
  descricao?: string;
  exercicioIds: UUID[];
};

export type UltimoTreino = {
  fichaId: UUID;
  exercicios: {
    id: UUID;
    nome: string;
    grupoMuscular: GrupoMuscular;
    imagem: string | null;
    ultimaVez: Instant | null;
    series: { numero: number; repeticoes: number; cargaKg: number | null }[];
  }[];
};

export type TreinoSerie = {
  repeticoes: number | string;
  cargaKg: number | string | null;
  feita: boolean;
};
export type TreinoEmAndamentoExercicio = {
  id: UUID;
  nome: string;
  grupoMuscular: GrupoMuscular;
  imagem: string | null;
  ultimaVez?: Instant | null;
  series: TreinoSerie[];
};
export type TreinoEmAndamento = {
  id: UUID;
  fichaId?: UUID;
  titulo: string;
  inicio: Instant;
  pausas: { inicio: Instant; fim?: Instant }[];
  status: 'running' | 'paused';
  exercicios: TreinoEmAndamentoExercicio[];
};
export type TreinoSessaoRequest = {
  id: UUID;
  fichaId?: UUID;
  compromissoId?: UUID;
  inicio: Instant;
  fim: Instant;
  duracaoSegundos: number;
  observacao?: string;
  exercicios: { exercicioId: UUID; series: { repeticoes: number; cargaKg?: number }[] }[];
};
export type TreinoRealizado = {
  sessaoId: UUID;
  fichaId?: UUID;
  fichaLetra?: string;
  fichaTitulo?: string;
  titulo: string;
  inicio: Instant;
  fim: Instant;
  duracaoSegundos: number;
  observacao?: string | null;
  volumeKg: number;
  exercicios: {
    id: UUID;
    nome: string;
    grupoMuscular: GrupoMuscular;
    imagem: string | null;
    volumeKg: number;
    series: { repeticoes: number; cargaKg: number | null }[];
  }[];
};

export type TreinoResumo = {
  mes: string;
  treinos: number;
  duracaoTotalSegundos: number;
  series: number;
  volumeKg: number;
  comparacao: { treinos: number; volumeKg: number };
  diasComTreino: string[];
  porGrupo: { grupoMuscular: GrupoMuscular; series: number; volumeKg: number }[];
  exercicios: {
    id: UUID;
    nome: string;
    grupoMuscular: GrupoMuscular;
    imagem: string | null;
    vezes: number;
    cargaMaximaKg: number | null;
    forcaEstimadaKg: number | null;
    variacaoForcaKg: number | null;
    recorde: boolean;
  }[];
  recordes: { id: UUID; nome: string; forcaEstimadaKg: number; anteriorKg: number }[];
};

export type ExercicioEvolucao = {
  id: UUID;
  nome: string;
  grupoMuscular: GrupoMuscular;
  meses: {
    mes: string;
    vezes: number;
    cargaMaximaKg: number | null;
    forcaEstimadaKg: number | null;
    volumeKg: number;
  }[];
};

export type TokensResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
};

export type LoginRequest = { email: string; senha: string };
export type RefreshRequest = { refreshToken: string };
export type LogoutRequest = { refreshToken: string };

export type UserProfile = { id: UUID; nome: string; email: string };

export type ProblemDetail = {
  status: number;
  detail: string;
  title?: string;
  campos?: Record<string, string>;
};

export type FeedResponse = {
  saudacao: string;
  nome: string;
  data: LocalDate;
  diaDaSemana: DayOfWeek;
  progresso: { concluidos: number; total: number };
  compromissos: {
    id: UUID;
    titulo: string;
    categoria: Categoria;
    horario: LocalTime | null;
    concluido: boolean;
  }[];
  refeicoes: {
    id: UUID;
    nome: string;
    horario: LocalTime | null;
    comeu: boolean;
  }[];
  atividadeDoDia: {
    sessoes: number;
    minutosFitness: number;
    minutosEstudo: number;
  };
  financeiro: {
    saldo: number;
    entradasDoMes: number;
    saidasDoMes: number;
  };
};

export type CompromissoRequest = {
  titulo: string;
  categoria: Categoria;
  dias: DayOfWeek[];
  horario?: LocalTime | null;
  notificar: boolean;
};
export type CompromissoResponse = CompromissoRequest & {
  id: UUID;
  horario: LocalTime | null;
  ativo: boolean;
};
export type ConclusaoRequest = { data: LocalDate };

export type RefeicaoRequest = { nome: string; horario?: LocalTime | null };
export type RefeicaoResponse = RefeicaoRequest & {
  id: UUID;
  horario: LocalTime | null;
  ativa: boolean;
};
export type RegistroRefeicaoRequest = { data: LocalDate };

export type SaldoResponse = { saldo: number };
export type ResumoFinanceiro = {
  mes: string;
  entradas: number;
  saidas: number;
  saldo: number;
  quantidade: number;
};
export type Transacao = {
  id?: UUID;
  tipo: TipoTransacao;
  valor: number;
  descricao: string;
  data: LocalDate;
};

export type TransacaoResponse = {
  id: UUID;
  tipo: TipoTransacao;
  valor: number;
  descricao: string;
  data: LocalDate;
};
export type TransacaoRequest = Omit<TransacaoResponse, 'id'>;

export type SessaoRequest = {
  compromissoId: UUID | null;
  tipo: TipoSessao;
  modulo: Modulo;
  titulo: string | null;
  inicio: Instant;
  fim: Instant;
  duracaoSegundos: number;
  distanciaKm: number | null;
  observacao: string | null;
};
export type SessaoResponse = SessaoRequest & { id: UUID };
export type ResumoSessoes = {
  mes: string;
  modulo: Modulo;
  quantidade: number;
  segundos: number;
  porTipo: { tipo: TipoSessao; quantidade: number; segundos: number; distanciaKm: number | null }[];
};
