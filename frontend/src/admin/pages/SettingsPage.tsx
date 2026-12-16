import React, { useEffect, useState } from 'react';
import { Database, Download, KeyRound, Lock, RotateCcw, Save, Shield, UserPlus } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export function SettingsPage() {
  const [tab, setTab] = useState<'general' | 'thankyou' | 'security' | 'backups'>('general');
  const [settings, setSettings] = useState<Record<string, any> | null>(null);
  const [sessions, setSessions] = useState<Array<any>>([]);
  const [backups, setBackups] = useState<Array<any>>([]);
  const [systemStatus, setSystemStatus] = useState<Record<string, any> | null>(null);
  const [staff, setStaff] = useState<Array<any>>([]);

  // Password & 2FA states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpAuthUrl: string } | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [staffForm, setStaffForm] = useState({ name: '', email: '', password: '' });
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3200);
  };

  const loadAll = async () => {
    const [sRes, sessRes, bakRes, sysRes] = await Promise.all([
      apiFetch<{ settings: Record<string, any> }>('/api/admin/settings'),
      apiFetch<{ sessions: Array<any> }>('/api/auth/sessions'),
      apiFetch<{ backups: Array<any> }>('/api/admin/backups'),
      apiFetch<Record<string, any>>('/api/admin/system/status')
    ]);
    setSettings(sRes.settings);
    setSessions(sessRes.sessions || []);
    setBackups(bakRes.backups || []);
    setSystemStatus(sysRes);
    apiFetch<{ staff: Array<any> }>('/api/auth/staff')
      .then((r) => setStaff(r.staff || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveSettings = async () => {
    if (!settings) return;
    await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
    showToast('Settings saved successfully!');
  };

  if (!settings) return null;

  return (
    <div className="space-y-6 max-w-5xl">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Settings</h1>
          <p className="text-sm text-[#64748B]">General store configuration, Thank You page, Security & 2FA, Backups & System Status.</p>
        </div>
        {(tab === 'general' || tab === 'thankyou') && (
          <button
            type="button"
            onClick={saveSettings}
            className="h-10 px-4 rounded-xl bg-[#6812F0] hover:bg-[#570FD0] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2 text-xs font-semibold">
        {[
          { id: 'general', label: 'General & Social' },
          { id: 'thankyou', label: 'Thank You Page Builder' },
          { id: 'security', label: 'Security, 2FA & Staff' },
          { id: 'backups', label: 'Backup, Restore & System' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-xl transition ${
              tab === t.id ? 'bg-[#6812F0] text-white' : 'bg-white border border-[#E2E8F0] text-[#64748B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="fk-card p-5 space-y-3">
            <h2 className="text-sm font-bold">Store & Brand Information</h2>
            {[
              { k: 'storeName', l: 'Store Name' },
              { k: 'tagline', l: 'Tagline' },
              { k: 'contactEmail', l: 'Support Email' },
              { k: 'whatsappNumber', l: 'WhatsApp Number' },
              { k: 'copyrightText', l: 'Footer Copyright Text' }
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">Language</label>
                <select
                  value={settings.language || 'hi-en'}
                  onChange={(e) => setSettings({ ...settings, language: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0]"
                >
                  <option value="hi-en">Hindi + English (Hinglish)</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">Currency</label>
                <select
                  value={settings.currency || 'INR'}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0]"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="fk-card p-5 space-y-3">
            <h2 className="text-sm font-bold">Store Controls & Social Links</h2>
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FC]">
              <span className="font-medium">Guest Checkout (No Mandatory Login)</span>
              <input
                type="checkbox"
                checked={Boolean(settings.guestCheckoutEnabled)}
                onChange={(e) => setSettings({ ...settings, guestCheckoutEnabled: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FC]">
              <span className="font-medium">Maintenance Mode</span>
              <input
                type="checkbox"
                checked={Boolean(settings.maintenanceMode)}
                onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
              />
            </label>
            {['youtube', 'instagram', 'telegram', 'whatsapp'].map((net) => (
              <div key={net}>
                <label className="block font-semibold text-[#64748B] capitalize mb-1">{net} URL</label>
                <input
                  type="url"
                  value={settings.social?.[net] || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, social: { ...(settings.social || {}), [net]: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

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

      {tab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="fk-card p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <KeyRound className="w-4 h-4 text-[#6812F0]" /> Change Admin Password
            </div>
            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
            />
            <input
              type="password"
              placeholder="New Strong Password (min 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
            />
            <button
              type="button"
              onClick={async () => {
                await apiFetch('/api/auth/change-password', {
                  method: 'POST',
                  body: JSON.stringify({ currentPassword, newPassword })
                });
                setCurrentPassword('');
                setNewPassword('');
                showToast('Password updated!');
              }}
              className="h-9 px-4 rounded-lg bg-[#6812F0] text-white font-semibold"
            >
              Update Password
            </button>

            <hr className="border-[#E2E8F0]" />

            <div className="flex items-center gap-2 font-bold text-sm">
              <Shield className="w-4 h-4 text-[#6812F0]" /> Two-Factor Authentication (TOTP)
            </div>
            {!totpSetup ? (
              <button
                type="button"
                onClick={async () => {
                  const res = await apiFetch<{ secret: string; otpAuthUrl: string }>('/api/auth/2fa/setup', { method: 'POST' });
                  setTotpSetup(res);
                }}
                className="h-9 px-4 rounded-lg border border-[#6812F0] text-[#6812F0] font-semibold"
              >
                Setup 2FA Authenticator
              </button>
            ) : (
              <div className="space-y-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <div>Secret Key: <code className="font-mono font-bold">{totpSetup.secret}</code></div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter 6-digit code"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-[#E2E8F0]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch('/api/auth/2fa/enable', { method: 'POST', body: JSON.stringify({ code: totpCode }) });
                      setTotpSetup(null);
                      showToast('2FA enabled!');
                    }}
                    className="h-9 px-3 rounded-lg bg-[#22C55E] text-white font-semibold"
                  >
                    Enable 2FA
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="fk-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Lock className="w-4 h-4 text-[#6812F0]" /> Active Sessions ({sessions.filter((s) => !s.revoked).length})
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/api/auth/logout-all', { method: 'POST' });
                  window.location.href = '/admin/login';
                }}
                className="text-red-600 font-semibold hover:underline"
              >
                Logout All Devices
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1.5">
              {sessions.slice(0, 6).map((s) => (
                <div key={s.id} className="p-2 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] flex justify-between">
                  <span className="truncate max-w-[200px]">{s.user_agent || 'Browser Session'}</span>
                  <span className={s.revoked ? 'text-slate-400' : 'text-[#16A34A] font-semibold'}>
                    {s.revoked ? 'Revoked' : 'Active'}
                  </span>
                </div>
              ))}
            </div>

            <hr className="border-[#E2E8F0]" />
            <div className="flex items-center gap-2 font-bold text-sm">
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
                showToast('Staff account added');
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
                  showToast('Backup created (raw payment secrets safely excluded)');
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
                        showToast('Website restored from backup!');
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
