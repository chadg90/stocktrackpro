'use client';

import { useEffect, useState } from 'react';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { firebaseApp, firebaseDb } from '@/lib/firebase';
import AuthenticatedImage from '@/app/dashboard/components/AuthenticatedImage';

type Props = {
  companyId: string;
  /** When true, show for managers / admins who can edit branding. */
  canEdit: boolean;
};

/**
 * Upload / preview the client logo used on Road Movement Order PDF headers.
 * Stored at company-branding/{companyId}/rmo-logo.* and companies.rmo_logo_path.
 */
export default function RmoCompanyLogoCard({ companyId, canEdit }: Props) {
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseDb || !companyId) return;
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(firebaseDb!, 'companies', companyId));
        if (cancelled || !snap.exists()) return;
        const path = String(snap.data()?.rmo_logo_path || '').trim();
        setLogoPath(path || null);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  const onFile = async (file: File | null) => {
    if (!file || !canEdit || !firebaseDb || !firebaseApp) return;
    const okType = /^image\/(png|jpeg|jpg|webp)$/i.test(file.type);
    if (!okType) {
      setError('Use a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Logo must be under 5 MB.');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const ext =
        file.type.includes('png') ? 'png' : file.type.includes('webp') ? 'webp' : 'jpg';
      const path = `company-branding/${companyId}/rmo-logo.${ext}`;
      const storage = getStorage(firebaseApp);
      await uploadBytes(ref(storage, path), file, { contentType: file.type });
      // Touch download URL so rules/path are valid before doc write
      await getDownloadURL(ref(storage, path));
      await updateDoc(doc(firebaseDb, 'companies', companyId), {
        rmo_logo_path: path,
        rmo_logo_updated_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      setLogoPath(path);
      setMessage('Logo saved for PDFs.');
    } catch (e) {
      console.error(e);
      setError('Could not upload logo.');
    } finally {
      setBusy(false);
    }
  };

  const clearLogo = async () => {
    if (!canEdit || !firebaseDb) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await updateDoc(doc(firebaseDb, 'companies', companyId), {
        rmo_logo_path: null,
        rmo_logo_updated_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      setLogoPath(null);
      setMessage('Logo removed.');
    } catch (e) {
      console.error(e);
      setError('Could not remove logo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 sm:px-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 px-2">
            {logoPath ? (
              <AuthenticatedImage
                src={logoPath}
                alt="PDF logo"
                className="max-h-9 max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">No logo</span>
            )}
          </div>
          <p className="text-sm font-medium text-slate-800">Upload logo for PDF</p>
        </div>
        {canEdit ? (
          <div className="flex shrink-0 items-center gap-3">
            <label className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-blue-500 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600">
              {busy ? 'Saving…' : logoPath ? 'Replace' : 'Upload'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                disabled={busy}
                onChange={(e) => onFile(e.target.files?.[0] || null)}
              />
            </label>
            {logoPath ? (
              <button
                type="button"
                disabled={busy}
                onClick={clearLogo}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Remove
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {message ? <p className="mt-2 text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
