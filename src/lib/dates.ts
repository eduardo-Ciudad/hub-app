const weekdays = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const weekdaysShort = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const months = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const monthsShort = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

const pad = (n: number) => String(n).padStart(2, '0');
export function todayLocalDate() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
export function currentMonth() {
  return todayLocalDate().slice(0, 7);
}
export function addMonths(mes: string, amount: number) {
  const [year, month] = mes.split('-').map(Number);
  const date = new Date(year, month - 1 + amount, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}
export function formatDateLong(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return `${weekdays[date.getDay()][0].toUpperCase()}${weekdays[date.getDay()].slice(1)}, ${day} de ${months[month - 1]}`;
}
export function formatDateShort(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return `${weekdaysShort[date.getDay()]}, ${day} ${monthsShort[month - 1]}`;
}
export function formatMonth(value: string) {
  const [year, month] = value.split('-').map(Number);
  return `${months[month - 1][0].toUpperCase()}${months[month - 1].slice(1)} de ${year}`;
}
export function formatTime(instant: string) {
  const date = new Date(instant);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
export function weekdayPlural(day: DayOfWeekValue | number) {
  const index =
    typeof day === 'number'
      ? day
      : ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].indexOf(day);
  return `${weekdays[index] ?? 'dia'}s`;
}
type DayOfWeekValue =
  'SUNDAY' | 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY';
