export type StatsErrorCode =
  | 'EMPTY_INPUT'
  | 'LENGTH_MISMATCH'
  | 'TOO_FEW_POINTS'
  | 'NON_FINITE'
  | 'ZERO_VARIANCE_X'
  | 'ZERO_VARIANCE_Y'
  | 'INVALID_PARAMETER';

export class StatsError extends Error {
  readonly code: StatsErrorCode;

  constructor(code: StatsErrorCode, message: string) {
    super(message);
    this.name = 'StatsError';
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
