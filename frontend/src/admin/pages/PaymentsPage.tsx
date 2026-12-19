import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Trash2
} from 'lucide-react';
import type { ApiGatewayProvider, GatewayPublicConfig, PaymentEnvironment, RedirectDestinationType } from '../../../../shared/types';
import { apiFetch, ApiError, emitAdminChangePopup } from '../../lib/api';
import { CustomSelect } from '../components/CustomSelect';

export function PaymentsPage() {
  const [config, setConfig] = useState<GatewayPublicConfig | null>(null);
  const [provider, setProvider] = useState<ApiGatewayProvider>('razorpay');
  const [environment, setEnvironment] = useState<PaymentEnvironment>('test');
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<{ ok: boolean; status: string; message: string } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [activating, setActivating] = useState(false);

  // Recent-auth prompt modal if session needs password re-verification
  const [reverifyOpen, setReverifyOpen] = useState(false);
  const [reverifyPassword, setReverifyPassword] = useState('');

  // Div 02 — Redirect state
  const [destType, setDestType] = useState<RedirectDestinationType>('razorpay_link');
  const [buttonText, setButtonText] = useState('Buy Now – ₹99');
  const [redirectUrl, setRedirectUrl] = useState('https://rzp.io/rzp/oXtrwnC');
  const [applyToAll, setApplyToAll] = useState(true);
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [embedGoogleForm, setEmbedGoogleForm] = useState(false);
  const [googleFormNote, setGoogleFormNote] = useState('');
  const [savingRedirect, setSavingRedirect] = useState(false);

  const showToast = (msg: string) => {
    emitAdminChangePopup(msg);
  };

  const loadConfig = async () => {
    const res = await apiFetch<{ config: GatewayPublicConfig }>('/api/payments/admin/config');
    setConfig(res.config);
    setProvider(res.config.apiGateway.activeProvider);
    setEnvironment(res.config.apiGateway[res.config.apiGateway.activeProvider].environment);
    setDestType(res.config.redirectGateway.destinationType);
    setButtonText(res.config.redirectGateway.buttonText);
    setRedirectUrl(res.config.redirectGateway.redirectUrl);
    setApplyToAll(res.config.redirectGateway.applyToAllBuyButtons);
    setOpenInNewTab(res.config.redirectGateway.openInNewTab);
    setEmbedGoogleForm(res.config.redirectGateway.embedGoogleForm);
    setGoogleFormNote(res.config.redirectGateway.googleFormPaymentNote);
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const pasteInto = async (setter: (v: string) => void) => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) {
        setter(txt.trim());
        showToast('Pasted from clipboard');
      }
    } catch {
      showToast('Use Ctrl+V to paste directly into the field');
    }
  };

  const handleVerifyCredentials = async () => {
    setVerifying(true);
    setVerifyMsg(null);
    try {
      const res = await apiFetch<{ verified: boolean; status: string; message: string }>('/api/payments/admin/verify', {
        method: 'POST',
        body: JSON.stringify({ provider, environment, keyId, keySecret, webhookSecret })
      });
      setVerifyMsg({ ok: res.verified, status: res.status, message: res.message });
    } catch (err) {
      setVerifyMsg({
        ok: false,
        status: 'Invalid Credentials',
        message: err instanceof Error ? err.message : 'Verification failed'
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveAndActivateApi = async () => {
    setActivating(true);
    setVerifyMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; status: string; message: string; config: GatewayPublicConfig }>(
        '/api/payments/admin/activate-api',
        {
          method: 'POST',
          body: JSON.stringify({ provider, environment, keyId, keySecret, webhookSecret })
        }
      );
      setConfig(res.config);
      setVerifyMsg({ ok: true, status: res.status, message: res.message });
      setKeySecret('');
      setWebhookSecret('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 428) {
        setReverifyOpen(true);
      } else {
        setVerifyMsg({
          ok: false,
          status: 'Configuration Error',
          message: err instanceof Error ? err.message : 'Activation failed'
        });
      }
    } finally {
      setActivating(false);
    }
  };

  const handleReverifyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/reverify', {
        method: 'POST',
        body: JSON.stringify({ password: reverifyPassword })
      });
      setReverifyOpen(false);
      setReverifyPassword('');
      await handleSaveAndActivateApi();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password verification failed');
    }
  };

  const handleSaveRedirect = async () => {
    setSavingRedirect(true);
    try {
      const res = await apiFetch<{ ok: boolean; config: GatewayPublicConfig; updatedButtonsCount: number }>(
        '/api/payments/admin/save-redirect',
        {
          method: 'POST',
          body: JSON.stringify({
            destinationType: destType,
            buttonText,
            redirectUrl,
            applyToAllBuyButtons: applyToAll,
            openInNewTab,
            embedGoogleForm,
            googleFormPaymentNote: googleFormNote,
            activateMode: true
          })
        }
      );
      setConfig(res.config);
      if (res.config?.redirectGateway?.redirectUrl) {
        setRedirectUrl(res.config.redirectGateway.redirectUrl);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save redirect URL');
    } finally {
      setSavingRedirect(false);
    }
  };

  const switchMode = async (mode: 'api' | 'redirect') => {
    try {
      const res = await apiFetch<{ config: GatewayPublicConfig }>('/api/payments/admin/switch-mode', {
        method: 'POST',
        body: JSON.stringify({ mode, provider })
      });
      setConfig(res.config);
      if (res.config?.redirectGateway?.redirectUrl) {
        setRedirectUrl(res.config.redirectGateway.redirectUrl);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot switch mode yet');
    }
  };

  const activeProviderCfg = config?.apiGateway[provider];
  const savedPublicId =
    provider === 'razorpay'
      ? config?.apiGateway.razorpay.keyIdMasked
      : config?.apiGateway.cashfree.appIdMasked;
  const savedHasSecret =
    provider === 'razorpay'
      ? config?.apiGateway.razorpay.hasKeySecret
      : config?.apiGateway.cashfree.hasSecretKey;
  const isApiMode = config?.activeMode === 'api';
  const isRedirectMode = config?.activeMode === 'redirect';
  const webhookUrl = `${window.location.origin}/api/payments/webhooks/${provider}`;

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold text-[#0F1028]">Payment Gateway</h1>
          <p className="text-sm text-[#64748B]">Choose how your landing page accepts payments.</p>
        </div>

        <div className="flex items-center gap-2 text-xs bg-[#F8F9FC] border border-[#E2E8F0] px-3 py-2 rounded-xl">
          <span className="font-semibold text-[#64748B]">Active Mode:</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#22C55E]/15 text-[#16A34A] font-bold">
            {isApiMode ? `${config?.apiGateway.activeProvider.toUpperCase()} API` : 'Buy Now Redirect'}
          </span>
        </div>
      </div>

      {/* EXACTLY TWO MAIN CONFIGURATION CARDS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* DIV 01 — API KEYS (.env) */}
        <section
          className={`fk-card p-5 sm:p-6 flex flex-col justify-between gap-5 border-2 transition ${
            isApiMode ? 'border-[#8543F8] bg-[#FAF8FF]/40' : 'border-[#E2E8F0]'
          }`}
        >
          <div className="space-y-4">
            {/* Card Header + Radio Mode */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F1028]">01 — API Keys (.env)</h2>
                  <p className="text-xs text-[#64748B]">Direct Razorpay / Cashfree server-side checkout</p>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                <input
                  type="radio"
                  name="checkoutMode"
                  checked={isApiMode}
                  onChange={() => switchMode('api')}
                  className="accent-[#6722DD] w-4 h-4"
                />
                <span>API Mode</span>
                {isApiMode && (
                  <span className="px-2 py-0.5 rounded-full bg-[#22C55E] text-white text-[11px]">Active</span>
                )}
              </label>
            </div>

            {/* Provider Tabs + Environment Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex bg-[#F8F9FC] p-1 rounded-xl border border-[#E2E8F0] text-xs font-semibold">
                {(['razorpay', 'cashfree'] as const).map((gw) => (
                  <button
                    key={gw}
                    type="button"
                    onClick={() => {
                      setProvider(gw);
                      setVerifyMsg(null);
                      if (config) setEnvironment(config.apiGateway[gw].environment);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg capitalize transition ${
                      provider === gw ? 'bg-[#6722DD] text-white shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    {gw}
                  </button>
                ))}
              </div>

              <div className="flex bg-[#F8F9FC] p-1 rounded-xl border border-[#E2E8F0] text-xs font-semibold">
                {(['test', 'live'] as const).map((env) => (
                  <button
                    key={env}
                    type="button"
                    onClick={() => setEnvironment(env)}
                    className={`px-3 py-1.5 rounded-lg capitalize transition ${
                      environment === env
                        ? env === 'live'
                          ? 'bg-[#22C55E] text-white'
                          : 'bg-[#0F1130] text-white'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {env} Mode
                  </button>
                ))}
              </div>
            </div>

            {/* Status Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#6722DD]" />
                <span className="font-medium text-[#0F1028]">Status:</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    activeProviderCfg?.status.includes('Active') || activeProviderCfg?.status === 'Verification Successful'
                      ? 'bg-[#22C55E]/15 text-[#16A34A]'
                      : activeProviderCfg?.status === 'Invalid Credentials' || activeProviderCfg?.status === 'Configuration Error'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {activeProviderCfg?.status || 'Not Configured'}
                </span>
              </div>
              <span className="text-[11px] text-[#64748B] font-medium">Stored securely on the server</span>
            </div>

            {/* Stored Masked Credentials Summary */}
            {savedPublicId && (
              <div className="p-2.5 rounded-xl bg-white border border-[#E2E8F0] text-xs flex flex-wrap items-center justify-between gap-2">
                <span>
                  Saved {provider === 'razorpay' ? 'Key ID' : 'App ID'}:{' '}
                  <code className="font-mono font-semibold text-[#0F1028]">{savedPublicId}</code>
                </span>
                <span className="text-[#16A34A] font-medium">
                  {savedHasSecret ? 'Secret Encrypted ✓' : 'No Secret'}
                </span>
              </div>
            )}

            {/* Credential Inputs */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#0F1028] mb-1">
                  {provider === 'razorpay' ? 'Razorpay Key ID' : 'Cashfree App ID / Client ID'}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={keyId}
                    onChange={(e) => setKeyId(e.target.value)}
                    placeholder={
                      provider === 'razorpay'
                        ? environment === 'test'
                          ? 'rzp_test_xxxxxxxxxxxx'
                          : 'rzp_live_xxxxxxxxxxxx'
                        : 'Cashfree App ID'
                    }
                    className="flex-1 h-10 px-3 rounded-xl border border-[#E2E8F0] font-mono text-xs bg-white focus:outline-none focus:border-[#8543F8]"
                  />
                  <button
                    type="button"
                    onClick={() => pasteInto(setKeyId)}
                    className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] flex items-center gap-1 font-medium"
                    title="Paste from clipboard"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0F1028] mb-1">
                  {provider === 'razorpay' ? 'Razorpay Key Secret' : 'Cashfree Secret Key'}
                </label>
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <input
                      type={showSecret ? 'text' : 'password'}
                      value={keySecret}
                      onChange={(e) => setKeySecret(e.target.value)}
                      placeholder={savedHasSecret ? '•••••••••••••••• (enter new key to rotate)' : 'Paste secret key'}
                      className="w-full h-10 pl-3 pr-9 rounded-xl border border-[#E2E8F0] font-mono text-xs bg-white focus:outline-none focus:border-[#8543F8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => pasteInto(setKeySecret)}
                    className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] flex items-center gap-1 font-medium"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0F1028] mb-1">Webhook Secret (Optional for verify, required for live webhooks)</label>
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  placeholder="Paste webhook secret"
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] font-mono text-xs bg-white focus:outline-none focus:border-[#8543F8]"
                />
              </div>

              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <span className="truncate text-[11px] text-[#64748B]">
                  Webhook URL: <code className="text-[#0F1028]">{webhookUrl}</code>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(webhookUrl);
                    showToast('Webhook URL copied');
                  }}
                  className="text-[#6722DD] font-semibold flex items-center gap-1 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
            </div>

            {verifyMsg && (
              <div
                className={`p-3 rounded-xl text-xs border ${
                  verifyMsg.ok ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#15803D]' : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                <strong>{verifyMsg.status}:</strong> {verifyMsg.message}
              </div>
            )}
          </div>

          {/* Primary Actions for Card 1 */}
          <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleVerifyCredentials}
                disabled={verifying}
                className="h-11 rounded-xl border border-[#6722DD] text-[#6722DD] hover:bg-[#6722DD]/5 text-xs font-semibold transition disabled:opacity-50"
              >
                {verifying ? 'Verifying with Provider...' : 'Verify Credentials'}
              </button>
              <button
                type="button"
                onClick={handleSaveAndActivateApi}
                disabled={activating}
                className="h-11 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {activating ? 'Encrypting & Activating...' : 'Save & Activate'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
              <span>
                {activeProviderCfg?.lastVerifiedAt
                  ? `Last verified: ${new Date(activeProviderCfg.lastVerifiedAt).toLocaleString()}`
                  : 'Never verified yet'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch<{ config: GatewayPublicConfig }>('/api/payments/admin/disable-api', {
                      method: 'POST',
                      body: JSON.stringify({ provider })
                    });
                    setConfig(res.config);
                    showToast(`${provider} disabled`);
                  }}
                  className="hover:text-[#0F1028] font-medium"
                >
                  Disable Gateway
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Remove stored encrypted ${provider} credentials?`)) return;
                    try {
                      const res = await apiFetch<{ config: GatewayPublicConfig }>('/api/payments/admin/remove-credentials', {
                        method: 'POST',
                        body: JSON.stringify({ provider })
                      });
                      setConfig(res.config);
                      showToast('Encrypted credentials removed');
                    } catch (err) {
                      if (err instanceof ApiError && err.status === 428) setReverifyOpen(true);
                    }
                  }}
                  className="text-red-600 hover:underline flex items-center gap-1 font-medium"
                >
                  <Trash2 className="w-3 h-3" /> Clear Keys
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* DIV 02 — BUY NOW REDIRECT */}
        <section
          className={`fk-card p-5 sm:p-6 flex flex-col justify-between gap-5 border-2 transition ${
            isRedirectMode ? 'border-[#22C55E] bg-[#F0FDF4]/25' : 'border-[#E2E8F0]'
          }`}
        >
          <div className="space-y-4">
            {/* Card Header + Redirect Mode Radio */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#16A34A] flex items-center justify-center shrink-0">
                  <Link2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F1028]">02 — Buy Now Redirect</h2>
                  <p className="text-xs text-[#64748B]">Hosted payment links, SuperProfile, Google Form or Custom URL</p>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                <input
                  type="radio"
                  name="checkoutMode"
                  checked={isRedirectMode}
                  onChange={() => switchMode('redirect')}
                  className="accent-[#22C55E] w-4 h-4"
                />
                <span>Redirect Mode</span>
                {isRedirectMode && (
                  <span className="px-2 py-0.5 rounded-full bg-[#22C55E] text-white text-[11px]">Active</span>
                )}
              </label>
            </div>

            {/* Destination Type Selector */}
            <div className="text-xs">
              <label className="block font-semibold text-[#0F1028] mb-1">Destination Type</label>
              <CustomSelect
                value={destType}
                onChange={(v) => setDestType(v as RedirectDestinationType)}
                options={[
                  { value: 'razorpay_link', label: 'Razorpay Payment Page / Payment Link' },
                  { value: 'cashfree_form', label: 'Cashfree Payment Form / Payment Link' },
                  { value: 'superprofile', label: 'SuperProfile Hosted Checkout' },
                  { value: 'google_form', label: 'Google Form (Lead / Enquiry + Redirect)' },
                  { value: 'custom_url', label: 'Custom Payment / Affiliate URL' }
                ]}
              />
            </div>

            {destType === 'google_form' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <div className="font-semibold">Google Form Collection Mode</div>
                <p>
                  Google Forms collects customer details & enquiries only. It does NOT automatically verify payment or unlock paid files.
                </p>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={embedGoogleForm}
                    onChange={(e) => setEmbedGoogleForm(e.target.checked)}
                  />
                  <span>Embed supported Google Form inside checkout modal</span>
                </label>
                <input
                  type="text"
                  value={googleFormNote}
                  onChange={(e) => setGoogleFormNote(e.target.value)}
                  placeholder="Payment instruction note shown above form"
                  className="w-full h-9 px-2.5 rounded-lg border border-amber-300 bg-white"
                />
              </div>
            )}

            {/* Button Text */}
            <div className="text-xs">
              <label className="block font-semibold text-[#0F1028] mb-1">BUTTON TEXT</label>
              <input
                type="text"
                value={buttonText}
                onChange={(e) => setButtonText(e.target.value)}
                placeholder="Buy Now – ₹99"
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              />
            </div>

            {/* Redirect URL + Paste + Copy + Test */}
            <div className="text-xs">
              <label className="block font-semibold text-[#0F1028] mb-1">REDIRECT URL</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  inputMode="url"
                  value={redirectUrl}
                  onChange={(e) => setRedirectUrl(e.target.value)}
                  onBlur={() => {
                    const v = redirectUrl.trim();
                    if (v && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(v) && !v.startsWith('/') && v.includes('.')) {
                      setRedirectUrl(`https://${v}`);
                    }
                  }}
                  placeholder="https://rzp.io/rzp/oXtrwnC or www.google.com"
                  className="flex-1 h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => pasteInto(setRedirectUrl)}
                  className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] font-medium flex items-center gap-1"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(redirectUrl);
                    showToast('Redirect URL copied');
                  }}
                  className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC]"
                  title="Copy URL"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Toggles */}
            <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToAll}
                  onChange={(e) => setApplyToAll(e.target.checked)}
                  className="accent-[#6722DD] w-4 h-4"
                />
                <span>Apply to all buy buttons</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openInNewTab}
                  onChange={(e) => setOpenInNewTab(e.target.checked)}
                  className="accent-[#6722DD] w-4 h-4"
                />
                <span>Open in new tab</span>
              </label>
              <a
                href={redirectUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#6722DD] hover:underline flex items-center gap-1 ml-auto"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Test Redirect
              </a>
            </div>

            {/* Visual Redirect Workflow Illustration + Live Button Preview */}
            <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-[#0F1028]">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0]">Landing Page</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#6722DD]" />
                <span className="px-2.5 py-1 rounded-lg bg-[#22C55E] text-white flex items-center gap-1">
                  <ShoppingBag className="w-3 h-3" /> {buttonText || 'Buy Now'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#6722DD]" />
                <span className="px-2.5 py-1 rounded-lg bg-[#0F1130] text-white">Payment Page</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={handleSaveRedirect}
              disabled={savingRedirect}
              className="w-full h-11 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{savingRedirect ? 'Saving & Applying...' : 'SAVE & APPLY URL'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Recent Authentication Re-verification Modal */}
      {reverifyOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleReverifyPassword} className="bg-white rounded-2xl border border-[#E2E8F0] w-full max-w-sm p-5 space-y-4">
            <h3 className="text-base font-bold">Confirm Owner Password</h3>
            <p className="text-xs text-[#64748B]">
              For your security, changing encrypted payment API credentials requires confirming your password.
            </p>
            <input
              type="password"
              required
              value={reverifyPassword}
              onChange={(e) => setReverifyPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReverifyOpen(false)} className="h-9 px-3 rounded-xl border border-[#E2E8F0] text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-xl bg-[#6722DD] text-white text-xs font-semibold">
                Verify & Continue
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
