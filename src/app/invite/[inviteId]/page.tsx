'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { httpsCallable } from 'firebase/functions';
import { signOut } from 'firebase/auth';
import { firebaseAuth, firebaseFunctions } from '@/lib/firebase';
import { APP_STORE_URL, SUPPORT_EMAIL } from '@/lib/brand';

type InvitePreview = {
  valid: boolean;
  companyName?: string;
  role?: string | null;
  inviteeName?: string | null;
  /** @deprecated Stage 2 preview no longer returns email */
  email?: string | null;
  status?: string;
  expiresAt?: string | null;
};

function androidInviteMailto(opts: { email?: string | null; companyName?: string }) {
  const subject = 'Android app invite request — Fleet Track PRO';
  const lines = [
    'Hi Fleet Track PRO team,',
    '',
    'Please add me to the Android (Google Play) testing / invite list.',
    '',
    opts.email ? `Account email: ${opts.email}` : null,
    opts.companyName ? `Company: ${opts.companyName}` : null,
    '',
    'Thanks,',
  ].filter(Boolean);
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

export default function InviteAcceptPage() {
  const params = useParams<{ inviteId: string }>();
  const inviteId = useMemo(() => params?.inviteId || '', [params?.inviteId]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [signedUpEmail, setSignedUpEmail] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const loadInvite = async () => {
      if (!firebaseFunctions || !inviteId) {
        setError('Invite link is invalid.');
        setLoading(false);
        return;
      }

      try {
        const getInvitePreview = httpsCallable(firebaseFunctions, 'getInvitePreview');
        const result = await getInvitePreview({ inviteId });
        const preview = result.data as InvitePreview;
        setInvite(preview);
        if (!preview.valid) {
          if (preview.status === 'accepted') {
            setError(
              'This invite was already used to set up an account. Open the Fleet Track PRO app and sign in with the same email from your invite. If you are unsure of the password, use Forgot password on the login screen. A new invite cannot replace an existing account.'
            );
          } else {
            setError('This invite is no longer valid. Please ask your manager for a new invite.');
          }
        }
      } catch (err) {
        console.error('Error loading invite preview:', err);
        setError('Unable to load this invite. Please request a new invite link.');
      } finally {
        setLoading(false);
      }
    };

    loadInvite();
  }, [inviteId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ua = window.navigator.userAgent || '';
    setIsMobile(/iPhone|iPad|iPod|Android/i.test(ua));
  }, []);

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseFunctions || !inviteId) return;

    if (password.length < 12) {
      setError('Password must be at least 12 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      // Invite signup must be unauthenticated. A dashboard session on this browser
      // otherwise attaches the wrong user token and the callable returns 403.
      if (firebaseAuth?.currentUser) {
        await signOut(firebaseAuth);
      }

      const acceptInvite = httpsCallable(firebaseFunctions, 'acceptInvite');
      const result = await acceptInvite({
        inviteId,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        password,
      });
      const payload = result.data as { success?: boolean; email?: string };
      setSignedUpEmail((payload?.email || '').trim() || null);
      setAccepted(true);
    } catch (err: any) {
      console.error('Invite acceptance failed:', err);
      const code = String(err?.code || '');
      const message = String(err?.message || '');
      if (code.includes('already-exists')) {
        setError('An account already exists for this email. Please sign in on the app.');
      } else if (code.includes('failed-precondition')) {
        setError(
          'This invite is no longer valid (expired, cancelled, or already used). If you already submitted this form once, sign in on the app with that password or use Forgot password. Otherwise ask your manager for a new invite.'
        );
      } else if (code.includes('permission-denied')) {
        setError(
          'Could not accept this invite while another account is signed in on this browser. Close other Fleet Track PRO tabs, then try again.'
        );
      } else if (message.toLowerCase().includes('password must be at least')) {
        setError('Password must be at least 12 characters.');
      } else if (message.toLowerCase().includes('missing required metadata')) {
        setError('This invite is missing setup data. Please ask your manager to send a new invite.');
      } else {
        setError('Could not accept this invite. Please ask your manager to resend it.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="marketing-shell flex items-center justify-center p-6">
        <p className="text-slate-600">Loading invite...</p>
      </main>
    );
  }

  if (accepted) {
    return (
      <main className="marketing-shell flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-lg shadow-slate-200/70">
          <div className="flex flex-col items-center text-center mb-6">
            <div
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200"
              aria-hidden
            >
              <svg className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mb-2">You have successfully signed up</h1>
            <p className="text-slate-600 text-sm sm:text-base max-w-md">
              Your Fleet Track PRO account is ready. Open the app on your phone and sign in with the email and password you
              just created.
            </p>
          </div>

          {signedUpEmail && (
            <div className="mb-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left">
              <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Sign in with this email</p>
              <p className="text-slate-900 font-medium break-all">{signedUpEmail}</p>
            </div>
          )}

          <ol className="text-sm text-slate-600 space-y-3 mb-6 list-decimal list-inside text-left">
            <li>
              <span className="text-slate-800">Get the app</span> — iPhone app on the App Store, Android app available by
              invite.
            </li>
            <li>
              <span className="text-slate-800">Open Fleet Track PRO</span> and choose sign in (not create account).
            </li>
            <li>
              <span className="text-slate-800">Enter your email and password</span> from this page. Use Forgot password in the
              app if you need to reset it later.
            </li>
          </ol>

          <div className="space-y-3">
            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 text-center transition-colors"
            >
              Open App Store — Fleet Track PRO
            </a>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-left space-y-3">
              <div>
                <p className="text-sm text-slate-700 font-medium">Android app available by invite</p>
                <p className="text-sm text-slate-500 mt-1">
                  Android? Email{' '}
                  <a
                    href={androidInviteMailto({
                      email: signedUpEmail || invite?.email,
                      companyName: invite?.companyName,
                    })}
                    className="underline underline-offset-2 text-[var(--brand-blue)]"
                  >
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  and we&apos;ll send you an invite.
                </p>
              </div>
              <a
                href={androidInviteMailto({
                  email: signedUpEmail || invite?.email,
                  companyName: invite?.companyName,
                })}
                className="block w-full rounded-lg border border-slate-300 bg-white hover:border-blue-400 text-slate-900 font-medium py-2.5 px-4 text-center transition-colors"
              >
                Request Android invite
              </a>
            </div>
            <Link
              href="/"
              className="block w-full rounded-lg border border-slate-300 text-slate-700 hover:text-slate-900 hover:border-slate-400 py-3 px-4 text-center transition-colors"
            >
              Continue to website
            </Link>
            {isMobile && (
              <p className="text-xs text-slate-500 text-center">
                Tip: after installing, return here if you need your sign-in email again, or use Continue to website when you are
                done.
              </p>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="marketing-shell flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg shadow-slate-200/70">
        <h1 className="text-2xl font-semibold text-slate-900 mb-2">Accept Invitation</h1>
        <p className="text-slate-600 mb-6">
          You were invited to join{' '}
          <span className="font-semibold text-slate-900">{invite?.companyName || 'Fleet Track PRO'}</span>
          {invite?.role ? ` as ${invite.role}` : ''}. Set your password to continue.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleAcceptInvite} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-lg bg-white border border-slate-300 px-3 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 outline-none"
            />
            <input
              type="text"
              placeholder="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-lg bg-white border border-slate-300 px-3 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 outline-none"
            />
          </div>
          <input
            type="password"
            placeholder="Create password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg bg-white border border-slate-300 px-3 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 outline-none"
            required
            minLength={12}
          />
          <input
            type="password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-lg bg-white border border-slate-300 px-3 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 outline-none"
            required
            minLength={12}
          />
          <p className="text-xs text-slate-500">Password must be at least 12 characters.</p>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 transition-colors disabled:opacity-60"
          >
            {submitting ? 'Setting up account...' : 'Set Password & Continue'}
          </button>
        </form>
      </div>
    </main>
  );
}
