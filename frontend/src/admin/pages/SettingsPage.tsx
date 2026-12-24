import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Link2,
  Lock,
  Monitor,
  MonitorSmartphone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Share2,
  Shield,
  Smartphone,
  Trash2,
  Upload,
  User,
  UserPlus,
  Volume2,
  Wrench,
  X,
  Zap
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiFetch, emitAdminChangePopup } from '../../lib/api';
import { exportToCsv, exportToExcel, exportToPrintPdf } from '../../lib/exportUtils';
import { CustomSelect } from '../components/CustomSelect';
import { ADMIN_BASE_PATH, ADMIN_LOGIN_PATH } from '../adminConfig';

interface CustomSocialLink {
  id: string;
  platform: string;
  url: string;
  enabled: boolean;
}

interface RedirectRule {
  id: string;
  from: string;
  to: string;
  type: '301' | '302';
}

type SettingsTab =
  | 'general'
  | 'domain'
  | 'social'
  | 'seo'
  | 'notifications'
  | 'security'
  | 'health'
  | 'profile'
  | 'thankyou'
  | 'backups';

export function SettingsPage() {
  const { admin, refreshAuth } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as SettingsTab) || 'general';
  const [tab, setTabState] = useState<SettingsTab>(
    ['general', 'domain', 'social', 'seo', 'notifications', 'security', 'health', 'profile', 'thankyou', 'backups'].includes(
      initialTab
    )
      ? initialTab
      : 'general'
  );
  const setTab = (next: SettingsTab) => {
    setTabState(next);
    setSearchParams(next === 'general' ? {} : { tab: next }, { replace: true });
  };
  useEffect(() => {
    const q = searchParams.get('tab') as SettingsTab | null;
    if (
      q &&
      ['general', 'domain', 'social', 'seo', 'notifications', 'security', 'health', 'profile', 'thankyou', 'backups'].includes(q)
    ) {
      setTabState(q);
    }
  }, [searchParams]);

  const [verifyingDomain, setVerifyingDomain] = useState(false);

  const [settings, setSettings] = useState<Record<string, any> | null>(null);
  const [securityOverview, setSecurityOverview] = useState<Record<string, any> | null>(null);
  const [generatedRecoveryCodes, setGeneratedRecoveryCodes] = useState<string[]>([]);
  const [reverifyPwd, setReverifyPwd] = useState('');
  const [disable2faPwd, setDisable2faPwd] = useState('');
  const [secLogFilter, setSecLogFilter] = useState('');

  // Website Health Monitor (30 components + 16 features)
  const [healthReport, setHealthReport] = useState<Record<string, any> | null>(null);
  const [scanningHealth, setScanningHealth] = useState(false);
  const [healthCategoryFilter, setHealthCategoryFilter] = useState<string>('all');
  const [healthSeverityFilter, setHealthSeverityFilter] = useState<'all' | 'working' | 'check' | 'error'>('all');
  const [healthSearch, setHealthSearch] = useState<string>('');
  const [expandedTroubleshoot, setExpandedTroubleshoot] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop' | null>(null);
  const [autoHealthMinutes, setAutoHealthMinutes] = useState<number>(0);
  const [healthErrorAlert, setHealthErrorAlert] = useState<boolean>(true);
  const [auditLogs, setAuditLogs] = useState<Array<any>>([]);
  const [sessions, setSessions] = useState<Array<any>>([]);
  const [lastLogin, setLastLogin] = useState<any>(null);
  const [currentSessionId, setCurrentSessionId] = useState('');
  const [backups, setBackups] = useState<Array<any>>([]);
  const [systemStatus, setSystemStatus] = useState<Record<string, any> | null>(null);
  const [staff, setStaff] = useState<Array<any>>([]);

  // Admin Profile state (12 settings)
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileAvatar, setProfileAvatar] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [adminLanguage, setAdminLanguage] = useState('hi-en');
  const [adminDarkMode, setAdminDarkMode] = useState(() => {
    try {
      return localStorage.getItem('fk_admin_dark') === '1';
    } catch {
      return false;
    }
  });
  const [notifPrefs, setNotifPrefs] = useState({
    orderAlerts: true,
    failedPaymentAlerts: true,
    weeklySummary: true,
    lowDownloadAlerts: true
  });

  // Password & 2FA & Staff
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpAuthUrl: string } | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [staffForm, setStaffForm] = useState({ name: '', email: '', password: '' });

  // Custom Social Links draft
  const [newSocialPlatform, setNewSocialPlatform] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');

  // SEO Broken Link Report & Redirect draft
  const [brokenReport, setBrokenReport] = useState<{
    scannedAt: string;
    totalChecked: number;
    brokenCount: number;
    report: Array<{ source: string; url: string; status: string; ok: boolean }>;
  } | null>(null);
  const [scanningLinks, setScanningLinks] = useState(false);
  const [newRedirectFrom, setNewRedirectFrom] = useState('');
  const [newRedirectTo, setNewRedirectTo] = useState('');
  const [newRedirectType, setNewRedirectType] = useState<'301' | '302'>('301');

  const loadAll = async () => {
    const [sRes, sessRes, bakRes, sysRes, secRes, healthRes] = await Promise.all([
      apiFetch<{ settings: Record<string, any>; auditLogs: Array<any> }>('/api/admin/settings'),
      apiFetch<{ sessions: Array<any>; currentSessionId: string; lastLogin: any }>('/api/auth/sessions'),
      apiFetch<{ backups: Array<any> }>('/api/admin/backups'),
      apiFetch<Record<string, any>>('/api/admin/system/status'),
      apiFetch<Record<string, any>>('/api/auth/security/overview').catch(() => null),
      apiFetch<Record<string, any>>('/api/admin/health/status').catch(() => null)
    ]);
    const st = sRes.settings || {};
    if (!st.security) {
      st.security = {
        sessionTimeoutMinutes: 10080,
        autoSessionExpiry: true,
        failedLoginMaxAttempts: 5,
        failedLoginLockoutMinutes: 15,
        rateLimitEnabled: true,
        rateLimitMaxRequests: 15,
        minPasswordLength: 8,
        requireUppercase: false,
        requireNumberOrSymbol: false,
        strictUploadProtection: true,
        maxUploadSizeMb: 50,
        reauthWindowMinutes: 30,
        alertOnNewLogin: true,
        alertOnFailedAttempts: true,
        alertOnSecretChange: true
      };
    }
    if (!st.notifications) {
      st.notifications = {
        newOrderAlert: true,
        paymentSuccessAlert: true,
        paymentFailedAlert: true,
        newCustomerAlert: true,
        refundRequestAlert: true,
        newReviewAlert: true,
        adminLoginAlert: true,
        deliveryFailedAlert: true,
        browserPushEnabled: false,
        emailNotificationEnabled: true,
        whatsappNotificationEnabled: false,
        telegramNotificationEnabled: false,
        telegramChatId: '',
        soundEnabled: true,
        customNotificationMessage: 'New order {{orderNumber}} received for {{productName}} (₹{{amount}})!'
      };
    }
    if (!st.customSocialLinks) {
      st.customSocialLinks = Object.entries(st.social || {}).map(([k, v], i) => ({
        id: `soc_${i}`,
        platform: k.charAt(0).toUpperCase() + k.slice(1),
        url: String(v || ''),
        enabled: Boolean(v)
      }));
    }
    if (!st.domainSettings) {
      const dom = String(st.domain || 'yourstore.in').replace(/^https?:\/\//i, '').split('/')[0];
      const baseOrigin = `https://${dom}`;
      st.domainSettings = {
        primaryDomain: dom,
        websiteUrl: baseOrigin,
        appUrl: baseOrigin,
        frontendUrl: baseOrigin,
        adminPanelUrl: `${baseOrigin}${ADMIN_BASE_PATH}`,
        apiUrl: `${baseOrigin}/api`,
        corsOrigin: baseOrigin,
        connectionStatus: {
          domain: 'Not verified',
          dnsRecords: 'Not verified',
          sslCertificate: 'Not verified',
          hosting: 'Not verified',
          checkedAt: null
        }
      };
    }
    if (!st.seo) {
      st.seo = {
        defaultTitle: st.websiteName || 'Creator Academy — Digital Store',
        metaDescription: st.tagline || '',
        keywords: 'digital products, online course, creator academy, framekit',
        socialShareImage: '',
        googleSearchConsoleCode: '',
        robotsTxt: 'User-agent: *\nAllow: /\nDisallow: /admin/',
        indexingEnabled: true,
        canonicalUrl: `https://${st.domain || 'creatoracademy.framekit.app'}/`,
        structuredData: JSON.stringify(
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: st.storeName || 'Creator Academy',
            url: `https://${st.domain || 'creatoracademy.framekit.app'}`
          },
          null,
          2
        ),
        redirects: []
      };
    }
    setSettings(st);
    setAuditLogs(sRes.auditLogs || []);
    setSessions(sessRes.sessions || []);
    setCurrentSessionId(sessRes.currentSessionId || '');
    setLastLogin(sessRes.lastLogin || null);
    setBackups(bakRes.backups || []);
    setSystemStatus(sysRes);
    if (secRes) setSecurityOverview(secRes);
    if (healthRes) setHealthReport(healthRes);
    if (typeof st.healthMonitor?.autoIntervalMinutes === 'number') {
      setAutoHealthMinutes(st.healthMonitor.autoIntervalMinutes);
    }
    if (typeof st.healthMonitor?.errorNotification === 'boolean') {
      setHealthErrorAlert(st.healthMonitor.errorNotification);
    }
    apiFetch<{ staff: Array<any> }>('/api/auth/staff')
      .then((r) => setStaff(r.staff || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const runHealthScan = async (probeExternal = true, filterCat?: string) => {
    setScanningHealth(true);
    if (filterCat) setHealthCategoryFilter(filterCat);
    try {
      const res = await apiFetch<Record<string, any>>('/api/admin/health/scan', {
        method: 'POST',
        body: JSON.stringify({ probeExternal })
      });
      setHealthReport(res);
      if (healthErrorAlert && res.summary?.errorCount > 0) {
        emitAdminChangePopup(`Alert: ${res.summary.errorCount} Website Health Error(s) found!`);
      }
    } finally {
      setScanningHealth(false);
    }
  };

  useEffect(() => {
    if (!autoHealthMinutes || autoHealthMinutes <= 0) return;
    const id = setInterval(() => {
      runHealthScan(false).catch(() => {});
    }, autoHealthMinutes * 60 * 1000);
    return () => clearInterval(id);
  }, [autoHealthMinutes, healthErrorAlert]);

  useEffect(() => {
    if (!admin) return;
    setProfileName(admin.name || '');
    setProfileEmail(admin.email || '');
    setProfileAvatar(admin.avatarUrl || '');
    setProfileMobile(admin.mobile || '');
    setRecoveryEmail(admin.recoveryEmail || '');
    setAdminLanguage(admin.preferredLanguage || 'hi-en');
    if (admin.notificationPrefs) setNotifPrefs(admin.notificationPrefs);
  }, [admin]);

  const saveSettings = async (overrideSettings?: Record<string, any>) => {
    const payload = overrideSettings || settings;
    if (!payload) return;
    await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });
  };

  const uploadPublicAsset = async (file: File, onUrl: (url: string) => void) => {
    const form = new FormData();
    form.append('file', file);
    form.append('visibility', 'public');
    form.append('folder', 'Branding');
    const res = await apiFetch<{ ok: boolean; item: { url: string } }>('/api/admin/media/upload', {
      method: 'POST',
      body: form
    });
    if (res.item?.url) {
      onUrl(res.item.url);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: profileName,
        email: profileEmail,
        avatarUrl: profileAvatar,
        mobile: profileMobile,
        recoveryEmail,
        preferredLanguage: adminLanguage,
        notificationPrefs: notifPrefs
      })
    });
    await refreshAuth();
  };

  const toggleDarkModeFromSettings = (next: boolean) => {
    setAdminDarkMode(next);
    try {
      localStorage.setItem('fk_admin_dark', next ? '1' : '0');
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('fk-dark-mode-sync', { detail: next }));
    emitAdminChangePopup(next ? 'Admin Dark Mode: ON' : 'Admin Dark Mode: OFF');
  };

  if (!settings) return null;

  const customSocials: CustomSocialLink[] = settings.customSocialLinks || [];
  const seo = settings.seo || {};
  const redirects: RedirectRule[] = seo.redirects || [];
  const notifCfg = settings.notifications || {};
  const domCfg = settings.domainSettings || {};
  const domConn = domCfg.connectionStatus || {
    domain: 'Not verified',
    dnsRecords: 'Not verified',
    sslCertificate: 'Not verified',
    hosting: 'Not verified'
  };

  const applyDomainAutofill = (rawDomainInput: string) => {
    const cleanDom = rawDomainInput.trim().replace(/^https?:\/\//i, '').split('/')[0];
    const baseUrl = cleanDom ? `https://${cleanDom}` : '';
    setSettings({
      ...settings,
      domain: cleanDom || settings.domain,
      domainSettings: {
        ...domCfg,
        primaryDomain: cleanDom,
        websiteUrl: baseUrl,
        appUrl: baseUrl,
        frontendUrl: baseUrl,
        adminPanelUrl: baseUrl ? `${baseUrl}${ADMIN_BASE_PATH}` : '',
        apiUrl: baseUrl ? `${baseUrl}/api` : '',
        corsOrigin: baseUrl
      },
      seo: baseUrl ? { ...seo, canonicalUrl: `${baseUrl}/` } : seo
    });
  };

  const playTestChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
      emitAdminChangePopup('Notification Sound Tested');
    } catch {
      emitAdminChangePopup('Sound preview triggered');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Settings</h1>
          <p className="text-sm text-[#64748B]">
            20 General Controls, Logo & Favicon, Custom Social Links, 14-Tool SEO, 15 Notifications & 12 Admin Profile Settings.
          </p>
        </div>
        {tab !== 'profile' && tab !== 'backups' && (
          <button
            type="button"
            onClick={() => saveSettings()}
            className="h-10 px-4 rounded-xl bg-[#6812F0] hover:bg-[#570FD0] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
        )}
      </div>

      {/* Clean Tab Bar */}
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#F8F9FC] border border-[#E2E8F0] text-xs font-semibold">
        {[
          { id: 'general', label: 'General (20) & Logo' },
          { id: 'domain', label: 'Domain Settings' },
          { id: 'social', label: 'Custom Social Links' },
          { id: 'seo', label: 'SEO & Search (14)' },
          { id: 'notifications', label: 'Notifications (15)' },
          { id: 'security', label: 'Security (20)' },
          { id: 'health', label: 'Health Monitor (30)' },
          { id: 'profile', label: 'Admin Profile (12)' },
          { id: 'thankyou', label: 'Thank You Page' },
          { id: 'backups', label: 'Backups & System' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-2 rounded-xl transition cursor-pointer ${
              tab === t.id ? 'bg-[#6812F0] text-white shadow-xs' : 'text-[#64748B] hover:text-[#0F1028] hover:bg-white/70'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL + LOGO/FAVICON UPLOAD + CLEAR MAINTENANCE MODE */}
      {tab === 'general' && (
        <div className="space-y-5 text-xs">
          {/* Prominent Maintenance Mode Status Card (17 + 18) */}
          <div
            className={`fk-card p-5 space-y-4 border-2 ${
              settings.maintenanceMode ? 'border-amber-400 bg-amber-50/40' : 'border-[#E2E8F0]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    settings.maintenanceMode ? 'bg-amber-100 text-amber-700' : 'bg-[#F3EDFF] text-[#6812F0]'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-base font-bold text-[#0F1028]">
                    <span>17. Maintenance Mode</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        settings.maintenanceMode
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {settings.maintenanceMode ? '🟢 ON (Store Paused)' : '⚪ OFF (Store Live)'}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    When ON (or Website Status 16 is Offline), public visitors see your Maintenance Message below while you keep editing safely in Admin Panel.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={Boolean(settings.maintenanceMode)}
                onClick={async () => {
                  const updated = { ...settings, maintenanceMode: !settings.maintenanceMode };
                  setSettings(updated);
                  await saveSettings(updated);
                }}
                className={`w-14 h-7 rounded-full transition relative cursor-pointer ${
                  settings.maintenanceMode ? 'bg-amber-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    settings.maintenanceMode ? 'translate-x-8' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0]">
              <label className="block font-semibold text-[#0F1028] mb-1.5">
                18. Maintenance Message (shown when Maintenance Mode 17 or Offline 16 is ON)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={settings.maintenanceMessage || ''}
                  onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
                  placeholder="We are updating our digital catalog. Please check back shortly."
                  className="flex-1 h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white"
                />
                <button
                  type="button"
                  onClick={() => saveSettings()}
                  className="h-9 px-3.5 rounded-lg bg-[#6812F0] hover:bg-[#570FD0] text-white font-semibold shrink-0"
                >
                  Save Message
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Logo & Favicon Upload Card */}
            <div className="fk-card p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#0F1028]">Brand Logo & Favicon Upload</h2>

              <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Website Logo</span>
                  <label className="px-3 py-1.5 rounded-lg bg-[#6812F0] text-white font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        e.target.files?.[0] &&
                        uploadPublicAsset(e.target.files[0], (url) => setSettings({ ...settings, logoUrl: url }))
                      }
                    />
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-12 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center overflow-hidden shrink-0">
                    {settings.logoUrl ? (
                      <img src={settings.logoUrl} alt="Logo preview" className="w-full h-full object-contain p-1" />
                    ) : (
                      <span className="text-[10px] text-[#64748B]">No Logo</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={settings.logoUrl || ''}
                    onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                    placeholder="Or paste Logo URL..."
                    className="flex-1 h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Browser Favicon (.png / .ico / .svg)</span>
                  <label className="px-3 py-1.5 rounded-lg border border-[#6812F0] text-[#6812F0] bg-white font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> Upload Favicon
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        e.target.files?.[0] &&
                        uploadPublicAsset(e.target.files[0], (url) => setSettings({ ...settings, faviconUrl: url }))
                      }
                    />
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center overflow-hidden shrink-0">
                    {settings.faviconUrl ? (
                      <img src={settings.faviconUrl} alt="Favicon preview" className="w-7 h-7 object-contain" />
                    ) : (
                      <Globe className="w-4 h-4 text-[#64748B]" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={settings.faviconUrl || ''}
                    onChange={(e) => setSettings({ ...settings, faviconUrl: e.target.value })}
                    placeholder="Or paste Favicon URL..."
                    className="flex-1 h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white"
                  />
                </div>
              </div>
            </div>

            {/* All 20 General Settings */}
            <div className="fk-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F1028]">20 General Store & Business Controls</h2>
                <span className="px-2 py-0.5 rounded-md bg-purple-100 text-[#6812F0] font-bold">01 – 20</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { k: 'storeName', l: '01. Store Name' },
                  { k: 'brandName', l: '02. Brand Name' },
                  { k: 'tagline', l: '03. Website Tagline' },
                  { k: 'businessName', l: '05. Business Name' },
                  { k: 'contactNumber', l: '07. Contact Number' },
                  { k: 'contactEmail', l: '08. Support Email' },
                  { k: 'whatsappNumber', l: '09. WhatsApp Number' },
                  { k: 'supportTiming', l: '10. Support Timing (e.g. 10 AM - 7 PM IST)' }
                ].map((f) => (
                  <div key={f.k}>
                    <label className="block font-semibold text-[#64748B] mb-1">{f.l}</label>
                    <input
                      type="text"
                      value={settings[f.k] || ''}
                      onChange={(e) => setSettings({ ...settings, [f.k]: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-semibold text-[#64748B] mb-1">04. Website Description</label>
                <textarea
                  rows={2}
                  value={settings.websiteDescription || ''}
                  onChange={(e) => setSettings({ ...settings, websiteDescription: e.target.value })}
                  placeholder="Short description about your digital store or courses..."
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#64748B] mb-1">06. Business Address</label>
                <input
                  type="text"
                  value={settings.businessAddress || ''}
                  onChange={(e) => setSettings({ ...settings, businessAddress: e.target.value })}
                  placeholder="Office / Registered Business Address..."
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#64748B] mb-1">11. Language</label>
                  <CustomSelect
                    value={settings.language || 'hi-en'}
                    onChange={(v) => setSettings({ ...settings, language: v })}
                    options={[
                      { value: 'hi-en', label: 'Hindi + English (Hinglish)' },
                      { value: 'hi', label: 'Hindi (हिन्दी)' },
                      { value: 'en', label: 'English' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#64748B] mb-1">12. Currency</label>
                  <CustomSelect
                    value={settings.currency || 'INR'}
                    onChange={(v) => setSettings({ ...settings, currency: v })}
                    options={[
                      { value: 'INR', label: 'INR (₹)' },
                      { value: 'USD', label: 'USD ($)' },
                      { value: 'EUR', label: 'EUR (€)' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#64748B] mb-1">13. Time Zone</label>
                  <CustomSelect
                    value={settings.timezone || 'Asia/Kolkata'}
                    onChange={(v) => setSettings({ ...settings, timezone: v })}
                    options={[
                      { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST +05:30)' },
                      { value: 'UTC', label: 'UTC (+00:00)' },
                      { value: 'America/New_York', label: 'America/New_York (EST)' },
                      { value: 'Europe/London', label: 'Europe/London (GMT)' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#64748B] mb-1">14. Date Format</label>
                  <CustomSelect
                    value={settings.dateFormat || 'DD/MM/YYYY'}
                    onChange={(v) => setSettings({ ...settings, dateFormat: v })}
                    options={[
                      { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (16/12/2026)' },
                      { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (12/16/2026)' },
                      { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (2026-12-16)' }
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#64748B] mb-1">15. Copyright Text (Footer)</label>
                <input
                  type="text"
                  value={settings.copyrightText || ''}
                  onChange={(e) => setSettings({ ...settings, copyrightText: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0] cursor-pointer">
                    <span className="font-semibold">16. Website Status</span>
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, websiteEnabled: settings.websiteEnabled === false })}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        settings.websiteEnabled !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {settings.websiteEnabled !== false ? 'Online' : 'Offline'}
                    </button>
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0] cursor-pointer">
                    <span className="font-semibold">19. Guest Checkout</span>
                    <input
                      type="checkbox"
                      checked={settings.guestCheckoutEnabled !== false}
                      onChange={(e) => setSettings({ ...settings, guestCheckoutEnabled: e.target.checked })}
                      className="accent-[#6812F0] w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0] cursor-pointer">
                    <span className="font-semibold">20. Customer Login</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.customerLoginEnabled)}
                      onChange={(e) => setSettings({ ...settings, customerLoginEnabled: e.target.checked })}
                      className="accent-[#6812F0] w-4 h-4"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM SOCIAL LINKS MANAGER */}
      {tab === 'social' && (
        <div className="fk-card p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F1028]">Custom Social Links Manager</h2>
              <p className="text-[#64748B]">Add unlimited custom social profiles (YouTube, Instagram, Telegram, WhatsApp, X, Discord, etc.).</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-2.5">
            <input
              type="text"
              placeholder="Platform (e.g. YouTube, X)"
              value={newSocialPlatform}
              onChange={(e) => setNewSocialPlatform(e.target.value)}
              className="h-10 px-3 rounded-xl border border-[#E2E8F0]"
            />
            <input
              type="url"
              placeholder="https://..."
              value={newSocialUrl}
              onChange={(e) => setNewSocialUrl(e.target.value)}
              className="h-10 px-3 rounded-xl border border-[#E2E8F0]"
            />
            <button
              type="button"
              onClick={() => {
                if (!newSocialPlatform.trim() || !newSocialUrl.trim()) return;
                const next = [
                  ...customSocials,
                  { id: `soc_${Date.now()}`, platform: newSocialPlatform.trim(), url: newSocialUrl.trim(), enabled: true }
                ];
                setSettings({ ...settings, customSocialLinks: next });
                setNewSocialPlatform('');
                setNewSocialUrl('');
              }}
              className="h-10 px-4 rounded-xl bg-[#6812F0] text-white font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Social Link
            </button>
          </div>

          <div className="space-y-2.5">
            {customSocials.map((s) => (
              <div key={s.id} className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex flex-wrap items-center gap-2.5">
                <Share2 className="w-4 h-4 text-[#6812F0] shrink-0" />
                <input
                  type="text"
                  value={s.platform}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      customSocialLinks: customSocials.map((x) => (x.id === s.id ? { ...x, platform: e.target.value } : x))
                    })
                  }
                  className="w-36 h-9 px-2.5 rounded-lg border border-[#E2E8F0] bg-white font-semibold"
                />
                <input
                  type="url"
                  value={s.url}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      customSocialLinks: customSocials.map((x) => (x.id === s.id ? { ...x, url: e.target.value } : x))
                    })
                  }
                  className="flex-1 min-w-[200px] h-9 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                />
                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={s.enabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        customSocialLinks: customSocials.map((x) => (x.id === s.id ? { ...x, enabled: e.target.checked } : x))
                      })
                    }
                  />
                  <span>Active</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({ ...settings, customSocialLinks: customSocials.filter((x) => x.id !== s.id) })
                  }
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: COMPLETE 14-OPTION SEO & SEARCH SUITE */}
      {tab === 'seo' && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 01 - 04 + 10 + 11 */}
            <div className="fk-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0F1028]">01–04, 10–11: Core SEO & Indexing</h2>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">01. Default SEO Title</label>
                <input
                  type="text"
                  value={seo.defaultTitle || ''}
                  onChange={(e) => setSettings({ ...settings, seo: { ...seo, defaultTitle: e.target.value } })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">02. Meta Description</label>
                <textarea
                  rows={2}
                  value={seo.metaDescription || ''}
                  onChange={(e) => setSettings({ ...settings, seo: { ...seo, metaDescription: e.target.value } })}
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">03. Website Keywords Management (comma-separated)</label>
                <input
                  type="text"
                  value={seo.keywords || ''}
                  onChange={(e) => setSettings({ ...settings, seo: { ...seo, keywords: e.target.value } })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">04. Social Share Image (OG Image)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={seo.socialShareImage || ''}
                    onChange={(e) => setSettings({ ...settings, seo: { ...seo, socialShareImage: e.target.value } })}
                    placeholder="https://... or upload"
                    className="flex-1 h-9 px-3 rounded-lg border border-[#E2E8F0]"
                  />
                  <label className="h-9 px-3 rounded-lg bg-[#6812F0] text-white font-semibold flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        e.target.files?.[0] &&
                        uploadPublicAsset(e.target.files[0], (url) =>
                          setSettings({ ...settings, seo: { ...seo, socialShareImage: url } })
                        )
                      }
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">11. Canonical URL</label>
                <input
                  type="url"
                  value={seo.canonicalUrl || ''}
                  onChange={(e) => setSettings({ ...settings, seo: { ...seo, canonicalUrl: e.target.value } })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <label className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <span className="font-semibold">10. Search Engine Indexing (ON = Allow Google, OFF = NoIndex)</span>
                <input
                  type="checkbox"
                  checked={seo.indexingEnabled !== false}
                  onChange={(e) => setSettings({ ...settings, seo: { ...seo, indexingEnabled: e.target.checked } })}
                  className="accent-[#6812F0] w-4 h-4"
                />
              </label>
            </div>

            {/* 05 - 09 */}
            <div className="fk-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0F1028]">05–09: Social Previews, Search Console, Sitemap & Robots.txt</h2>

              {/* 05. WhatsApp Link Preview */}
              <div className="p-3 rounded-xl bg-[#E7FFDB] border border-emerald-200 text-[#0F1028] space-y-1">
                <div className="text-[10px] font-bold uppercase text-emerald-700">05. WhatsApp Link Preview</div>
                <div className="flex gap-2.5 items-center bg-white/90 rounded-lg p-2">
                  {seo.socialShareImage && (
                    <img src={seo.socialShareImage} alt="OG" className="w-12 h-12 rounded object-cover shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold truncate">{seo.defaultTitle || settings.storeName}</div>
                    <div className="text-[11px] text-[#64748B] line-clamp-2">{seo.metaDescription}</div>
                    <div className="text-[10px] text-emerald-700 truncate">{seo.canonicalUrl}</div>
                  </div>
                </div>
              </div>

              {/* 06. Facebook Link Preview */}
              <div className="p-3 rounded-xl bg-[#F0F2F5] border border-slate-200 text-[#0F1028] space-y-1">
                <div className="text-[10px] font-bold uppercase text-blue-700">06. Facebook Link Preview</div>
                <div className="bg-white rounded-lg overflow-hidden border border-slate-200 p-2.5">
                  <div className="text-[10px] uppercase text-[#64748B]">{settings.domain}</div>
                  <div className="font-bold text-sm truncate">{seo.defaultTitle || settings.storeName}</div>
                  <div className="text-[11px] text-[#64748B] truncate">{seo.metaDescription}</div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#64748B] mb-1">07. Google Search Console Verification Code</label>
                <input
                  type="text"
                  value={seo.googleSearchConsoleCode || ''}
                  onChange={(e) => setSettings({ ...settings, seo: { ...seo, googleSearchConsoleCode: e.target.value } })}
                  placeholder="google-site-verification=xxxxxxxx"
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] font-mono"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <span className="font-semibold">08. Sitemap Generation (Auto XML)</span>
                <a href="/api/public/sitemap.xml" target="_blank" rel="noreferrer" className="text-[#6812F0] font-bold inline-flex items-center gap-1">
                  Open Sitemap <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-[#64748B]">09. Robots.txt Settings</label>
                  <a href="/api/public/robots.txt" target="_blank" rel="noreferrer" className="text-[#6812F0] font-semibold">
                    View Live
                  </a>
                </div>
                <textarea
                  rows={3}
                  value={seo.robotsTxt || ''}
                  onChange={(e) => setSettings({ ...settings, seo: { ...seo, robotsTxt: e.target.value } })}
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0] font-mono"
                />
              </div>
            </div>
          </div>

          {/* 12 - 14: Structured Data, Broken Link Report, Redirect Manager */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="fk-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0F1028]">12. Structured Data (JSON-LD Schema)</h2>
              <textarea
                rows={6}
                value={seo.structuredData || ''}
                onChange={(e) => setSettings({ ...settings, seo: { ...seo, structuredData: e.target.value } })}
                className="w-full p-3 rounded-xl border border-[#E2E8F0] font-mono"
              />

              <div className="pt-2 border-t border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#0F1028]">13. Broken Link Report</h2>
                  <button
                    type="button"
                    disabled={scanningLinks}
                    onClick={async () => {
                      setScanningLinks(true);
                      try {
                        const res = await apiFetch<NonNullable<typeof brokenReport>>('/api/admin/seo/broken-links-scan', {
                          method: 'POST'
                        });
                        setBrokenReport(res);
                      } finally {
                        setScanningLinks(false);
                      }
                    }}
                    className="h-8 px-3 rounded-lg bg-[#6812F0] text-white font-semibold flex items-center gap-1"
                  >
                    <Search className="w-3.5 h-3.5" /> {scanningLinks ? 'Scanning...' : 'Scan Links Now'}
                  </button>
                </div>

                {brokenReport && (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    <div className="text-[11px] font-semibold">
                      Checked {brokenReport.totalChecked} links •{' '}
                      <span className={brokenReport.brokenCount > 0 ? 'text-red-600' : 'text-[#16A34A]'}>
                        {brokenReport.brokenCount} broken
                      </span>
                    </div>
                    {brokenReport.report.map((item, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] flex justify-between gap-2">
                        <span className="truncate">{item.source}</span>
                        <span className={`font-semibold shrink-0 ${item.ok ? 'text-[#16A34A]' : 'text-red-600'}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 14. URL Redirect Manager */}
            <div className="fk-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0F1028]">14. URL Redirect Manager (301 / 302)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_80px_auto] gap-2">
                <input
                  placeholder="/old-path"
                  value={newRedirectFrom}
                  onChange={(e) => setNewRedirectFrom(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-[#E2E8F0]"
                />
                <input
                  placeholder="/new-path or https://..."
                  value={newRedirectTo}
                  onChange={(e) => setNewRedirectTo(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-[#E2E8F0]"
                />
                <CustomSelect
                  value={newRedirectType}
                  onChange={(v) => setNewRedirectType(v as '301' | '302')}
                  options={[
                    { value: '301', label: '301' },
                    { value: '302', label: '302' }
                  ]}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newRedirectFrom.trim() || !newRedirectTo.trim()) return;
                    const next = [
                      ...redirects,
                      { id: `red_${Date.now()}`, from: newRedirectFrom.trim(), to: newRedirectTo.trim(), type: newRedirectType }
                    ];
                    setSettings({ ...settings, seo: { ...seo, redirects: next } });
                    setNewRedirectFrom('');
                    setNewRedirectTo('');
                  }}
                  className="h-9 px-3 rounded-lg bg-[#6812F0] text-white font-semibold"
                >
                  Add
                </button>
              </div>
              <div className="space-y-2">
                {redirects.length === 0 ? (
                  <p className="text-[#64748B] py-4 text-center">No URL redirects configured yet.</p>
                ) : (
                  redirects.map((r) => (
                    <div key={r.id} className="p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        <Link2 className="w-3.5 h-3.5 text-[#6812F0] shrink-0" />
                        <span className="font-mono font-semibold">{r.from}</span>
                        <span>→</span>
                        <span className="font-mono truncate">{r.to}</span>
                        <span className="px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] text-[10px]">{r.type}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({ ...settings, seo: { ...seo, redirects: redirects.filter((x) => x.id !== r.id) } })
                        }
                        className="text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: COMPLETE 12-ITEM ADMIN PROFILE SETTINGS */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* 01 - 09: Profile Info, Photo, Language, Dark Mode, Notifications */}
          <form onSubmit={handleSaveProfile} className="fk-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <User className="w-4 h-4 text-[#6812F0]" /> Admin Profile Settings (01–09)
              </div>
              <button type="submit" className="h-9 px-3.5 rounded-xl bg-[#6812F0] text-white font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Save Profile
              </button>
            </div>

            {/* 01. Admin Profile Photo */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
              <img
                src={
                  profileAvatar ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80'
                }
                alt="Admin Avatar"
                className="w-14 h-14 rounded-full object-cover ring-2 ring-[#8543F8] shrink-0"
              />
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">01. Admin Profile Photo</span>
                  <label className="px-2.5 py-1 rounded-lg bg-[#6812F0] text-white font-semibold cursor-pointer">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && uploadPublicAsset(e.target.files[0], setProfileAvatar)}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={profileAvatar}
                  onChange={(e) => setProfileAvatar(e.target.value)}
                  placeholder="Photo URL"
                  className="w-full h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">02. Admin Full Name</label>
                <input
                  required
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">03. Admin Email</label>
                <input
                  required
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">04. Admin Mobile Number</label>
                <input
                  type="tel"
                  value={profileMobile}
                  onChange={(e) => setProfileMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">06. Recovery Email</label>
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="backup@gmail.com"
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">07. Admin Language</label>
                <CustomSelect
                  value={adminLanguage}
                  onChange={setAdminLanguage}
                  options={[
                    { value: 'hi-en', label: 'Hinglish (Hindi + English)' },
                    { value: 'hi', label: 'Hindi (हिन्दी)' },
                    { value: 'en', label: 'English' }
                  ]}
                />
              </div>
              <label className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] mt-4 sm:mt-5 cursor-pointer">
                <span className="font-semibold">08. Admin Dark Mode</span>
                <input
                  type="checkbox"
                  checked={adminDarkMode}
                  onChange={(e) => toggleDarkModeFromSettings(e.target.checked)}
                  className="accent-[#6812F0] w-4 h-4"
                />
              </label>
            </div>

            {/* 09. Admin Notification Preferences */}
            <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2">
              <div className="font-semibold">09. Admin Notification Preferences</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { k: 'orderAlerts', l: 'New Order Alerts' },
                  { k: 'failedPaymentAlerts', l: 'Failed Payment Alerts' },
                  { k: 'weeklySummary', l: 'Weekly Revenue Summary' },
                  { k: 'lowDownloadAlerts', l: 'Delivery / Revoke Alerts' }
                ].map((item) => (
                  <label key={item.k} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={notifPrefs[item.k as keyof typeof notifPrefs]}
                      onChange={(e) => setNotifPrefs({ ...notifPrefs, [item.k]: e.target.checked })}
                      className="accent-[#6812F0]"
                    />
                    <span>{item.l}</span>
                  </label>
                ))}
              </div>
            </div>
          </form>

          {/* 05 + 10-12: Change Password, 2FA, Last Login Details, Logged-in Devices, Logout All + Staff */}
          <div className="fk-card p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <KeyRound className="w-4 h-4 text-[#6812F0]" /> 05. Change Password & 2FA
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="password"
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#E2E8F0]"
              />
              <input
                type="password"
                placeholder="New Password (8+ chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#E2E8F0]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/api/auth/change-password', {
                    method: 'POST',
                    body: JSON.stringify({ currentPassword, newPassword })
                  });
                  setCurrentPassword('');
                  setNewPassword('');
                }}
                className="h-9 px-4 rounded-lg bg-[#6812F0] text-white font-semibold"
              >
                Update Password
              </button>
              {!totpSetup ? (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch<{ secret: string; otpAuthUrl: string }>('/api/auth/2fa/setup', { method: 'POST' });
                    setTotpSetup(res);
                  }}
                  className="h-9 px-3.5 rounded-lg border border-[#6812F0] text-[#6812F0] font-semibold flex items-center gap-1"
                >
                  <Shield className="w-3.5 h-3.5" /> Setup 2FA
                </button>
              ) : (
                <div className="flex gap-1.5 items-center">
                  <code className="px-2 py-1 rounded bg-[#F8F9FC] font-mono">{totpSetup.secret}</code>
                  <input
                    type="text"
                    placeholder="6-digit code"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    className="w-28 h-9 px-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch('/api/auth/2fa/enable', { method: 'POST', body: JSON.stringify({ code: totpCode }) });
                      setTotpSetup(null);
                    }}
                    className="h-9 px-3 rounded-lg bg-[#22C55E] text-white font-semibold"
                  >
                    Enable
                  </button>
                </div>
              )}
            </div>

            <hr className="border-[#E2E8F0]" />

            {/* 10. Last Login Details */}
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-1">
              <div className="font-bold">10. Last Login Details</div>
              {lastLogin ? (
                <div className="text-[#64748B]">
                  <div>Time: <strong className="text-[#0F1028]">{new Date(lastLogin.created_at).toLocaleString('en-IN')}</strong></div>
                  <div className="truncate">Device: {lastLogin.user_agent || 'Browser'} • IP: {lastLogin.ip_address || 'localhost'}</div>
                </div>
              ) : (
                <div className="text-[#64748B]">Current active session</div>
              )}
            </div>

            {/* 11. Logged-in Devices & 12. Logout All Devices */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 font-bold">
                <MonitorSmartphone className="w-4 h-4 text-[#6812F0]" /> 11. Logged-in Devices ({sessions.filter((s) => !s.revoked).length})
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/api/auth/logout-all', { method: 'POST' });
                  window.location.href = ADMIN_LOGIN_PATH;
                }}
                className="px-3 py-1 rounded-lg bg-red-50 text-red-600 font-semibold hover:bg-red-100"
              >
                12. Logout All Devices
              </button>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {sessions.slice(0, 8).map((s) => (
                <div key={s.id} className="p-2 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {s.id === currentSessionId ? '🟢 This Device — ' : ''}
                      {s.user_agent || 'Browser Session'}
                    </div>
                    <div className="text-[10px] text-[#64748B]">{new Date(s.created_at).toLocaleString('en-IN')}</div>
                  </div>
                  {s.revoked ? (
                    <span className="text-slate-400 shrink-0">Revoked</span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/auth/sessions/${s.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                      className="text-red-600 font-semibold shrink-0 hover:underline"
                    >
                      Logout
                    </button>
                  )}
                </div>
              ))}
            </div>

            <hr className="border-[#E2E8F0]" />
            <div className="flex items-center gap-2 font-bold">
              <UserPlus className="w-4 h-4 text-[#6812F0]" /> Team & Staff Access
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input placeholder="Name" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="h-8 px-2 rounded border border-[#E2E8F0]" />
              <input placeholder="Email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="h-8 px-2 rounded border border-[#E2E8F0]" />
              <input type="password" placeholder="Password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="h-8 px-2 rounded border border-[#E2E8F0]" />
            </div>
            <button
              type="button"
              onClick={async () => {
                await apiFetch('/api/auth/staff', { method: 'POST', body: JSON.stringify(staffForm) });
                setStaffForm({ name: '', email: '', password: '' });
                loadAll();
              }}
              className="h-8 px-3 rounded-lg bg-[#0F1130] text-white font-semibold"
            >
              Add Staff Member
            </button>
            <div className="space-y-1">
              {staff.map((st) => (
                <div key={st.id} className="flex justify-between p-2 rounded bg-[#F8F9FC]">
                  <span>{st.name} ({st.email})</span>
                  <span className="uppercase font-bold text-[#6722DD]">{st.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: THANK YOU PAGE BUILDER */}
      {tab === 'thankyou' && (
        <div className="fk-card p-5 space-y-3 text-xs max-w-2xl">
          <h2 className="text-sm font-bold">Customizable Thank You & Post-Payment Delivery Page</h2>
          <div>
            <label className="block font-semibold mb-1">Thank You Heading</label>
            <input
              type="text"
              value={settings.thankYouPage?.heading || ''}
              onChange={(e) =>
                setSettings({ ...settings, thankYouPage: { ...(settings.thankYouPage || {}), heading: e.target.value } })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Thank You Message</label>
            <textarea
              rows={2}
              value={settings.thankYouPage?.message || ''}
              onChange={(e) =>
                setSettings({ ...settings, thankYouPage: { ...(settings.thankYouPage || {}), message: e.target.value } })
              }
              className="w-full p-2.5 rounded-xl border border-[#E2E8F0]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Download Button Name</label>
              <input
                type="text"
                value={settings.thankYouPage?.downloadButtonText || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    thankYouPage: { ...(settings.thankYouPage || {}), downloadButtonText: e.target.value }
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">WhatsApp Community Link</label>
              <input
                type="url"
                value={settings.thankYouPage?.whatsappGroupUrl || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    thankYouPage: { ...(settings.thankYouPage || {}), whatsappGroupUrl: e.target.value }
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 15 NOTIFICATION SETTINGS */}
      {tab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="fk-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#6812F0]" />
                <h2 className="text-sm font-bold text-[#0F1028]">Event Alerts (01 – 08) & Delivery Channels (09 – 14)</h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { k: 'newOrderAlert', l: '01. New Order Alert' },
                { k: 'paymentSuccessAlert', l: '02. Payment Success Alert' },
                { k: 'paymentFailedAlert', l: '03. Payment Failed Alert' },
                { k: 'newCustomerAlert', l: '04. New Customer Alert' },
                { k: 'refundRequestAlert', l: '05. Refund Request Alert' },
                { k: 'newReviewAlert', l: '06. New Review Alert' },
                { k: 'adminLoginAlert', l: '07. Admin Login Alert' },
                { k: 'deliveryFailedAlert', l: '08. Product Delivery Failed Alert' },
                { k: 'emailNotificationEnabled', l: '10. Email Notification' },
                { k: 'whatsappNotificationEnabled', l: '11. WhatsApp Notification' }
              ].map((item) => (
                <label
                  key={item.k}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] cursor-pointer"
                >
                  <span className="font-semibold text-[#0F1028]">{item.l}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifCfg[item.k])}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        notifications: { ...notifCfg, [item.k]: e.target.checked }
                      })
                    }
                    className="accent-[#6812F0] w-4 h-4"
                  />
                </label>
              ))}
            </div>

            {/* 09. Browser Push Notification & 13. Notification Sound */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold">09. Browser Push Notification</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifCfg.browserPushEnabled)}
                    onChange={async (e) => {
                      const checked = e.target.checked;
                      if (checked && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
                        await Notification.requestPermission().catch(() => {});
                      }
                      setSettings({
                        ...settings,
                        notifications: { ...notifCfg, browserPushEnabled: checked }
                      });
                    }}
                    className="accent-[#6812F0] w-4 h-4"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                      new Notification('Admin Royal Alert', {
                        body: notifCfg.customNotificationMessage || 'New order alert preview!'
                      });
                      emitAdminChangePopup('Browser Push Alert Sent');
                    } else if (typeof Notification !== 'undefined') {
                      Notification.requestPermission();
                    }
                  }}
                  className="w-full h-8 rounded-lg border border-[#E2E8F0] bg-white font-semibold"
                >
                  Test Browser Push
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold">13. Notification Sound</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifCfg.soundEnabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        notifications: { ...notifCfg, soundEnabled: e.target.checked }
                      })
                    }
                    className="accent-[#6812F0] w-4 h-4"
                  />
                </label>
                <button
                  type="button"
                  onClick={playTestChime}
                  className="w-full h-8 rounded-lg border border-[#E2E8F0] bg-white font-semibold flex items-center justify-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#6812F0]" /> Play Sound Preview
                </button>
              </div>
            </div>

            {/* 12. Telegram Notification */}
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold">12. Telegram Notification</span>
                <input
                  type="checkbox"
                  checked={Boolean(notifCfg.telegramNotificationEnabled)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      notifications: { ...notifCfg, telegramNotificationEnabled: e.target.checked }
                    })
                  }
                  className="accent-[#6812F0] w-4 h-4"
                />
              </label>
              <input
                type="text"
                placeholder="Telegram Chat ID or Channel (e.g. -1001234567890)"
                value={notifCfg.telegramChatId || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notifications: { ...notifCfg, telegramChatId: e.target.value }
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white"
              />
            </div>

            {/* 14. Custom Notification Message */}
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">14. Custom Notification Message Template</label>
              <textarea
                rows={2}
                value={notifCfg.customNotificationMessage || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notifications: { ...notifCfg, customNotificationMessage: e.target.value }
                  })
                }
                placeholder="New order {{orderNumber}} received for {{productName}} (₹{{amount}})!"
                className="w-full p-2.5 rounded-xl border border-[#E2E8F0]"
              />
              <p className="text-[11px] text-[#64748B] mt-1">
                Placeholders: <code>{'{{orderNumber}}'}</code>, <code>{'{{productName}}'}</code>, <code>{'{{amount}}'}</code>, <code>{'{{customerName}}'}</code>
              </p>
            </div>
          </div>

          {/* 15. Notification History */}
          <div className="fk-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F1028]">15. Notification History & Activity Feed</h2>
              <span className="px-2 py-0.5 rounded-md bg-purple-100 text-[#6812F0] font-bold">
                {auditLogs.length} Recent Events
              </span>
            </div>
            <p className="text-[#64748B]">
              Live log of admin logins, settings updates, orders, refunds, and system alerts.
            </p>
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {auditLogs.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] text-center text-[#64748B]">
                  No notification events recorded yet.
                </div>
              ) : (
                auditLogs.map((log: any) => (
                  <div key={log.id} className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0F1028]">{log.action}</span>
                      <span className="text-[11px] text-[#64748B]">
                        {log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64748B] flex flex-wrap gap-2">
                      <span>Actor: {log.actor_email || 'system'}</span>
                      {log.ip && <span>• IP: {log.ip}</span>}
                    </div>
                    {log.details && log.details !== '{}' && (
                      <div className="text-[11px] text-[#475569] font-mono break-all bg-white px-2 py-1 rounded border border-[#E2E8F0]">
                        {log.details}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: 20 SECURITY SETTINGS */}
      {tab === 'security' && (
        <div className="space-y-5 text-xs">
          {/* Card 1: 01, 02, 03, 19, 20 — 2FA, Authenticator App, Email Verification, Re-Auth & Recovery Codes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="fk-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#6812F0]" />
                  <h2 className="text-sm font-bold text-[#0F1028]">Authentication & Verification (01, 02, 03, 19, 20)</h2>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-purple-100 text-[#6812F0] font-bold">Protection</span>
              </div>

              {/* 01 & 02 Two-Factor Authentication + Authenticator App */}
              <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[#0F1028]">01. Two-Factor Authentication & 02. Authenticator App</div>
                    <div className="text-[#64748B]">TOTP (Google Authenticator / Authy) for admin login</div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      securityOverview?.twoFactorEnabled ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {securityOverview?.twoFactorEnabled ? '🟢 Enabled' : '⚪ Disabled'}
                  </span>
                </div>

                {!securityOverview?.twoFactorEnabled ? (
                  !totpSetup ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiFetch<{ secret: string; otpAuthUrl: string }>('/api/auth/2fa/setup', {
                          method: 'POST'
                        });
                        setTotpSetup(res);
                      }}
                      className="h-8 px-3 rounded-lg bg-[#6812F0] text-white font-semibold"
                    >
                      Setup Authenticator App (2FA)
                    </button>
                  ) : (
                    <div className="space-y-2 bg-white p-2.5 rounded-lg border border-[#E2E8F0]">
                      <div className="font-semibold">Secret Key: <code className="text-[#6812F0]">{totpSetup.secret}</code></div>
                      <div className="text-[11px] text-[#64748B] break-all">URI: {totpSetup.otpAuthUrl}</div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Enter 6-digit TOTP"
                          value={totpCode}
                          onChange={(e) => setTotpCode(e.target.value)}
                          className="flex-1 h-8 px-2.5 rounded border border-[#E2E8F0]"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch('/api/auth/2fa/enable', {
                              method: 'POST',
                              body: JSON.stringify({ code: totpCode })
                            });
                            setTotpSetup(null);
                            setTotpCode('');
                            loadAll();
                          }}
                          className="h-8 px-3 rounded bg-[#22C55E] text-white font-semibold"
                        >
                          Activate 2FA
                        </button>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="Current password to disable 2FA"
                      value={disable2faPwd}
                      onChange={(e) => setDisable2faPwd(e.target.value)}
                      className="flex-1 h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch('/api/auth/2fa/disable', {
                          method: 'POST',
                          body: JSON.stringify({ password: disable2faPwd })
                        });
                        setDisable2faPwd('');
                        loadAll();
                      }}
                      className="h-8 px-3 rounded-lg bg-red-50 text-red-600 font-semibold"
                    >
                      Disable 2FA
                    </button>
                  </div>
                )}
              </div>

              {/* 03. Email Verification */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[#0F1028]">03. Email Verification</div>
                  <div className="text-[#64748B]">{admin?.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      securityOverview?.emailVerified ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {securityOverview?.emailVerified ? '🟢 Verified' : '🟡 Unverified'}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch('/api/auth/verify-email', { method: 'POST' });
                      loadAll();
                    }}
                    className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white font-semibold"
                  >
                    Verify Email
                  </button>
                </div>
              </div>

              {/* 20. Recovery Codes */}
              <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#0F1028]">20. Recovery Codes (Backup 2FA)</div>
                    <div className="text-[#64748B]">
                      {securityOverview?.recoveryCodesCount ?? 0} unused one-time codes saved securely (SHA-256 hashed)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await apiFetch<{ codes: string[] }>('/api/auth/2fa/recovery-codes/generate', {
                        method: 'POST'
                      });
                      setGeneratedRecoveryCodes(res.codes || []);
                      loadAll();
                    }}
                    className="h-8 px-3 rounded-lg bg-[#6812F0] text-white font-semibold"
                  >
                    Generate 8 Codes
                  </button>
                </div>
                {generatedRecoveryCodes.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-white border border-purple-200 space-y-2">
                    <div className="font-bold text-[#6812F0]">Save these one-time codes now:</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[11px]">
                      {generatedRecoveryCodes.map((c) => (
                        <div key={c} className="px-2 py-1 rounded bg-[#F8F9FC] border border-[#E2E8F0] text-center">
                          {c}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 19. Sensitive Action Re-Authentication */}
              <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0F1028]">19. Sensitive Action Re-Authentication</span>
                  <CustomSelect
                    size="sm"
                    align="right"
                    className="min-w-[130px]"
                    value={String(settings.security?.reauthWindowMinutes ?? 30)}
                    onChange={(v) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), reauthWindowMinutes: Number(v) }
                      })
                    }
                    options={[
                      { value: '5', label: 'Every 5 min' },
                      { value: '15', label: 'Every 15 min' },
                      { value: '30', label: 'Every 30 min' },
                      { value: '60', label: 'Every 60 min' }
                    ]}
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Verify password now to unlock payment/2FA changes..."
                    value={reverifyPwd}
                    onChange={(e) => setReverifyPwd(e.target.value)}
                    className="flex-1 h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch('/api/auth/reverify', {
                        method: 'POST',
                        body: JSON.stringify({ password: reverifyPwd })
                      });
                      setReverifyPwd('');
                      loadAll();
                    }}
                    className="h-8 px-3 rounded-lg bg-[#0F1130] text-white font-semibold"
                  >
                    Re-Verify
                  </button>
                </div>
              </div>
            </div>

            {/* Card 2: 07, 08, 09, 10, 11, 14, 15, 17 — Session, Lockout, Rate Limit, Password, Upload, Alerts */}
            <div className="fk-card p-5 space-y-3.5">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#6812F0]" />
                <h2 className="text-sm font-bold text-[#0F1028]">
                  Policies, Protection & Alerts (07, 08, 09, 10, 11, 14, 15, 17)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#64748B] mb-1">07. Session Timeout</label>
                  <CustomSelect
                    size="sm"
                    value={String(settings.security?.sessionTimeoutMinutes ?? 10080)}
                    onChange={(v) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), sessionTimeoutMinutes: Number(v) }
                      })
                    }
                    options={[
                      { value: '30', label: '30 Minutes' },
                      { value: '60', label: '1 Hour' },
                      { value: '360', label: '6 Hours' },
                      { value: '1440', label: '24 Hours' },
                      { value: '10080', label: '7 Days (Default)' }
                    ]}
                  />
                </div>
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] cursor-pointer mt-4 sm:mt-0">
                  <span className="font-semibold">17. Automatic Session Expiry</span>
                  <input
                    type="checkbox"
                    checked={settings.security?.autoSessionExpiry !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), autoSessionExpiry: e.target.checked }
                      })
                    }
                    className="accent-[#6812F0] w-4 h-4"
                  />
                </label>
              </div>

              {/* 08. Failed Login Protection */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <div>
                  <label className="block font-semibold text-[#64748B] mb-1">08. Max Failed Logins</label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={settings.security?.failedLoginMaxAttempts ?? 5}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), failedLoginMaxAttempts: Number(e.target.value) }
                      })
                    }
                    className="w-full h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#64748B] mb-1">Lockout Duration (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={settings.security?.failedLoginLockoutMinutes ?? 15}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), failedLoginLockoutMinutes: Number(e.target.value) }
                      })
                    }
                    className="w-full h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                  />
                </div>
              </div>

              {/* 09. Rate Limiting */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={settings.security?.rateLimitEnabled !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), rateLimitEnabled: e.target.checked }
                      })
                    }
                    className="accent-[#6812F0] w-4 h-4"
                  />
                  09. Rate Limiting (Auth / Checkout)
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#64748B]">Max req/15m:</span>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={settings.security?.rateLimitMaxRequests ?? 15}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), rateLimitMaxRequests: Number(e.target.value) }
                      })
                    }
                    className="w-20 h-8 px-2 rounded-lg border border-[#E2E8F0] bg-white"
                  />
                </div>
              </div>

              {/* 10. Password Policy */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">10. Password Policy</span>
                  <div className="flex items-center gap-1.5">
                    <span>Min chars:</span>
                    <input
                      type="number"
                      min={6}
                      max={32}
                      value={settings.security?.minPasswordLength ?? 8}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          security: { ...(settings.security || {}), minPasswordLength: Number(e.target.value) }
                        })
                      }
                      className="w-16 h-7 px-2 rounded border border-[#E2E8F0] bg-white"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.security?.requireUppercase)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          security: { ...(settings.security || {}), requireUppercase: e.target.checked }
                        })
                      }
                      className="accent-[#6812F0]"
                    />
                    Require Uppercase (A-Z)
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.security?.requireNumberOrSymbol)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          security: { ...(settings.security || {}), requireNumberOrSymbol: e.target.checked }
                        })
                      }
                      className="accent-[#6812F0]"
                    />
                    Require Number / Symbol
                  </label>
                </div>
              </div>

              {/* 11. Account Recovery */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold">11. Account Recovery</div>
                  <div className="text-[#64748B]">Recovery Email: {recoveryEmail || 'Not configured yet (set in Admin Profile)'}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/api/auth/recovery-test', { method: 'POST' });
                    loadAll();
                  }}
                  className="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white font-semibold"
                >
                  Verify Recovery Setup
                </button>
              </div>

              {/* 14. File Upload Protection */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={settings.security?.strictUploadProtection !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), strictUploadProtection: e.target.checked }
                      })
                    }
                    className="accent-[#6812F0] w-4 h-4"
                  />
                  14. File Upload Protection (Block .php/.exe/.sh & XSS)
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#64748B]">Max MB:</span>
                  <input
                    type="number"
                    min={1}
                    max={250}
                    value={settings.security?.maxUploadSizeMb ?? 50}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        security: { ...(settings.security || {}), maxUploadSizeMb: Number(e.target.value) }
                      })
                    }
                    className="w-16 h-8 px-2 rounded-lg border border-[#E2E8F0] bg-white"
                  />
                </div>
              </div>

              {/* 15. Security Alerts */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-1.5">
                <div className="font-bold">15. Security Alerts</div>
                <div className="flex flex-wrap gap-4">
                  {[
                    { k: 'alertOnNewLogin', l: 'New Admin Login' },
                    { k: 'alertOnFailedAttempts', l: 'Failed Logins / Lockout' },
                    { k: 'alertOnSecretChange', l: 'API Secret Changes' }
                  ].map((al) => (
                    <label key={al.k} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.security?.[al.k] !== false}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            security: { ...(settings.security || {}), [al.k]: e.target.checked }
                          })
                        }
                        className="accent-[#6812F0]"
                      />
                      {al.l}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: 12 & 13 — API Secret Protection & Payment Verification Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="fk-card p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F1028]">12. API Secret Protection</h3>
                <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-bold">AES-256-GCM Encrypted</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Server Vault</div>
                  <div className="font-bold text-[#0F1028]">{securityOverview?.apiSecretProtection?.storedSecretsCount ?? 0} Gateway Vault(s)</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Browser / Backup Leak</div>
                  <div className="font-bold text-[#16A34A]">Blocked (Excluded)</div>
                </div>
              </div>
            </div>

            <div className="fk-card p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F1028]">13. Payment Verification Status</h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-[#6812F0] font-bold uppercase">
                  {securityOverview?.paymentVerificationStatus?.activeMode || 'redirect'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Razorpay Status</div>
                  <div className="font-bold text-[#0F1028]">{securityOverview?.paymentVerificationStatus?.razorpayStatus || 'Not Configured'}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Cashfree & Webhooks</div>
                  <div className="font-bold text-[#0F1028]">{securityOverview?.paymentVerificationStatus?.cashfreeStatus || 'Not Configured'} (HMAC On)</div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: 04, 05, 06, 16, 18 — Login Activity, Login History, Active Sessions, Suspicious Logs, Security Audit Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="fk-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F1028]">04. Login Activity & 06. Active Sessions</h3>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/api/auth/logout-all', { method: 'POST' });
                    window.location.href = ADMIN_LOGIN_PATH;
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-semibold"
                >
                  Revoke All Sessions
                </button>
              </div>
              <div className="flex gap-3 text-[11px]">
                <div className="flex-1 p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]">
                  Active Devices: <strong>{securityOverview?.activeSessionsCount ?? sessions.filter((s) => !s.revoked).length}</strong>
                </div>
                <div className="flex-1 p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]">
                  Last Re-Auth: <strong>{securityOverview?.sessionLastVerifiedAt ? new Date(securityOverview.sessionLastVerifiedAt).toLocaleTimeString('en-IN') : 'Active'}</strong>
                </div>
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {(securityOverview?.sessions || sessions).map((s: any) => (
                  <div key={s.id} className="p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{s.id === currentSessionId ? '🟢 Current Device — ' : ''}{s.user_agent || 'Browser'}</div>
                      <div className="text-[10px] text-[#64748B]">IP: {s.ip_address || 'localhost'} • Expires: {new Date(s.expires_at).toLocaleString('en-IN')}</div>
                    </div>
                    {s.revoked ? (
                      <span className="text-slate-400">Revoked</span>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/auth/sessions/${s.id}`, { method: 'DELETE' });
                          loadAll();
                        }}
                        className="text-red-600 font-semibold hover:underline shrink-0"
                      >
                        Logout
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <h3 className="text-sm font-bold text-[#0F1028] pt-2">05. Login History</h3>
              <div className="max-h-44 overflow-y-auto space-y-1.5">
                {(securityOverview?.loginHistory || []).slice(0, 12).map((l: any) => (
                  <div key={l.id} className="p-2 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] flex justify-between gap-2">
                    <div>
                      <span className={l.action.includes('failed') ? 'text-red-600 font-bold' : 'text-[#0F1028] font-semibold'}>
                        {l.action}
                      </span>{' '}
                      <span className="text-[#64748B]">({l.actor_email})</span>
                    </div>
                    <span className="text-[10px] text-[#64748B] shrink-0">{new Date(l.created_at).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="fk-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0F1028]">16. Suspicious Activity Logs</h3>
              <div className="max-h-36 overflow-y-auto space-y-1.5">
                {(securityOverview?.suspiciousLogs || []).length === 0 ? (
                  <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 font-semibold">
                    🟢 Zero suspicious activity detected.
                  </div>
                ) : (
                  (securityOverview?.suspiciousLogs || []).map((s: any) => (
                    <div key={s.id} className="p-2 rounded-lg bg-red-50 border border-red-200 flex justify-between gap-2">
                      <div>
                        <strong className="text-red-700">{s.action}</strong> • {s.actor_email}
                      </div>
                      <span className="text-[10px] text-red-600">{new Date(s.created_at).toLocaleString('en-IN')}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <h3 className="text-sm font-bold text-[#0F1028]">18. Security Audit Logs</h3>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Filter logs..."
                    value={secLogFilter}
                    onChange={(e) => setSecLogFilter(e.target.value)}
                    className="h-7 px-2 rounded border border-[#E2E8F0] w-32"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      exportToCsv(
                        'admin-royal-security-audit.csv',
                        (securityOverview?.auditLogs || []).map((a: any) => ({
                          Action: a.action,
                          Actor: a.actor_email,
                          Resource: a.resource,
                          IP: a.ip,
                          Time: a.created_at
                        }))
                      )
                    }
                    className="h-7 px-2.5 rounded border border-[#E2E8F0] bg-white font-semibold"
                  >
                    CSV
                  </button>
                </div>
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5">
                {(securityOverview?.auditLogs || [])
                  .filter(
                    (a: any) =>
                      !secLogFilter ||
                      `${a.action} ${a.actor_email} ${a.resource}`.toLowerCase().includes(secLogFilter.toLowerCase())
                  )
                  .map((a: any) => (
                    <div key={a.id} className="p-2 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] flex justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0F1028] truncate">{a.action}</div>
                        <div className="text-[10px] text-[#64748B] truncate">{a.actor_email} • {a.resource}</div>
                      </div>
                      <span className="text-[10px] text-[#64748B] shrink-0">{new Date(a.created_at).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: 18. WEBSITE HEALTH CHECK MONITOR (30 COMPONENTS + 16 FEATURES + HTTP GUIDE) */}
      {tab === 'health' && (
        <div className="space-y-5 text-xs">
          {/* Top Health Banner & Actions */}
          <div className="fk-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-base font-bold text-[#0F1028]">
                    <span>🟢 Website Health Check Monitor</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        healthReport?.overallStatus === 'critical'
                          ? 'bg-red-100 text-red-700'
                          : healthReport?.overallStatus === 'attention'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {healthReport?.overallStatus === 'critical'
                        ? '🔴 Issues Found'
                        : healthReport?.overallStatus === 'attention'
                          ? '🟡 Attention Needed'
                          : '🟢 All Healthy'}
                    </span>
                  </div>
                  <p className="text-[#64748B]">
                    30 Website Components + Live Product, Button, Payment, Broken Link/Image, Speed & Auto Health Check.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={scanningHealth}
                  onClick={() => runHealthScan(true, 'all')}
                  className="h-9 px-3.5 rounded-xl bg-[#6812F0] hover:bg-[#570FD0] text-white font-semibold flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" /> {scanningHealth ? 'Scanning...' : '🔍 Scan All Website'}
                </button>
                <button
                  type="button"
                  disabled={scanningHealth}
                  onClick={() => runHealthScan(true)}
                  className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${scanningHealth ? 'animate-spin' : ''}`} /> 🔁 Recheck
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToCsv(
                      'admin-royal-health-report.csv',
                      (healthReport?.components || []).map((c: any) => ({
                        No: c.no,
                        Component: c.component,
                        Status: c.statusText,
                        Result: c.resultLabel,
                        LatencyMs: c.latencyMs,
                        Detail: c.detail
                      }))
                    )
                  }
                  className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] bg-white font-semibold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToExcel(
                      'admin-royal-health-report.xls',
                      (healthReport?.components || []).map((c: any) => ({
                        No: c.no,
                        Component: c.component,
                        Status: c.statusText,
                        Result: c.resultLabel,
                        LatencyMs: c.latencyMs,
                        Detail: c.detail
                      }))
                    )
                  }
                  className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] bg-white font-semibold"
                >
                  Excel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToPrintPdf(
                      'Admin Royal Website Health Report',
                      (healthReport?.components || []).map((c: any) => ({
                        No: c.no,
                        Component: c.component,
                        Status: c.statusText,
                        Result: c.resultLabel,
                        SpeedMs: c.latencyMs
                      }))
                    )
                  }
                  className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] bg-white font-semibold"
                >
                  PDF
                </button>
              </div>
            </div>

            {/* 4 Live Summary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                <div className="text-green-700 font-semibold">🟢 Working Components</div>
                <div className="text-xl font-bold text-green-800">{healthReport?.summary?.workingCount ?? 0} / 30</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-amber-700 font-semibold">🟡 Verification / Check</div>
                <div className="text-xl font-bold text-amber-800">{healthReport?.summary?.checkCount ?? 0}</div>
              </div>
              <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                <div className="text-red-700 font-semibold">🔴 Critical Errors</div>
                <div className="text-xl font-bold text-red-800">{healthReport?.summary?.errorCount ?? 0}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <div className="text-[#64748B] font-semibold flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-[#6812F0]" /> Page / DB Speed</div>
                <div className="text-xl font-bold text-[#0F1028]">
                  {healthReport?.summary?.totalSpeedMs ?? 0} ms <span className="text-[11px] text-[#64748B]">(DB {healthReport?.summary?.dbLatencyMs ?? 1}ms)</span>
                </div>
              </div>
            </div>

            {/* Advanced Monitoring Features Toolbar (All 16 Tools) */}
            <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#0F1028]">Advanced Monitoring Checkers (16 Tools)</span>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span>🔄 Auto Health Check:</span>
                    <CustomSelect
                      size="sm"
                      align="right"
                      className="min-w-[135px]"
                      value={String(autoHealthMinutes)}
                      onChange={async (v) => {
                        const mins = Number(v);
                        setAutoHealthMinutes(mins);
                        const next = {
                          ...settings,
                          healthMonitor: { ...(settings.healthMonitor || {}), autoIntervalMinutes: mins, errorNotification: healthErrorAlert }
                        };
                        setSettings(next);
                        await saveSettings(next);
                      }}
                      options={[
                        { value: '0', label: 'Off' },
                        { value: '5', label: 'Every 5 min' },
                        { value: '15', label: 'Every 15 min' },
                        { value: '30', label: 'Every 30 min' },
                        { value: '60', label: 'Every 60 min' }
                      ]}
                    />
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={healthErrorAlert}
                      onChange={async (e) => {
                        const checked = e.target.checked;
                        setHealthErrorAlert(checked);
                        const next = {
                          ...settings,
                          healthMonitor: { ...(settings.healthMonitor || {}), autoIntervalMinutes: autoHealthMinutes, errorNotification: checked }
                        };
                        setSettings(next);
                        await saveSettings(next);
                      }}
                      className="accent-[#6812F0]"
                    />
                    🔔 Error Notification
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'All 30', cat: 'all' },
                  { label: '🛒 Product Checker', cat: 'pages' },
                  { label: '🔘 Button & 💳 Payment Checker', cat: 'payments' },
                  { label: '🔗 Broken Link & 🖼️ Image Checker', cat: 'media' },
                  { label: '🗄️ Database & Speed Checker', cat: 'infra' },
                  { label: '📜 Delivery & Policies', cat: 'delivery' }
                ].map((btn) => (
                  <button
                    key={btn.cat}
                    type="button"
                    onClick={() => setHealthCategoryFilter(btn.cat)}
                    className={`h-8 px-3 rounded-lg border font-semibold transition ${
                      healthCategoryFilter === btn.cat
                        ? 'bg-[#6812F0] text-white border-[#6812F0]'
                        : 'bg-white text-[#0F1028] border-[#E2E8F0] hover:bg-purple-50'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white font-semibold flex items-center gap-1 hover:bg-purple-50"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#6812F0]" /> 📱 Mobile Preview Test
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white font-semibold flex items-center gap-1 hover:bg-purple-50"
                >
                  <Monitor className="w-3.5 h-3.5 text-[#6812F0]" /> 💻 Desktop Preview Test
                </button>
              </div>
            </div>
          </div>

          {/* 30 Website Component Table + Filter Bar */}
          {(() => {
            const allComponents = (healthReport?.components || []) as Array<any>;
            const q = healthSearch.trim().toLowerCase();
            const filteredComponents = allComponents.filter((c) => {
              const catOk = healthCategoryFilter === 'all' || c.category === healthCategoryFilter;
              const sevOk = healthSeverityFilter === 'all' || c.severity === healthSeverityFilter;
              const searchOk =
                !q ||
                `${c.no} ${c.component} ${c.statusText} ${c.resultLabel} ${c.detail} ${c.category}`
                  .toLowerCase()
                  .includes(q);
              return catOk && sevOk && searchOk;
            });
            const hasActiveFilter =
              healthCategoryFilter !== 'all' || healthSeverityFilter !== 'all' || q.length > 0;

            return (
              <div className="fk-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#0F1028]">30 Website Components Health Status</h2>
                    <span className="px-2 py-0.5 rounded-md bg-[#F8F9FC] border border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                      Showing {filteredComponents.length} / {allComponents.length || 30}
                    </span>
                  </div>
                  <span className="text-[#64748B]">
                    Last scanned: {healthReport?.scannedAt ? new Date(healthReport.scannedAt).toLocaleString('en-IN') : 'Just now'}
                  </span>
                </div>

                {/* Filter Bar: Search + Result Status + Category + Reset */}
                <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={healthSearch}
                      onChange={(e) => setHealthSearch(e.target.value)}
                      placeholder="Filter component, No. (01-30), status (200, 404)..."
                      className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#E2E8F0] bg-white text-[#0F1028]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-lg border border-[#E2E8F0]">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'working', label: '🟢 Working' },
                      { id: 'check', label: '🟡 Check' },
                      { id: 'error', label: '🔴 Error' }
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setHealthSeverityFilter(s.id as 'all' | 'working' | 'check' | 'error')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition ${
                          healthSeverityFilter === s.id
                            ? 'bg-[#6812F0] text-white'
                            : 'text-[#64748B] hover:text-[#0F1028]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <CustomSelect
                    size="sm"
                    align="right"
                    className="min-w-[195px]"
                    value={healthCategoryFilter}
                    onChange={(v) => setHealthCategoryFilter(v)}
                    options={[
                      { value: 'all', label: 'All Categories' },
                      { value: 'pages', label: 'Pages' },
                      { value: 'payments', label: 'Payments & CTA' },
                      { value: 'media', label: 'Media (Images/Videos)' },
                      { value: 'delivery', label: 'Delivery & Email' },
                      { value: 'infra', label: 'Database, API, CSS/JS & Mobile' },
                      { value: 'policies', label: 'Policies & Contact' }
                    ]}
                  />

                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setHealthSearch('');
                        setHealthSeverityFilter('all');
                        setHealthCategoryFilter('all');
                      }}
                      className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-red-600 font-semibold hover:bg-red-50"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                        <th className="py-2 pr-3">No.</th>
                        <th className="py-2 pr-3">Website Component</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Result</th>
                        <th className="py-2 pr-3">Details</th>
                        <th className="py-2 text-right">🛠️ Troubleshooting</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredComponents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-[#64748B]">
                            No website components match the selected filter.
                          </td>
                        </tr>
                      ) : (
                        filteredComponents.map((c: any) => (
                          <React.Fragment key={c.no}>
                            <tr className="hover:bg-[#F8F9FC]">
                              <td className="py-2.5 pr-3 font-mono font-bold text-[#64748B]">{c.no}</td>
                              <td className="py-2.5 pr-3 font-bold text-[#0F1028]">{c.component}</td>
                              <td className="py-2.5 pr-3">
                                <span className="px-2 py-0.5 rounded bg-[#F8F9FC] border border-[#E2E8F0] font-semibold">
                                  {c.statusText}
                                </span>
                              </td>
                              <td className="py-2.5 pr-3 font-bold">{c.resultLabel}</td>
                              <td className="py-2.5 pr-3 text-[#64748B] max-w-xs truncate">{c.detail}</td>
                              <td className="py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setExpandedTroubleshoot(expandedTroubleshoot === c.no ? null : c.no)}
                                  className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white font-semibold inline-flex items-center gap-1"
                                >
                                  <Wrench className="w-3 h-3 text-[#6812F0]" /> Fix Guide
                                </button>
                              </td>
                            </tr>
                            {expandedTroubleshoot === c.no && (
                              <tr className="bg-amber-50/60">
                                <td colSpan={6} className="p-3 text-[#0F1028]">
                                  <strong>🛠️ Troubleshooting ({c.component}):</strong> {c.troubleshooting}{' '}
                                  <span className="text-[#64748B]">({c.detail})</span>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {/* HTTP Status Code Guide (12 Codes) + 📜 Error History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="fk-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0F1028]">HTTP Status Code की जानकारी (Reference Guide)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { code: '🟢 200 OK', desc: 'Page Successfully Open' },
                  { code: '🟢 201 Created', desc: 'Resource Successfully Created' },
                  { code: '🔵 301', desc: 'Permanent Redirect' },
                  { code: '🔵 302', desc: 'Temporary Redirect' },
                  { code: '🟡 400', desc: 'Bad Request' },
                  { code: '🟡 401', desc: 'Authentication Required' },
                  { code: '🟡 403', desc: 'Access Forbidden' },
                  { code: '🔴 404', desc: 'Page Not Found' },
                  { code: '🔴 500', desc: 'Internal Server Error' },
                  { code: '🔴 502', desc: 'Bad Gateway' },
                  { code: '🔴 503', desc: 'Service Unavailable / Maintenance' },
                  { code: '🔴 504', desc: 'Gateway Timeout' }
                ].map((item) => (
                  <div key={item.code} className="p-2 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] flex justify-between gap-2">
                    <strong className="text-[#0F1028]">{item.code}</strong>
                    <span className="text-[#64748B] text-right">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="fk-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0F1028]">📜 Error & Scan History</h2>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {(healthReport?.history || []).map((h: any) => (
                  <div key={h.id} className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0F1028]">
                        {h.workingCount}/30 Working • {h.checkCount} Check • {h.errorCount} Error
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {new Date(h.scannedAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                    {h.issues?.length > 0 && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                        {h.issues.map((iss: any) => `${iss.no}. ${iss.component} (${iss.statusText})`).join(' • ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile / Desktop Preview Modal */}
          {previewMode && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                  <div className="font-bold text-sm text-[#0F1028]">
                    {previewMode === 'mobile' ? '📱 Mobile Preview Test (390px)' : '💻 Desktop Preview Test (Full Width)'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(null)}
                    className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 bg-[#F8F9FC] p-4 flex justify-center overflow-auto">
                  <iframe
                    src="/?preview=1"
                    title="Website Health Preview"
                    className={`bg-white border border-[#E2E8F0] rounded-xl shadow ${
                      previewMode === 'mobile' ? 'w-[390px] h-[700px]' : 'w-full h-[700px]'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: DOMAIN SETTINGS (APP_URL, FRONTEND_URL, API_URL, CORS_ORIGIN + Connection Status) */}
      {tab === 'domain' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="fk-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#0EA5E9]" />
                <div>
                  <h2 className="text-base font-bold text-[#0F1028]">Domain Settings</h2>
                  <p className="text-[#64748B]">Configure custom domain, APP_URL, FRONTEND_URL, API_URL & CORS_ORIGIN without editing .env</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => applyDomainAutofill(domCfg.primaryDomain || 'yourstore.in')}
                className="h-8 px-3 rounded-lg border border-[#8543F8]/40 bg-[#FAF8FF] text-[#6812F0] font-semibold"
              >
                Auto-fill from Domain
              </button>
            </div>

            <div>
              <label className="block font-semibold text-[#0F1028] mb-1">Primary Domain</label>
              <input
                type="text"
                value={domCfg.primaryDomain || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    domain: e.target.value,
                    domainSettings: { ...domCfg, primaryDomain: e.target.value }
                  })
                }
                placeholder="yourstore.in"
                className="w-full h-10 px-3.5 rounded-full border border-[#E2E8F0] bg-white font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0F1028] mb-1">Website URL (APP_URL / FRONTEND_URL)</label>
              <input
                type="text"
                value={domCfg.websiteUrl || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    domainSettings: {
                      ...domCfg,
                      websiteUrl: e.target.value,
                      appUrl: e.target.value,
                      frontendUrl: e.target.value
                    }
                  })
                }
                placeholder="https://yourstore.in"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0F1028] mb-1">Admin Panel URL</label>
              <input
                type="text"
                value={domCfg.adminPanelUrl || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    domainSettings: { ...domCfg, adminPanelUrl: e.target.value }
                  })
                }
                placeholder={`https://yourstore.in${ADMIN_BASE_PATH}`}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0F1028] mb-1">Backend API URL (API_URL)</label>
              <input
                type="text"
                value={domCfg.apiUrl || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    domainSettings: { ...domCfg, apiUrl: e.target.value }
                  })
                }
                placeholder="https://yourstore.in/api"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0F1028] mb-1">CORS Allowed Origins (CORS_ORIGIN)</label>
              <input
                type="text"
                value={domCfg.corsOrigin || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    domainSettings: { ...domCfg, corsOrigin: e.target.value }
                  })
                }
                placeholder="https://yourstore.in"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white font-mono"
              />
              <p className="text-[11px] text-[#64748B] mt-1">
                Active immediately on the backend CORS middleware when you click Save Domain Settings (comma-separated for multiple origins).
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  const next = {
                    ...settings,
                    domain: domCfg.primaryDomain || settings.domain,
                    domainSettings: {
                      ...domCfg,
                      appUrl: domCfg.websiteUrl,
                      frontendUrl: domCfg.websiteUrl
                    }
                  };
                  setSettings(next);
                  await saveSettings(next);
                }}
                className="h-10 px-4 rounded-xl bg-[#6812F0] hover:bg-[#570FD0] text-white font-semibold flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" /> Save Domain Settings
              </button>
              <button
                type="button"
                disabled={verifyingDomain}
                onClick={async () => {
                  setVerifyingDomain(true);
                  try {
                    const res = await apiFetch<{ connectionStatus: any; settings: Record<string, any> }>(
                      '/api/admin/domain/verify',
                      {
                        method: 'POST',
                        body: JSON.stringify(domCfg)
                      }
                    );
                    if (res.settings) setSettings(res.settings);
                  } finally {
                    setVerifyingDomain(false);
                  }
                }}
                className="h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${verifyingDomain ? 'animate-spin' : ''}`} />
                {verifyingDomain ? 'Checking DNS & SSL...' : 'Verify Connection'}
              </button>
            </div>
          </div>

          {/* Connection Status + Live .env Preview */}
          <div className="space-y-5">
            <div className="fk-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F1028]">Connection Status</h3>
                {domConn.checkedAt && (
                  <span className="text-[11px] text-[#64748B]">
                    Checked: {new Date(domConn.checkedAt).toLocaleString('en-IN')}
                  </span>
                )}
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {[
                  { label: 'Domain', val: domConn.domain || 'Not verified' },
                  { label: 'DNS Records', val: domConn.dnsRecords || 'Not verified' },
                  { label: 'SSL Certificate', val: domConn.sslCertificate || 'Not verified' },
                  { label: 'Hosting', val: domConn.hosting || 'Not verified' }
                ].map((row) => {
                  const isOk = String(row.val).toLowerCase().startsWith('verified');
                  return (
                    <div key={row.label} className="py-3 flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F1028]">{row.label}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold ${
                          isOk ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-[#64748B]'
                        }`}
                      >
                        {row.val}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="fk-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F1028]">Live Environment Configuration Preview</h3>
                <button
                  type="button"
                  onClick={() => {
                    const envTxt = `APP_URL=${domCfg.websiteUrl || ''}\nFRONTEND_URL=${domCfg.websiteUrl || ''}\nAPI_URL=${domCfg.apiUrl || ''}\nCORS_ORIGIN=${domCfg.corsOrigin || ''}`;
                    navigator.clipboard?.writeText(envTxt).catch(() => {});
                    emitAdminChangePopup('Domain Environment Config Copied');
                  }}
                  className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white font-semibold"
                >
                  Copy Config
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-[#0F1130] text-purple-100 font-mono text-[11px] overflow-x-auto leading-relaxed">
{`APP_URL=${domCfg.websiteUrl || 'https://yourstore.in'}
FRONTEND_URL=${domCfg.websiteUrl || 'https://yourstore.in'}
API_URL=${domCfg.apiUrl || 'https://yourstore.in/api'}
CORS_ORIGIN=${domCfg.corsOrigin || 'https://yourstore.in'}`}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: BACKUPS & SYSTEM STATUS */}
      {tab === 'backups' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="fk-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Content & Database Backups</h2>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/api/admin/backups/create', { method: 'POST', body: JSON.stringify({}) });
                  loadAll();
                }}
                className="h-9 px-3 rounded-lg bg-[#6812F0] text-white font-semibold"
              >
                Create Backup Now
              </button>
            </div>
            <p className="text-[#64748B]">Note: Raw payment API secrets are automatically excluded from downloadable backups.</p>
            <div className="space-y-2">
              {backups.map((b) => (
                <div key={b.id} className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{b.name}</div>
                    <div className="text-[#64748B]">{Math.round(b.sizeBytes / 1024)} KB • {new Date(b.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <a href={`/api/admin/backups/${b.id}/download`} className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white flex items-center gap-1">
                      <Download className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Restore website content from this backup?')) return;
                        await apiFetch(`/api/admin/backups/${b.id}/restore`, { method: 'POST' });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white flex items-center gap-1 font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="fk-card p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Database className="w-4 h-4 text-[#6812F0]" /> System & Infrastructure Status
            </div>
            {systemStatus && (
              <div className="space-y-2">
                {Object.entries(systemStatus).map(([k, v]) => (
                  <div key={k} className="flex justify-between p-2.5 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]">
                    <span className="capitalize text-[#64748B]">{k}</span>
                    <strong className="text-[#0F1028]">{String(v)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
