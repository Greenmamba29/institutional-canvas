import { useState, type FormEvent } from 'react';
import { ENQUIRY_EMAIL, enquiryMailto, enquiryText, type Enquiry } from './lot';

interface Props {
  value: Enquiry;
  onChange: (next: Enquiry) => void;
}

export function EnquiryForm({ value, onChange }: Props) {
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const set = (patch: Partial<Enquiry>) => {
    onChange({ ...value, ...patch });
    setOpened(false);
    setCopied('no');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    window.location.href = enquiryMailto(value);
    setOpened(true);
  };

  const copy = async () => {
    const { subject, body } = enquiryText(value);
    try {
      await navigator.clipboard.writeText(`To: ${ENQUIRY_EMAIL}\nSubject: ${subject}\n\n${body}`);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-6 sm:grid-cols-2">
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 font-medium">I want to</legend>
        <div className="flex gap-6">
          {(['sell', 'buy'] as const).map((side) => (
            <label key={side} className="flex cursor-pointer items-center gap-2 py-2">
              <input
                type="radio"
                name="side"
                className="h-5 w-5 accent-[hsl(var(--primary))]"
                checked={value.side === side}
                onChange={() => set({ side })}
              />
              {side === 'sell' ? 'Sell a lot' : 'Buy lots'}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="lb-field">
        Company
        <input required autoComplete="organization" maxLength={120} value={value.company} onChange={(e) => set({ company: e.target.value })} />
      </label>
      <label className="lb-field">
        Work email
        <input required type="email" autoComplete="email" maxLength={160} value={value.email} onChange={(e) => set({ email: e.target.value })} />
      </label>
      <label className="lb-field sm:col-span-2">
        {value.side === 'sell' ? 'What are you selling?' : 'What are you looking for?'}
        <textarea
          required
          rows={6}
          maxLength={1500}
          value={value.details}
          onChange={(e) => set({ details: e.target.value })}
          placeholder="Chemistry, quantity, condition and location"
        />
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" className="lb-btn lb-btn-solid">
          Write the email
        </button>
        <p className="text-sm text-muted-foreground">Opens your email app with this filled in. Nothing is stored here.</p>
      </div>
      {opened && (
        <div role="status" className="border-l-4 border-primary pl-4 sm:col-span-2">
          <p>Press send in your email app to finish. If it did not open, copy the message and send it to {ENQUIRY_EMAIL}.</p>
          <button type="button" onClick={copy} className="mt-2 font-semibold underline underline-offset-4">
            {copied === 'yes' ? 'Copied' : 'Copy the message'}
          </button>
          {copied === 'failed' && <p className="mt-1 text-sm">Your browser blocked copying. Select the text above instead.</p>}
        </div>
      )}
    </form>
  );
}
