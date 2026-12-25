import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiFetch } from '../../lib/api';
import { FramekitLogo } from '../components/AdminLayout';
import { ADMIN_BRAND_NAME, adminRoute } from '../adminConfig';

export function LoginPage() {
  const navigate = useNavigate();
  const { admin, refreshAuth } = useAuth();
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [email, setEmail] = useState('rohtjan4@gmail.com');
  const [name, setName] = useState('Rohit Kumar');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRecoveryHelp, setShowRecoveryHelp] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = `${ADMIN_BRAND_NAME} — Login`;
    if (admin) {
      navigate(adminRoute('dashboard'), { replace: true });
      return;
    }
    apiFetch<{ needsOwnerSetup: boolean; ownerEmail: string }>('/api/auth/bootstrap-status')
      .then((res) => {
        setNeedsSetup(res.needsOwnerSetup);
        if (res.ownerEmail) setEmail(res.ownerEmail);
      })
      .catch(() => setNeedsSetup(false));
  }, [admin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (needsSetup) {
        if (password.length < 8) {
          setError('Password must be at least 8 characters.');
          setSubmitting(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        await apiFetch('/api/auth/setup-owner', {
          method: 'POST',
          body: JSON.stringify({ email, name, password })
        });
        await refreshAuth();
        navigate(adminRoute('dashboard'), { replace: true });
        return;
      }

      const res = await apiFetch<{ ok?: boolean; requires2FA?: boolean }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, totpCode: requires2FA ? totpCode : undefined })
      });
      if (res.requires2FA) {
        setRequires2FA(true);
        setSubmitting(false);
        return;
      }
      await refreshAuth();
      navigate(adminRoute('dashboard'), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1130] flex flex-col items-center justify-center p-4">
      <div className="mb-6">
        <FramekitLogo />
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-9 h-9 rounded-xl bg-[#8543F8]/10 text-[#6722DD] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F1028]">
              {needsSetup ? 'Initial Owner Setup' : `${ADMIN_BRAND_NAME} Login`}
            </h1>
            <p className="text-xs text-[#64748B]">
              {needsSetup
                ? `Set your private owner password for ${ADMIN_BRAND_NAME} (no hardcoded default password).`
                : `Sign in with your authorized ${ADMIN_BRAND_NAME} owner or staff credentials.`}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {needsSetup && (
            <div>
              <label className="block text-xs font-semibold text-[#0F1028] mb-1.5">Owner Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#8543F8]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#0F1028] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                readOnly={Boolean(needsSetup)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#E2E8F0] text-sm bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#8543F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F1028] mb-1.5">
              {needsSetup ? 'Create Strong Password (min 8 chars)' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#8543F8]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1028]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div>
              <label className="block text-xs font-semibold text-[#0F1028] mb-1.5">Confirm Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#8543F8]"
              />
            </div>
          )}

          {requires2FA && (
            <div>
              <label className="block text-xs font-semibold text-[#0F1028] mb-1.5">
                Two-Factor Code (6 digits) or Recovery Code
              </label>
              <input
                type="text"
                maxLength={24}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456 or FK-XXXX-XXXX"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] text-sm tracking-widest text-center font-semibold focus:outline-none focus:border-[#8543F8]"
              />
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                Authenticator app lost? Enter one of your saved <span className="font-mono font-semibold">FK-XXXX-XXXX</span> recovery codes.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || needsSetup === null}
            className="w-full h-11 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white font-semibold text-sm transition disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : needsSetup
                ? 'Activate Owner Account & Enter Dashboard'
                : requires2FA
                  ? 'Verify 2FA & Sign In'
                  : 'Sign In to Admin Panel'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          <button
            type="button"
            onClick={() => setShowRecoveryHelp((v) => !v)}
            className="text-[#6722DD] font-medium hover:underline"
          >
            {showRecoveryHelp ? 'Hide Recovery Guide' : 'Forgot Password / Locked Out?'}
          </button>
          <a href="/" className="text-[#6722DD] font-medium hover:underline">
            ← Back to Public Store
          </a>
        </div>

        {showRecoveryHelp && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] text-xs text-[#334155] space-y-2">
            <p className="font-semibold text-[#0F1028]">Admin Account Recovery Steps:</p>
            <ul className="list-disc pl-4 space-y-1 leading-relaxed">
              <li>
                <strong>Too many wrong attempts (429 / Locked):</strong> Wait 15 minutes before trying again (or restart the backend server in local mode).
              </li>
              <li>
                <strong>Lost 2FA / Authenticator app:</strong> Enter any saved <code className="px-1 py-0.5 bg-white rounded border">FK-XXXX-XXXX</code> backup recovery code in the 2FA box.
              </li>
              <li>
                <strong>Forgot Email / Password (Server CLI):</strong> Run{' '}
                <code className="px-1.5 py-0.5 bg-white rounded border font-mono text-[11px]">npm run recover-admin</code>{' '}
                in your project terminal / hosting SSH to view your registered owner email, set a new password, or reset 2FA safely.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
