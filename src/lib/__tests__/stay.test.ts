import { describe, expect, it } from 'vitest';
import { plusTwoHours } from '../stay';

describe('plusTwoHours', () => {
  it('adds two hours, wraps past midnight and leaves an empty time empty', () => {
    expect(plusTwoHours('14:30')).toBe('16:30');
    expect(plusTwoHours('23:00')).toBe('01:00');
    expect(plusTwoHours('')).toBe('');
  });
});
