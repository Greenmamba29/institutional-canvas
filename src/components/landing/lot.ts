/** Pure helpers behind the lot estimator and the enquiry email on the public site. */

export type Chemistry = 'NMC' | 'NCA' | 'LFP' | 'Not sure';
export type Condition = 'intact' | 'damaged';

export interface LotInput {
  chemistry: Chemistry;
  packs: number;
  nameplateKwh: number;
  stateOfHealth: number;
  condition: Condition;
}

export interface LotEstimate {
  nameplateTotal: number;
  usableTotal: number;
  route: 'reuse' | 'second-life' | 'recycling';
  routeLabel: string;
  routeReason: string;
  format: string;
  shipping: string;
}

const clamp = (n: number, min: number, max: number) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;

export function estimateLot(input: LotInput): LotEstimate {
  const packs = Math.round(clamp(input.packs, 0, 100_000));
  const nameplate = clamp(input.nameplateKwh, 0, 10_000);
  const soh = clamp(input.stateOfHealth, 0, 100);
  const nameplateTotal = packs * nameplate;
  const usableTotal = nameplateTotal * (soh / 100);

  const damaged = input.condition === 'damaged';
  const route: LotEstimate['route'] = damaged || soh < 60 ? 'recycling' : soh < 80 ? 'second-life' : 'reuse';

  const copy = {
    reuse: ['Reuse', 'Enough capacity left to go back into a vehicle or serve as a spare.'],
    'second-life': ['Second life', 'Tired for driving, still useful for stationary storage.'],
    recycling: [
      'Recycling',
      damaged
        ? 'Damaged packs usually go to a recycler, whatever capacity is left.'
        : 'Worth more for its metals than for its remaining capacity.',
    ],
  } as const;

  return {
    nameplateTotal,
    usableTotal,
    route,
    routeLabel: copy[route][0],
    routeReason: copy[route][1],
    format: route === 'recycling' ? 'Live show' : 'Timed auction',
    shipping: damaged
      ? 'Damaged lithium batteries need special packaging and cannot fly.'
      : 'Lithium batteries ship as Class 9 dangerous goods.',
  };
}

export const formatKwh = (kwh: number): string =>
  kwh >= 1000
    ? `${(kwh / 1000).toLocaleString('en-US', { maximumFractionDigits: 2 })} MWh`
    : `${Math.round(kwh).toLocaleString('en-US')} kWh`;

export const ENQUIRY_EMAIL = 'sales@lithiumbuy.com';

export interface Enquiry {
  side: 'sell' | 'buy';
  company: string;
  email: string;
  details: string;
}

export function enquiryText(e: Enquiry): { subject: string; body: string } {
  return {
    subject: `${e.side === 'sell' ? 'Lot to sell' : 'Looking to buy'}: ${e.company.trim()}`,
    body: [`Company: ${e.company.trim()}`, `Reply to: ${e.email.trim()}`, '', e.details.trim()].join('\n'),
  };
}

export function enquiryMailto(e: Enquiry): string {
  const { subject, body } = enquiryText(e);
  return `mailto:${ENQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
