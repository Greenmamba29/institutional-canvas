import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { PackStory } from '@/components/landing/PackStory';
import { LotEstimator } from '@/components/landing/LotEstimator';
import { EnquiryForm } from '@/components/landing/EnquiryForm';
import { ENQUIRY_EMAIL, type Enquiry } from '@/components/landing/lot';
import '@/components/landing/landing.css';

const FORMATS = [
  {
    name: 'Live show',
    best: 'Damaged packs, surplus cells and plant equipment that need explaining',
    how: 'A host walks through the grade report while buyers bid in real time.',
  },
  {
    name: 'Timed auction',
    best: 'A steady flow of graded lots',
    how: 'Open for 3 to 7 days. Buyers can set a maximum bid, and you can set a reserve.',
  },
  {
    name: 'Sealed-bid tender',
    best: 'Black mass, lithium salts and full containers',
    how: 'Approved bidders only, in a window of one to three hours. You accept or reject.',
  },
  {
    name: 'Buy now',
    best: 'Standard items you sell again and again',
    how: 'You set the price. Buyers can pay it or make an offer.',
  },
];

const REPORT = [
  ['Chemistry', 'What the cells are made of, so a buyer knows what they can do with them.'],
  ['State of health', 'How much capacity is left. For black mass and salts, a lab assay instead.'],
  ['Damage class', 'Dents, swelling, water or fire exposure, and what that means for shipping.'],
  ['Compliance flags', 'Waste codes, destination limits and any origin papers that are missing.'],
];

const HOLDERS = [
  ['The goods', 'Stay with the seller, or with a storage partner, until they ship.'],
  ['The money', 'Sits with a licensed escrow or bank partner until the buyer accepts the lot.'],
  ['The record', 'LithiumBuy keeps the grade report, the bids and each step of the handover.'],
];

export default function Landing() {
  const { isAuthenticated, signOut } = useAuth();
  const [enquiry, setEnquiry] = useState<Enquiry>({ side: 'sell', company: '', email: '', details: '' });

  const offerLot = (details: string) => {
    setEnquiry((e) => ({ ...e, side: 'sell', details }));
    document.getElementById('enquire')?.scrollIntoView();
  };

  return (
    <div className="lb-public min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-card focus:p-3">
        Skip to content
      </a>
      <header className="fixed inset-x-0 top-0 z-50 bg-background">
        <nav aria-label="Main" className="mx-auto flex h-14 max-w-[84rem] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="lb-display text-xl">
            LithiumBuy
          </Link>
          <div className="flex items-center gap-5 text-[0.95rem] font-medium sm:gap-8">
            <a href="#sell" className="hidden py-3 hover:underline md:block">Ways to sell</a>
            <a href="#report" className="hidden py-3 hover:underline md:block">Grade report</a>
            <a href="#estimate" className="hidden py-3 hover:underline md:block">Estimator</a>
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="py-3 hover:underline">Dashboard</Link>
                <button type="button" onClick={signOut} className="py-3 hover:underline">Sign out</button>
              </>
            ) : (
              <Link to="/auth" className="py-3 hover:underline">Sign in</Link>
            )}
            <a href="#enquire" className="hidden py-3 font-bold text-primary hover:underline sm:block">Contact us</a>
          </div>
        </nav>
      </header>

      <main id="main">
        <PackStory />
        <LotEstimator onUse={offerLot} />

        <section id="sell" className="lb-section">
          <div className="mx-auto max-w-[84rem] px-5 sm:px-8">
            <h2 className="lb-display max-w-[18ch] text-[clamp(2rem,4vw,3.5rem)]">Four ways to sell, picked to fit the lot</h2>
            <dl className="mt-12">
              {FORMATS.map((f) => (
                <div key={f.name} className="grid gap-x-10 gap-y-2 border-t-2 border-foreground py-7 md:grid-cols-[1fr_1.2fr_1.4fr]">
                  <dt className="lb-display text-2xl">{f.name}</dt>
                  <dd className="text-lg font-medium leading-snug">{f.best}</dd>
                  <dd className="text-lg leading-relaxed text-muted-foreground">{f.how}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="report" className="lb-section bg-card">
          <div className="mx-auto grid max-w-[84rem] gap-16 px-5 sm:px-8 lg:grid-cols-2 lg:gap-24">
            <div>
              <h2 className="lb-display text-[clamp(2rem,3.4vw,3rem)]">What a grade report tells you</h2>
              <dl className="mt-9 space-y-7">
                {REPORT.map(([term, text]) => (
                  <div key={term}>
                    <dt className="text-xl font-semibold">{term}</dt>
                    <dd className="mt-1 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h2 className="lb-display text-[clamp(2rem,3.4vw,3rem)]">Who holds what during a sale</h2>
              <dl className="mt-9 space-y-7">
                {HOLDERS.map(([term, text]) => (
                  <div key={term}>
                    <dt className="text-xl font-semibold">{term}</dt>
                    <dd className="mt-1 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section id="enquire" className="lb-section">
          <div className="mx-auto grid max-w-[84rem] gap-12 px-5 sm:px-8 lg:grid-cols-[5fr_6fr] lg:gap-20">
            <div>
              <h2 className="lb-display text-[clamp(2rem,4vw,3.5rem)]">We are lining up the first lots</h2>
              <p className="mt-5 max-w-[32rem] text-lg leading-relaxed text-muted-foreground">
                No public sale has run yet. If you have batteries to move, or you buy them, tell us what you need. Fees are
                agreed in writing before anything is listed.
              </p>
            </div>
            <EnquiryForm value={enquiry} onChange={setEnquiry} />
          </div>
        </section>
      </main>

      <footer className="bg-[hsl(var(--lb-graphite))] text-[hsl(var(--lb-paper))]">
        <div className="mx-auto flex max-w-[84rem] flex-col gap-6 px-5 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div>
            <p className="lb-display text-2xl">LithiumBuy</p>
            <p className="mt-2 text-white/70">An exchange for graded battery lots.</p>
          </div>
          <div className="flex flex-wrap gap-x-7 gap-y-2">
            <a href={`mailto:${ENQUIRY_EMAIL}`} className="py-1 hover:underline">{ENQUIRY_EMAIL}</a>
            <Link to="/auth" className="py-1 hover:underline">Sign in</Link>
            <span className="py-1 text-white/70">© {new Date().getFullYear()} LithiumBuy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
