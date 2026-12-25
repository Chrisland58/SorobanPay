'use client';

import { useState } from 'react';

export interface SupportBundleReviewProps {
  routeName: string;
  correlationId: string;
  digest?: string;
}

/** A deliberately small, allowlisted diagnostic payload. Never include wallet or account state. */
export function buildSupportBundle({ routeName, correlationId, digest }: SupportBundleReviewProps) {
  return {
    format: 'sorobanpay-support-v1',
    route: routeName.slice(0, 80),
    referenceId: correlationId.slice(0, 80),
    ...(digest ? { frameworkDigest: digest.slice(0, 80) } : {}),
    capturedAt: new Date().toISOString(),
  };
}

export function SupportBundleReview(props: SupportBundleReviewProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const bundle = buildSupportBundle(props);
  const serialized = JSON.stringify(bundle, null, 2);

  async function copyBundle() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(serialized);
      setStatus('Support bundle copied. Review it before sharing.');
    } catch {
      setStatus('Could not copy the bundle. Check clipboard permissions and try again.');
    }
  }

  return (
    <section className="mt-4">
      <button type="button" onClick={() => { setStatus(''); setOpen(true); }}
        className="text-sm underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-haspopup="dialog">
        Review support bundle
      </button>
      {open && <div role="dialog" aria-modal="true" aria-labelledby="support-bundle-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <div className="w-full max-w-xl rounded-xl border border-slate-600 bg-slate-900 p-5 text-white shadow-xl">
          <h2 id="support-bundle-title" className="text-lg font-semibold">Review support bundle</h2>
          <p className="mt-2 text-sm text-slate-300">Only the fields below will be copied. Wallet addresses, account data, error messages, stack traces, and credentials are excluded.</p>
          <ul className="my-3 list-disc pl-5 text-sm text-slate-300">
            <li>Route name</li><li>Error reference ID</li><li>Framework digest, when available</li><li>Capture time</li>
          </ul>
          <pre className="max-h-48 overflow-auto rounded bg-slate-950 p-3 text-xs" aria-label="Support bundle contents">{serialized}</pre>
          <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-emerald-300">{status}</p>
          <div className="mt-3 flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className="rounded border border-slate-500 px-4 py-2">Cancel</button>
            <button type="button" onClick={copyBundle} className="rounded bg-blue-600 px-4 py-2 font-medium">Copy reviewed bundle</button>
          </div>
        </div>
      </div>}
    </section>
  );
}
