import { useState } from 'react';
import { estimateLot, formatKwh, type Chemistry, type Condition, type LotInput } from './lot';

const CHEMISTRIES: Chemistry[] = ['NMC', 'NCA', 'LFP', 'Not sure'];

export function LotEstimator({ onUse }: { onUse: (details: string) => void }) {
  const [packs, setPacks] = useState('20');
  const [kwh, setKwh] = useState('75');
  const [soh, setSoh] = useState(78);
  const [chemistry, setChemistry] = useState<Chemistry>('NMC');
  const [condition, setCondition] = useState<Condition>('intact');

  const input: LotInput = {
    chemistry,
    condition,
    packs: parseFloat(packs),
    nameplateKwh: parseFloat(kwh),
    stateOfHealth: soh,
  };
  const r = estimateLot(input);
  const empty = r.nameplateTotal === 0;

  return (
    <section id="estimate" className="lb-section bg-[hsl(var(--lb-graphite))] text-[hsl(var(--lb-paper))]">
      <div className="mx-auto grid max-w-[84rem] gap-12 px-5 sm:px-8 lg:grid-cols-[5fr_6fr] lg:gap-20">
        <div>
          <h2 className="lb-display text-[clamp(2rem,4vw,3.5rem)]">Estimate what is left in your lot</h2>
          <p className="mt-4 max-w-[32rem] text-lg leading-relaxed text-white/70">
            Enter what you know. The result is arithmetic on your own numbers, so treat it as a starting point until the
            packs are tested.
          </p>

          <div className="mt-9 grid gap-6 sm:grid-cols-2">
            <label className="lb-field">
              Number of packs
              <input inputMode="numeric" type="number" min={0} value={packs} onChange={(e) => setPacks(e.target.value)} />
            </label>
            <label className="lb-field">
              Energy when new, kWh per pack
              <input inputMode="decimal" type="number" min={0} value={kwh} onChange={(e) => setKwh(e.target.value)} />
            </label>
            <label className="lb-field sm:col-span-2">
              <span className="flex justify-between">
                State of health <output className="tabular-nums">{soh}%</output>
              </span>
              <input type="range" min={20} max={100} value={soh} onChange={(e) => setSoh(Number(e.target.value))} />
            </label>
            <label className="lb-field">
              Chemistry
              <select value={chemistry} onChange={(e) => setChemistry(e.target.value as Chemistry)}>
                {CHEMISTRIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="lb-field">
              Condition
              <select value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
                <option value="intact">Intact</option>
                <option value="damaged">Damaged or swollen</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex flex-col justify-end" aria-live="polite">
          <p className="text-white/70">Usable energy left</p>
          <p className="lb-display whitespace-nowrap text-[clamp(3.25rem,7.5vw,6.5rem)] tabular-nums">{empty ? '0 kWh' : formatKwh(r.usableTotal)}</p>
          <div className="mt-3 h-5 w-full bg-white/15" aria-hidden>
            <div
              className="h-full transition-[width] duration-300"
              style={{
                width: empty ? 0 : `${soh}%`,
                background: r.route === 'reuse' ? '#2f9c86' : r.route === 'second-life' ? '#e0a526' : '#c9642a',
              }}
            />
          </div>
          <p className="mt-2 text-white/70">of {formatKwh(r.nameplateTotal)} when new</p>

          <dl className="mt-9 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            <div>
              <dt className="text-white/70">Likely next use</dt>
              <dd className="mt-1 text-xl font-semibold">{r.routeLabel}</dd>
              <dd className="mt-1 text-white/70">{r.routeReason}</dd>
            </div>
            <div>
              <dt className="text-white/70">Suggested way to sell</dt>
              <dd className="mt-1 text-xl font-semibold">{r.format}</dd>
              <dd className="mt-1 text-white/70">{r.shipping}</dd>
            </div>
          </dl>
          <div className="mt-9">
            <button
              type="button"
              className="lb-btn lb-btn-paper"
              disabled={empty}
              onClick={() =>
                onUse(
                  [
                    `${Math.round(input.packs)} ${condition} packs, ${kwh} kWh each when new`,
                    `Chemistry: ${chemistry}`,
                    `State of health: about ${soh}%`,
                    `Estimated usable energy: ${formatKwh(r.usableTotal)}`,
                    'Location: ',
                  ].join('\n'),
                )
              }
            >
              Offer this lot
            </button>
          </div>
          <p className="mt-5 text-sm text-white/60">
            Working bands: 80% and up for reuse, 60 to 79% for second life, below that for recycling. An inspection can
            change the answer.
          </p>
        </div>
      </div>
    </section>
  );
}
