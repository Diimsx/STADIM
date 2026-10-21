import { expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { StatsError, type StatsErrorCode } from '../src/lib/stats/errors';

export function expectClose(
  actual: number,
  expected: number,
  relTol = 1e-9,
  absTol = 1e-12,
  msg = '',
): void {
  if (actual === expected) return;
  const diff = Math.abs(actual - expected);
  const tol = Math.max(absTol, relTol * Math.abs(expected));
  if (diff > tol) {
    expect(
      diff <= tol,
      `${msg ? msg + ': ' : ''}expected ${expected} (tol=${tol}), got ${actual} (diff=${diff})`,
    ).toBe(true);
  }
}

export function expectStatsError(fn: () => void, code: StatsErrorCode): void {
  let thrown: unknown;
  try {
    fn();
  } catch (e) {
    thrown = e;
  }
  expect(thrown).toBeInstanceOf(StatsError);
  expect((thrown as StatsError).code).toBe(code);
}

export function loadFixture(name: string): any {
  const filePath = path.join(__dirname, 'fixtures', name);
  const content = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(content);
}
