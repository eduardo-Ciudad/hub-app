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
