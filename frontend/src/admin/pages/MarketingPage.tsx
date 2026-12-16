import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Globe, Share2, TrendingUp } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface MarketingSettings {
  metaPixel: { enabled: boolean; pixelId: string; status: string };
  metaCapi: { enabled: boolean; pixelId: string; hasAccessToken?: boolean; testEventCode: string; status: string };
  googleAnalytics: { enabled: boolean; measurementId: string; status: string };
  googleTagManager: { enabled: boolean; containerId: string; status: string };
  googleAds: { enabled: boolean; conversionId: string; conversionLabel: string; status: string };
  utmDefaults: { source: string; medium: string; campaign: string };
  cookieConsentEnabled: boolean;
  abTestEnabled: boolean;
  abVariantSplit: number;
  affiliates: Array<{ id: string; name: string; code: string; commissionPct: number; clicks: number; sales: number; earned: number }>;
}

export function MarketingPage() {
  const [settings, setSettings] = useState<MarketingSettings | null>(null);
  const [analytics, setAnalytics] = useState<{
    summary: { visitors: number; buyNowClicks: number; conversionRate: number; revenue: number };
    trafficSources: Array<{ source: string; count: number }>;
    devices: Array<{ device: string; count: number }>;
  } | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 2800);
  };

  useEffect(() => {
    apiFetch<{ marketing: MarketingSettings; analytics: typeof analytics }>('/api/admin/marketing').then((res) => {
      setSettings(res.marketing);
      setAnalytics(res.analytics);
    });
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    await apiFetch('/api/admin/marketing', { method: 'PUT', body: JSON.stringify(settings) });
    showToast('Marketing & tracking settings saved!');
  };

  if (!settings) return null;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Marketing & Analytics</h1>
          <p className="text-sm text-[#64748B]">
            Configure Meta Pixel, Conversions API, Google Analytics, Tag Manager, UTM & Affiliates.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4" /> Save Marketing Settings
        </button>
      </div>

      {/* Analytics KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fk-card p-4">
          <div className="text-xs text-[#64748B]">30d Visitors</div>
          <div className="text-xl font-bold mt-1">{analytics?.summary.visitors ?? 0}</div>
        </div>
        <div className="fk-card p-4">
          <div className="text-xs text-[#64748B]">Buy Now Clicks</div>
          <div className="text-xl font-bold mt-1">{analytics?.summary.buyNowClicks ?? 0}</div>
        </div>
        <div className="fk-card p-4">
          <div className="text-xs text-[#64748B]">Verified Conversion Rate</div>
          <div className="text-xl font-bold mt-1 text-[#16A34A]">{analytics?.summary.conversionRate ?? 0}%</div>
        </div>
        <div className="fk-card p-4">
          <div className="text-xs text-[#64748B]">Verified Revenue</div>
          <div className="text-xl font-bold mt-1">₹{analytics?.summary.revenue ?? 0}</div>
        </div>
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="fk-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <TrendingUp className="w-4 h-4 text-[#6722DD]" /> Meta Pixel & Conversions API
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={settings.metaPixel.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    metaPixel: {
                      ...settings.metaPixel,
                      enabled: e.target.checked,
                      status: e.target.checked && settings.metaPixel.pixelId ? 'Active' : 'Disconnected'
                    }
                  })
                }
              />
              <span>Enable</span>
            </label>
          </div>
          <input
            type="text"
            value={settings.metaPixel.pixelId}
            onChange={(e) => setSettings({ ...settings, metaPixel: { ...settings.metaPixel, pixelId: e.target.value } })}
            placeholder="Meta Pixel ID (e.g. 123456789012345)"
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
          />
          <input
            type="text"
            value={settings.metaCapi.testEventCode}
            onChange={(e) => setSettings({ ...settings, metaCapi: { ...settings.metaCapi, testEventCode: e.target.value } })}
            placeholder="CAPI Test Event Code (optional, e.g. TEST12345)"
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
          />
          <p className="text-[#64748B]">
            Verified Purchase events fire strictly after server-side payment verification — never on simple button clicks.
          </p>
        </div>

        <div className="fk-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <BarChart3 className="w-4 h-4 text-[#6722DD]" /> Google Analytics 4 & Tag Manager
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={settings.googleAnalytics.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    googleAnalytics: { ...settings.googleAnalytics, enabled: e.target.checked }
                  })
                }
              />
              <span>Enable GA4</span>
            </label>
          </div>
          <input
            type="text"
            value={settings.googleAnalytics.measurementId}
            onChange={(e) =>
              setSettings({ ...settings, googleAnalytics: { ...settings.googleAnalytics, measurementId: e.target.value } })
            }
            placeholder="GA4 Measurement ID (G-XXXXXXXXXX)"
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
          />
          <input
            type="text"
            value={settings.googleTagManager.containerId}
            onChange={(e) =>
              setSettings({
                ...settings,
                googleTagManager: { ...settings.googleTagManager, containerId: e.target.value, enabled: Boolean(e.target.value) }
              })
            }
            placeholder="GTM Container ID (GTM-XXXXXXX)"
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
          />
          <label className="flex items-center gap-2 font-medium pt-1">
            <input
              type="checkbox"
              checked={settings.cookieConsentEnabled}
              onChange={(e) => setSettings({ ...settings, cookieConsentEnabled: e.target.checked })}
            />
            <span>Show Cookie Consent banner on storefront</span>
          </label>
        </div>
      </div>

      {/* Affiliates & Traffic Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="fk-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Share2 className="w-4 h-4 text-[#6722DD]" /> Affiliate Partners
          </div>
          {settings.affiliates.map((a) => (
            <div key={a.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
              <div>
                <div className="font-bold">{a.name}</div>
                <div className="text-[#64748B]">Code: {a.code} • {a.commissionPct}% commission</div>
              </div>
              <div className="text-right">
                <div className="font-bold">₹{a.earned}</div>
                <div className="text-[#64748B]">{a.sales} sales / {a.clicks} clicks</div>
              </div>
            </div>
          ))}
        </div>

        <div className="fk-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Globe className="w-4 h-4 text-[#6722DD]" /> Traffic & Device Breakdown
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-1">
              <div className="font-semibold mb-1">Sources</div>
              {(analytics?.trafficSources || []).map((s) => (
                <div key={s.source} className="flex justify-between capitalize">
                  <span>{s.source}</span>
                  <strong>{s.count}</strong>
                </div>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-1">
              <div className="font-semibold mb-1">Devices</div>
              {(analytics?.devices || []).map((d) => (
                <div key={d.device} className="flex justify-between capitalize">
                  <span>{d.device}</span>
                  <strong>{d.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
