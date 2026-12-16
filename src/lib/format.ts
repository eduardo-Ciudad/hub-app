const moneyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatMoney(valor: number, options: { sign?: boolean } = {}) {
  const cents = Math.round(valor * 100);
  const abs = Math.abs(cents) / 100;
  const money = moneyFormatter.format(abs).replace(/\u00a0/g, ' ');
  if (!options.sign) return cents < 0 ? `−${money}` : money;
  return `${cents < 0 ? '−' : '+'} ${money}`;
}

export function centsFromDigits(texto: string) {
  const digits = texto.replace(/\D/g, '');
  return digits ? Number.parseInt(digits, 10) : 0;
}

export function toAmount(cents: number) {
  return Number((Math.round(cents) / 100).toFixed(2));
}

export function formatClock(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((part) => String(part).padStart(2, '0')).join(':');
}

export function formatDuration(segundos: number) {
  const minutes = Math.round(segundos / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest}` : `${hours} h`;
}

export function formatDurationLong(segundos: number) {
  const minutes = Math.round(segundos / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export function formatKm(value: number | null) {
  if (value == null) return '—';
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value)} km`;
}

export function formatNumberPtBr(value: number, maximumFractionDigits = 2) {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits }).format(value);
}

export function formatKg(value: number | null, fractionDigits = 2) {
  return value == null ? '—' : `${formatNumberPtBr(value, fractionDigits)} kg`;
}

export function formatForce(value: number | null) {
  return value == null ? '—' : `${formatNumberPtBr(value, 1)} kg`;
}
