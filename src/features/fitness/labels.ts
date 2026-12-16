import type { Equipamento, GrupoMuscular } from '../../api/types';

export const gruposMusculares: { value: GrupoMuscular; label: string }[] = [
  ['PEITO', 'Peito'],
  ['DORSAIS', 'Dorsais'],
  ['MEIO_COSTAS', 'Meio das costas'],
  ['LOMBAR', 'Lombar'],
  ['OMBROS', 'Ombros'],
  ['TRAPEZIO', 'Trapézio'],
  ['BICEPS', 'Bíceps'],
  ['TRICEPS', 'Tríceps'],
  ['ANTEBRACO', 'Antebraço'],
  ['ABDOMEN', 'Abdômen'],
  ['QUADRICEPS', 'Quadríceps'],
  ['POSTERIOR_COXA', 'Posterior de coxa'],
  ['GLUTEOS', 'Glúteos'],
  ['PANTURRILHA', 'Panturrilha'],
  ['ADUTORES', 'Adutores'],
  ['ABDUTORES', 'Abdutores'],
  ['PESCOCO', 'Pescoço'],
].map(([value, label]) => ({ value: value as GrupoMuscular, label }));

export const equipamentos: { value: Equipamento; label: string }[] = [
  ['BARRA', 'Barra'],
  ['BARRA_W', 'Barra W'],
  ['HALTER', 'Halter'],
  ['CABO', 'Cabo'],
  ['MAQUINA', 'Máquina'],
  ['PESO_CORPORAL', 'Peso corporal'],
  ['KETTLEBELL', 'Kettlebell'],
  ['ELASTICO', 'Elástico'],
  ['MEDICINE_BALL', 'Medicine ball'],
  ['BOLA_SUICA', 'Bola suíça'],
  ['ROLO', 'Rolo'],
  ['OUTRO', 'Outro'],
].map(([value, label]) => ({ value: value as Equipamento, label }));

export const grupoLabel = (value: GrupoMuscular) =>
  gruposMusculares.find((item) => item.value === value)?.label ?? value;
export const equipamentoLabel = (value: Equipamento | null) =>
  value ? (equipamentos.find((item) => item.value === value)?.label ?? value) : 'Sem equipamento';
