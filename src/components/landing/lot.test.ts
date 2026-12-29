import { describe, expect, it } from 'vitest';
import { enquiryMailto, estimateLot, formatKwh, type LotInput } from './lot';

const base: LotInput = { chemistry: 'NMC', packs: 20, nameplateKwh: 75, stateOfHealth: 80, condition: 'intact' };

describe('estimateLot', () => {
  it('multiplies packs, nameplate energy and state of health', () => {
    const r = estimateLot(base);
    expect(r.nameplateTotal).toBe(1500);
    expect(r.usableTotal).toBe(1200);
  });

  it.each([
    [80, 'reuse'],
    [79, 'second-life'],
    [60, 'second-life'],
    [59, 'recycling'],
  ])('routes an intact lot at %i%% to %s', (stateOfHealth, route) => {
    expect(estimateLot({ ...base, stateOfHealth }).route).toBe(route);
  });

  it('sends damaged lots to recycling whatever their health', () => {
    const r = estimateLot({ ...base, stateOfHealth: 95, condition: 'damaged' });
    expect(r.route).toBe('recycling');
    expect(r.shipping).toMatch(/cannot fly/);
  });

  it('treats blank and out-of-range numbers safely', () => {
    expect(estimateLot({ ...base, packs: NaN }).usableTotal).toBe(0);
    expect(estimateLot({ ...base, packs: -4 }).usableTotal).toBe(0);
    expect(estimateLot({ ...base, stateOfHealth: 400 }).usableTotal).toBe(1500);
  });
});

it('formats kWh and MWh', () => {
  expect(formatKwh(999)).toBe('999 kWh');
  expect(formatKwh(1200)).toBe('1.2 MWh');
});

it('encodes the enquiry so typed text cannot add mail headers', () => {
  const url = enquiryMailto({ side: 'sell', company: 'A&B?cc=x@y.z', email: 'a@b.co', details: 'one\ntwo & three' });
  expect(url.match(/[?&]/g)).toHaveLength(2);
  expect(url).toContain('one%0Atwo%20%26%20three');
});
