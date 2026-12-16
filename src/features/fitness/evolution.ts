export function monthDays(month: string) {
  const [year, monthNumber] = month.split('-').map(Number);
  const first = new Date(year, monthNumber - 1, 1);
  const count = new Date(year, monthNumber, 0).getDate();
  return { offset: first.getDay(), days: Array.from({ length: count }, (_, index) => index + 1) };
}

export function chartPoints(values: (number | null)[], width: number, height: number) {
  const valid = values.flatMap((value, index) => (value == null ? [] : [{ value, index }]));
  if (!valid.length) return [];
  const min = Math.min(...valid.map((item) => item.value));
  const max = Math.max(...valid.map((item) => item.value));
  const range = max - min || 1;
  const xStep = values.length > 1 ? width / (values.length - 1) : width;
  return valid.map(({ value, index }) => ({
    x: index * xStep,
    y: height - ((value - min) / range) * height,
  }));
}

export function chartSegments(values: (number | null)[], width: number, height: number) {
  const valid = values.flatMap((value, index) => (value == null ? [] : [{ value, index }]));
  const points = chartPoints(values, width, height);
  const segments: string[] = [];
  let path = '';
  points.forEach((point, index) => {
    const previous = valid[index - 1];
    if (index === 0 || previous.index !== valid[index].index - 1) {
      if (path) segments.push(path);
      path = `M ${point.x} ${point.y}`;
    } else {
      path += ` L ${point.x} ${point.y}`;
    }
  });
  if (path) segments.push(path);
  return segments;
}

export function formatMonthShort(month: string) {
  const names = [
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
  return names[Number(month.slice(5, 7)) - 1] ?? month;
}
