import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { PackScene } from './packScene';
import openPack from '@/assets/landing/pack-graded.webp';

const STEPS = [
  {
    title: 'Open the pack.',
    body: 'Tell us the make, the chemistry, how many you have and where they sit. Photos and test logs help. You keep the goods until they sell.',
  },
  {
    title: 'Check each module.',
    body: 'An independent inspector records the damage class, the serials and the compliance flags. We never grade our own stock, because we never hold any.',
  },
  {
    title: 'Sell on the grade.',
    body: 'Two packs from the same car can age very differently. A grade report shows buyers which cells can work again and which are ready for a recycler.',
  },
];

const LEGEND = [
  ['Reuse', '#1c7a68'],
  ['Second life', '#e0a526'],
  ['Recycling', '#b0541f'],
] as const;

const Legend = () => (
  <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Cell colours">
    {LEGEND.map(([label, color]) => (
      <li key={label} className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-sm" style={{ background: color }} aria-hidden />
        {label}
      </li>
    ))}
    <li className="text-muted-foreground">Example readings, not a real lot</li>
  </ul>
);

const HeroCopy = ({ active = true }: { active?: boolean }) => (
  <>
    <h1 className="lb-display text-[clamp(2.5rem,6vw,5.25rem)]">Know what is left in the battery before you bid.</h1>
    <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-muted-foreground lg:text-xl">
      LithiumBuy is an exchange for used packs, surplus cells and recycled battery material. Every lot gets a grade
      report before it goes on sale.
    </p>
    <div className="mt-7 flex flex-wrap gap-3">
      <a href="#enquire" className="lb-btn lb-btn-solid" tabIndex={active ? 0 : -1}>
        Offer a lot
      </a>
      <a href="#estimate" className="lb-btn lb-btn-line" tabIndex={active ? 0 : -1}>
        Estimate what is left
      </a>
    </div>
  </>
);

function canAnimate() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function PackStory() {
  const wrap = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [animated, setAnimated] = useState(canAnimate);
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!animated || !canvas.current || !wrap.current) return;
    let scene: PackScene | undefined;
    let gone = false;

    const onScroll = () => {
      const el = wrap.current;
      if (!el) return;
      const run = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / run));
      scene?.setProgress(p);
      setStep(Math.round(p * STEPS.length));
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      setAnimated(false);
    };
    const node = canvas.current;
    const sizer = new ResizeObserver(() => scene?.resize());

    import('./packScene')
      .then(({ createPackScene }) => {
        if (gone) return;
        scene = createPackScene(node, () => setReady(true));
        sizer.observe(node);
        onScroll();
      })
      .catch(() => !gone && setAnimated(false));

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    node.addEventListener('webglcontextlost', onLost);
    return () => {
      gone = true;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointer);
      node.removeEventListener('webglcontextlost', onLost);
      sizer.disconnect();
      scene?.dispose();
    };
  }, [animated]);

  if (!animated) {
    return (
      <section className="mx-auto max-w-[84rem] px-5 pb-20 pt-28 sm:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <HeroCopy />
          </div>
          <div>
            <img src={openPack} alt="An opened battery pack with each cell raised and coloured by its state of health" className="w-full" width={1200} height={734} />
            <Legend />
          </div>
        </div>
        <ol className="mt-16 grid gap-10 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.title}>
              <h2 className="lb-display text-2xl">{s.title}</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  const panel = (i: number) =>
    cn(
      'absolute inset-x-0 bottom-0 pb-[max(2rem,env(safe-area-inset-bottom))] transition-opacity duration-300 lg:inset-y-0 lg:flex lg:w-[46%] lg:flex-col lg:justify-center lg:pb-0',
      step === i ? 'opacity-100' : 'pointer-events-none opacity-0',
    );

  return (
    <section ref={wrap} className="relative h-[400svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <canvas
          ref={canvas}
          aria-hidden
          className={cn('absolute inset-0 h-full w-full transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}
        />
        <div className="relative mx-auto h-full max-w-[84rem] px-5 sm:px-8">
          <div className="relative h-full">
            <div className={panel(0)}>
              <HeroCopy active={step === 0} />
            </div>
            {STEPS.map((s, i) => (
              <div key={s.title} className={panel(i + 1)}>
                <h2 className="lb-display text-[clamp(2.25rem,5vw,4.25rem)]">{s.title}</h2>
                <p className="mt-4 max-w-[30rem] text-lg leading-relaxed text-muted-foreground">{s.body}</p>
                {i === 2 && <Legend />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
