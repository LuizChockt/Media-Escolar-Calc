export class GradeError extends Error {
  constructor(message, field) { super(message); this.name = 'GradeError'; this.field = field; }
}

export function parseDecimal(value, label = 'Valor', field) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const text = String(value ?? '').trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(text)) {
    throw new GradeError(`${label}: digita um número válido, como 7,5.`, field);
  }
  const result = Number(text.replace(',', '.'));
  if (!Number.isFinite(result)) throw new GradeError(`${label}: valor fora do limite numérico.`, field);
  return result;
}

// Put validated decimals on one integer scale. Numeric callers may supply
// values whose string representation uses an exponent, such as 1e-7.
function commonScale(values) {
  const parts = values.map((value) => {
    const [mantissa, exponent = '0'] = String(value).trim().replace(',', '.').toLowerCase().split('e');
    const [whole, fraction = ''] = mantissa.split('.');
    return { digits: BigInt(whole + fraction), power: Number(exponent) - fraction.length };
  });
  const base = Math.min(...parts.map((part) => part.power));
  return parts.map(({ digits, power }) => digits * 10n ** BigInt(power - base));
}

function averageAsNumber(sum, divisor) {
  // Keep extra significant digits for the single conversion to a display number.
  // Converting the two integers separately could overflow even for a mean below 10.
  const places = 20 + Math.max(0, divisor.toString().length - sum.toString().length);
  const digits = sum * 10n ** BigInt(places) / divisor;
  return Number(`${digits}e-${places}`);
}

export function calculateAverage(rows, options = {}) {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 12) {
    throw new GradeError('Usa entre 1 e 12 avaliações.');
  }
  const passing = parseDecimal(options.passing ?? 7, 'Média para aprovação', 'passing');
  const recovery = parseDecimal(options.recovery ?? 5, 'Média para recuperação', 'recovery');
  let total = 0;
  let weights = 0;
  const grades = [];
  const rawWeights = [];
  rows.forEach((row, index) => {
    const grade = parseDecimal(row.grade, `Nota ${index + 1}`, `grade-${index}`);
    const weight = parseDecimal(row.weight ?? 1, `Peso ${index + 1}`, `weight-${index}`);
    if (weight <= 0) throw new GradeError(`Peso ${index + 1}: usa um valor maior que zero.`, `weight-${index}`);
    total += grade * weight;
    weights += weight;
    grades.push(row.grade);
    rawWeights.push(row.weight ?? 1);
  });
  if (!Number.isFinite(total) || !Number.isFinite(weights)) {
    throw new GradeError('Os pesos excedem o limite numérico.');
  }
  const [unit, passMark, recoveryMark, ...marks] = commonScale([
    1, options.passing ?? 7, options.recovery ?? 5, ...grades,
  ]);
  if (passMark <= 0n || passMark > 10n * unit) {
    throw new GradeError('A média para aprovação deve ser maior que zero e no máximo 10.', 'passing');
  }
  if (recoveryMark < 0n || recoveryMark >= passMark) {
    throw new GradeError('A recuperação deve ser pelo menos zero e abaixo da aprovação.', 'recovery');
  }
  const invalidGrade = marks.findIndex((mark) => mark < 0n || mark > 10n * unit);
  if (invalidGrade !== -1) {
    throw new GradeError(`Nota ${invalidGrade + 1}: usa um valor entre 0 e 10.`, `grade-${invalidGrade}`);
  }
  const exactWeights = commonScale(rawWeights);
  const weightSum = exactWeights.reduce((sum, weight) => sum + weight, 0n);
  const weightedSum = marks.reduce((sum, mark, i) => sum + mark * exactWeights[i], 0n);
  const status = weightedSum >= passMark * weightSum ? 'Aprovado'
    : weightedSum >= recoveryMark * weightSum ? 'Recuperação' : 'Abaixo da média mínima';
  const average = averageAsNumber(weightedSum, unit * weightSum);
  return { average, status, passing, recovery, count: rows.length };
}
