import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Loader2, ShieldAlert, Lock, Maximize2, X } from 'lucide-react';
import { auth, db } from '../../firebase/config';
import { buildApiUrl } from '../../utils/apiClient';

interface PrivateReceiptImageProps {
  src?: string;
  alt?: string;
  className?: string;
  enablePreview?: boolean;
}

function isProtectedReceiptRef(value?: string): boolean {
  if (!value) return false;
  if (value.startsWith('/api/payments/proof')) return true;
  try {
    const parsed = new URL(value);
    return parsed.pathname.endsWith('/api/payments/proof');
  } catch {
    return false;
  }
}

/**
 * Authenticated receipt viewer:
 * - For `/api/payments/proof?...` URLs, attaches a Firebase ID Token Bearer header or reads the
 *   restricted Firestore receipt doc (`shops/{shopId}/payment_receipts/{id}` or
 *   `platform_payment_receipts/{id}`) under active security rules.
 * - Supports click-to-preview lightbox inspection and keeps images bounded on narrow screens.
 */
export const PrivateReceiptImage: React.FC<PrivateReceiptImageProps> = ({
  src,
  alt = 'Payment receipt',
  className = 'max-h-64 w-auto max-w-full rounded-xl border border-slate-200 object-contain bg-slate-50',
  enablePreview = true,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (!src) {
      setResolvedSrc('');
      setError(null);
      return;
    }

    if (!isProtectedReceiptRef(src)) {
      setResolvedSrc(src);
      setError(null);
      return;
    }

    const loadPrivateReceipt = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';

        if (token) {
          try {
            const res = await fetch(buildApiUrl(src), {
              headers: { Authorization: `Bearer ${token}` },
            });
            const ct = res.headers.get('content-type') || '';
            if (res.ok && ct.startsWith('image/')) {
              const blob = await res.blob();
              if (!active) return;
              objectUrl = URL.createObjectURL(blob);
              setResolvedSrc(objectUrl);
              setLoading(false);
              return;
            }
          } catch {
            // Fall through to authenticated Firestore direct read for static SPA hosts
          }
        }

        const parsed = new URL(src, window.location.origin);
        const scope = parsed.searchParams.get('scope');
        const shopId = parsed.searchParams.get('shopId');
        const receiptId = parsed.searchParams.get('receiptId');

        if (!receiptId) {
          throw new Error('Invalid private receipt reference.');
        }

        if (scope === 'platform') {
          const snap = await getDoc(doc(db, 'platform_payment_receipts', receiptId));
          if (!snap.exists()) {
            throw new Error('Subscription receipt document not found or access denied.');
          }
          const data = snap.data();
          if (!active) return;
          setResolvedSrc(`data:${data.contentType || 'image/webp'};base64,${data.base64Data}`);
        } else if (shopId) {
          const snap = await getDoc(doc(db, 'shops', shopId, 'payment_receipts', receiptId));
          if (!snap.exists()) {
            throw new Error('Order receipt document not found or access denied.');
          }
          const data = snap.data();
          if (!active) return;
          setResolvedSrc(`data:${data.contentType || 'image/webp'};base64,${data.base64Data}`);
        } else {
          throw new Error('Missing receipt tenant scope.');
        }
      } catch (err: any) {
        if (!active) return;
        setError(err?.message || 'Sign in as authorized merchant/admin to view private receipt.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPrivateReceipt();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewOpen]);

  if (!src) return null;

  if (loading) {
    return (
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 text-xs text-slate-600">
        <Loader2 className="w-4 h-4 animate-spin text-[#065F46] shrink-0" />
        <span className="min-w-0 break-words">Loading protected payment receipt...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 flex items-center gap-2 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700" />
        <span className="min-w-0 break-words">{error}</span>
      </div>
    );
  }

  if (!resolvedSrc) return null;

  return (
    <div className="space-y-1.5 max-w-full">
      {enablePreview ? (
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          aria-label={`Preview ${alt}`}
          className="group relative inline-block max-w-full rounded-xl overflow-hidden text-left focus:outline-hidden focus:ring-2 focus:ring-[#065F46] no-print-border"
        >
          <img src={resolvedSrc} alt={alt} className={`${className} max-w-full`} />
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#065F46] hover:underline no-print">
            <Maximize2 className="w-3 h-3 shrink-0" /> Click receipt to preview full size
          </span>
        </button>
      ) : (
        <img src={resolvedSrc} alt={alt} className={`${className} max-w-full`} />
      )}

      {isProtectedReceiptRef(src) && (
        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 break-words">
          <Lock className="w-3 h-3 shrink-0" /> Protected private receipt (authorized access only)
        </span>
      )}

      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Payment receipt full preview"
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 no-print"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90dvh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="shrink-0 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-900 truncate">{alt}</span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close receipt preview"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-5 bg-slate-50 flex items-center justify-center">
              <img
                src={resolvedSrc}
                alt={alt}
                className="max-w-full max-h-[76dvh] w-auto h-auto object-contain rounded-xl border border-slate-200 bg-white shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
