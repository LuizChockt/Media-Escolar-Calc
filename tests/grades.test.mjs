import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAverage, parseDecimal } from '../src/grades.mjs';

test('calculates a simple average with default criteria', () => {
  const result = calculateAverage([8, 7, 9, 6].map((grade) => ({ grade })));
  assert.equal(result.average, 7.5);
  assert.equal(result.status, 'Aprovado');
});
test('calculates a weighted average and accepts decimal comma', () => {
  assert.equal(calculateAverage([{ grade: '8', weight: '2' }, { grade: '5', weight: '1' }]).average, 7);
  assert.equal(calculateAverage([{ grade: '7,5', weight: '0,5' }, { grade: '8,5', weight: '0,5' }]).average, 8);
});
test('equivalent weights use the simple average label', () => {
  const rows = [{ grade: 9, weight: '1,00' }, { grade: 6, weight: 1 }];
  assert.equal(calculateAverage(rows).weighted, false);
  assert.equal(calculateAverage(rows).averageLabel, '7,50');
  rows[1].weight = '1,00000000000000001';
  assert.equal(calculateAverage(rows).weighted, true);
});
test('a rounded display cannot turn a missed cutoff into an apparent pass', () => {
  for (const [grade, expected, status] of [
    ['6,99999', '< 7,00', 'Recuperação'],
    ['6,99999999999999999', '< 7,00', 'Recuperação'],
    ['4,99999', '< 5,00', 'Abaixo da média mínima'],
    ['7', '7,00', 'Aprovado'],
    ['5', '5,00', 'Recuperação'],
    ['6,99994999999999999', '6,9999', 'Recuperação'],
    ['6,99995', '< 7,00', 'Recuperação'],
  ]) {
    const result = calculateAverage([{ grade }]);
    assert.equal(result.averageLabel, expected);
    assert.equal(result.status, status);
  }
});
test('shows the direction of rounding for custom cutoffs and mixed weights', () => {
  const rows = [{ grade: 7, weight: 2 }, { grade: '7,00003' }];
  const result = calculateAverage(rows, { passing: '7,00001' });
  assert.equal(result.averageLabel, '> 7,00');
  assert.equal(result.status, 'Aprovado');
  assert.equal(calculateAverage(rows, { passing: 8, recovery: '7,00001' }).averageLabel, '> 7,00');
});
test('uses exact boundary values without rounding the classification', () => {
  const at = (grade) => calculateAverage([{ grade }]).status;
  assert.equal(at(7), 'Aprovado');
  assert.equal(at(6.999), 'Recuperação');
  assert.equal(at(5), 'Recuperação');
  assert.equal(at(4.999), 'Abaixo da média mínima');
  assert.equal(at(0), 'Abaixo da média mínima');
});
test('identical grades stay at the threshold with decimal weights', () => {
  for (const [grade, status] of [[7, 'Aprovado'], [5, 'Recuperação']]) {
    const rows = [{ grade, weight: '0,1' }, { grade, weight: '0,2' }];
    const result = calculateAverage(rows);
    assert.equal(result.average, grade);
    assert.equal(result.status, status);
  }
});
test('supports configurable criteria', () => {
  assert.equal(calculateAverage([{ grade: 6 }], { passing: 6, recovery: 4 }).status, 'Aprovado');
});
test('keeps distinct decimal cutoffs even when both convert to the same Number', () => {
  const criteria = { recovery: '6,99999999999999999', passing: '7,00000000000000001' };
  const status = (grade) => calculateAverage([{ grade }], criteria).status;
  assert.equal(status('6,99999999999999998'), 'Abaixo da média mínima');
  assert.equal(status(criteria.recovery), 'Recuperação');
  assert.equal(status(7), 'Recuperação');
  assert.equal(status(criteria.passing), 'Aprovado');
});
test('classifies mixed grades at exact decimal cutoffs', () => {
  const rows = [{ grade: '5', weight: '0,1' }, { grade: '8', weight: '0,2' }];
  assert.equal(calculateAverage(rows).average, 7);
  assert.equal(calculateAverage(rows).status, 'Aprovado');
  assert.equal(calculateAverage(rows, { passing: 8, recovery: 7 }).status, 'Recuperação');
  assert.equal(calculateAverage(rows.toReversed()).status, 'Aprovado');
});
test('does not round a grade up to the cutoff', () => {
  const rows = [{ grade: '4,99999999999999999', weight: '0,1' }, { grade: '8', weight: '0,2' }];
  assert.equal(calculateAverage(rows).status, 'Recuperação');
  assert.throws(() => calculateAverage([{ grade: '10,00000000000000001' }]), { field: 'grade-0' });
});
test('accepts numeric weights in scientific notation and preserves tiny means', () => {
  assert.equal(calculateAverage([{ grade: 5, weight: 1e-12 }, { grade: 8, weight: 2e-12 }]).average, 7);
  assert.equal(calculateAverage([{ grade: Number.MIN_VALUE }]).average, Number.MIN_VALUE);
});
test('rejects missing, out-of-range and nonnumeric grades', () => {
  for (const grade of ['', ' ', -1, 11, NaN, Infinity, '1e2', 'texto', '0x10']) {
    assert.throws(() => calculateAverage([{ grade }]), Error, String(grade));
  }
});
test('includes the twelfth assessment and reports errors on its own fields', () => {
  const rows = Array.from({ length: 11 }, () => ({ grade: 6 }));
  const withLast = (last) => calculateAverage([...rows, last]);
  const result = withLast({ grade: 8, weight: 11 });
  assert.equal(result.count, 12);
  assert.equal(result.average, 7);
  assert.equal(result.status, 'Aprovado');
  assert.throws(() => withLast({ grade: '10,1' }), { name: 'GradeError', field: 'grade-11' });
  assert.throws(() => withLast({ grade: 8, weight: 0 }), { name: 'GradeError', field: 'weight-11' });
});
test('rejects zero or negative weights, impossible criteria and invalid row counts', () => {
  for (const weight of [0, -1, '', Infinity]) assert.throws(() => calculateAverage([{ grade: 5, weight }]));
  for (const options of [{ passing: 11 }, { passing: 5, recovery: 5 }, { recovery: -1 }]) {
    assert.throws(() => calculateAverage([{ grade: 5 }], options));
  }
  assert.throws(() => calculateAverage([]));
  assert.throws(() => calculateAverage(Array(13).fill({ grade: 5 })));
});
test('rejects nonfinite arithmetic and malformed decimal values', () => {
  assert.throws(() => calculateAverage([{ grade: 10, weight: Number.MAX_VALUE }, { grade: 10, weight: Number.MAX_VALUE }]));
  const overflowedWeights = [
    { grade: 0, weight: Number.MAX_VALUE },
    { grade: 1, weight: Number.MAX_VALUE },
  ];
  assert.throws(() => calculateAverage(overflowedWeights), /limite numérico/);
  assert.throws(() => parseDecimal('7,5,2'));
  assert.equal(parseDecimal(' 7,5 '), 7.5);
});
