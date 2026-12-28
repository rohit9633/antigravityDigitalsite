import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Calendar,
  CloudUpload,
  Copy,
  Download,
  Info,
  Pencil,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Upload,
  Users,
  Wallet
} from 'lucide-react';
import type { ButtonConfig, ThemeDefinition } from '../../../../shared/types';
import { apiFetch, emitAdminChangePopup } from '../../lib/api';
import { exportToCsv, exportToExcel, exportToPrintPdf } from '../../lib/exportUtils';
import { CustomSelect } from '../components/CustomSelect';
import { adminRoute } from '../adminConfig';

interface ChartPoint {
  label: string;
  fullTime?: string;
  sales: number;
  orders: number;
  visitors: number;
}

interface DashboardResponse {
  range: string;
  granularity: 'hour' | 'day' | 'month';
  startDate: string;
  endDate: string;
  summary: {
    revenue: number;
    orders: number;
    paidOrders: number;
    pendingOrders: number;
    failedOrders: number;
    refundedOrders: number;
    visitors: number;
    uniqueVisitors: number;
    buyNowClicks: number;
    conversionRate: number;
    totalProducts: number;
    totalCustomers: number;
    totalDownloads: number;
  };
  salesChart: ChartPoint[];
  hourlyBreakdown?: ChartPoint[];
  trafficSources: Array<{ source: string; count: number }>;
  devices: Array<{ device: string; count: number }>;
  gatewayStats: Array<{ gateway: string; count: number; revenue: number }>;
  topProducts: Array<{ name: string; sales: number; revenue: number }>;
  recentOrders: Array<{
    id: string;
    order_number: string;
    product_name: string;
    customer_name: string;
    amount: number;
    status: string;
    gateway: string;
  }>;
  themes: ThemeDefinition[];
  themeLiveMode?: 'single' | 'multiple';
  primaryBuyButton: ButtonConfig | null;
}

function MiniSparkline() {
  return (
    <svg viewBox="0 0 80 28" className="w-16 h-7 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="fkSpark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8543F8" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#8543F8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M2 24 C18 22, 26 14, 42 18 C54 21, 64 9, 76 5 L76 28 L2 28 Z" fill="url(#fkSpark)" />
      <path d="M2 24 C18 22, 26 14, 42 18 C54 21, 64 9, 76 5" fill="none" stroke="#8543F8" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="76" cy="5" r="2.8" fill="#6722DD" />
    </svg>
  );
}

function toYmdInput(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function CustomSalesTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: ChartPoint }> }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#0F1130] text-white px-3.5 py-2.5 text-xs shadow-xl border border-white/10 space-y-1">
      <div className="font-bold text-purple-200">{pt.fullTime || pt.label}</div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-300">Revenue:</span>
        <strong className="text-white">₹{Number(pt.sales || 0).toLocaleString('en-IN')}</strong>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-300">Orders:</span>
        <strong className="text-[#22C55E]">{pt.orders ?? 0}</strong>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-300">Visitors:</span>
        <strong className="text-sky-300">{pt.visitors ?? 0}</strong>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [range, setRange] = useState<'today' | '7d' | '30d' | '12m' | 'custom'>('7d');
  const [customStart, setCustomStart] = useState(() => toYmdInput(new Date(Date.now() - 6 * 86400000)));
  const [customEnd, setCustomEnd] = useState(() => toYmdInput(new Date()));
  const [granularity, setGranularity] = useState<'auto' | 'hour' | 'day' | 'month'>('auto');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'reports'>('overview');
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  // Right-side Quick Edit Buy Now Button state
  const [buttonText, setButtonText] = useState('Buy Now – ₹99');
  const [redirectUrl, setRedirectUrl] = useState('https://rzp.io/rzp/oXtrwnC');
  const [applyToAll, setApplyToAll] = useState(true);
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [buttonColor, setButtonColor] = useState('#22C55E');
  const [savingBtn, setSavingBtn] = useState(false);

  const showToast = (msg: string) => {
    emitAdminChangePopup(msg);
  };

  const loadDashboard = async (
    r = range,
    g = granularity,
    sDate = customStart,
    eDate = customEnd
  ) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ range: r, granularity: g });
      if (r === 'custom') {
        if (sDate) qs.set('startDate', sDate);
        if (eDate) qs.set('endDate', eDate);
      }
      const res = await apiFetch<DashboardResponse>(`/api/admin/dashboard?${qs.toString()}`);
      setData(res);
      if (res.primaryBuyButton) {
        setButtonText(res.primaryBuyButton.text);
        setRedirectUrl(res.primaryBuyButton.redirectUrl || 'https://rzp.io/rzp/oXtrwnC');
        setOpenInNewTab(res.primaryBuyButton.openInNewTab);
        setButtonColor(res.primaryBuyButton.backgroundColor || '#22C55E');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(range, granularity, customStart, customEnd);
  }, [range, granularity]);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await apiFetch('/api/admin/builder/publish', {
        method: 'POST',
        body: JSON.stringify({ pageSlug: 'home' })
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const handleActivateTheme = async (themeId: string) => {
    try {
      await apiFetch(`/api/admin/themes/${themeId}/activate`, { method: 'POST' });
      await loadDashboard(range);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Theme activation failed');
    }
  };

  const handleSaveQuickButton = async () => {
    setSavingBtn(true);
    try {
      await apiFetch('/api/admin/buttons/global-apply', {
        method: 'POST',
        body: JSON.stringify({
          text: buttonText,
          redirectUrl,
          backgroundColor: buttonColor,
          openInNewTab,
          applyToAll,
          confirmPriceMismatch: true
        })
      });
      await loadDashboard(range);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save button');
    } finally {
      setSavingBtn(false);
    }
  };

  const handlePasteOrCopyUrl = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.startsWith('http')) {
        setRedirectUrl(clip);
        showToast('Pasted URL from clipboard');
        return;
      }
    } catch {
      // fallback copy
    }
    await navigator.clipboard?.writeText(redirectUrl).catch(() => {});
    showToast('Copied URL to clipboard');
  };

  const exportRows = (data?.recentOrders || []).map((o) => ({
    Order: o.order_number,
    Product: o.product_name,
    Customer: o.customer_name,
    Amount: o.amount,
    Gateway: o.gateway,
    Status: o.status
  }));

  const themes = data?.themes || [];
  const featuredThemes = themes.slice(0, 2);

  return (
    <div className="space-y-4">
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        {/* CENTER AREA */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Heading + Date Range + Publish */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-[26px] font-bold tracking-tight text-[#0F1028]">Dashboard</h1>

              <div className="flex flex-wrap items-center gap-2.5">
                <CustomSelect
                  value={range}
                  onChange={(val) => setRange(val as 'today' | '7d' | '30d' | '12m' | 'custom')}
                  icon={<Calendar className="w-4 h-4" />}
                  className="min-w-[165px]"
                  options={[
                    { value: 'today', label: 'Today (Hourly)' },
                    { value: '7d', label: 'Last 7 days' },
                    { value: '30d', label: 'Last 30 days' },
                    { value: '12m', label: 'Last 12 months' },
                    { value: 'custom', label: 'Custom Date' }
                  ]}
                />

                <button
                  onClick={handlePublish}
                  disabled={publishing}
                  className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-[13.5px] font-semibold flex items-center gap-2 shadow-sm transition disabled:opacity-60"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>{publishing ? 'Publishing...' : 'Publish'}</span>
                </button>
              </div>
            </div>

            {range === 'custom' && (
              <div className="fk-card p-3 flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-semibold text-[#0F1028]">Custom Date Range:</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#64748B]">From</span>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F1028] font-medium"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#64748B]">To</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F1028] font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await loadDashboard('custom', granularity, customStart, customEnd);
                    showToast(`Date Filter Applied: ${customStart} to ${customEnd}`);
                  }}
                  className="h-8 px-3.5 rounded-lg bg-[#6722DD] hover:bg-[#5A1BC8] text-white font-semibold"
                >
                  Apply Date
                </button>
                {data?.startDate && (
                  <span className="text-[#64748B] ml-auto">
                    Showing: <strong className="text-[#0F1028]">{data.startDate}</strong> to{' '}
                    <strong className="text-[#0F1028]">{data.endDate}</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 3 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="fk-card p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#64748B]">Revenue</div>
                    <div className="text-xl font-bold text-[#0F1028]">
                      ₹{(data?.summary.revenue ?? 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#22C55E]/12 text-[#16A34A]">
                  <TrendingUp className="w-3 h-3" /> {data?.summary.paidOrders ?? 0} paid
                </span>
                <MiniSparkline />
              </div>
            </div>

            <div className="fk-card p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
                    <ShoppingCart className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#64748B]">Orders</div>
                    <div className="text-xl font-bold text-[#0F1028]">{data?.summary.orders ?? 0}</div>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#22C55E]/12 text-[#16A34A]">
                  <TrendingUp className="w-3 h-3" /> {data?.summary.conversionRate ?? 0}% conv
                </span>
                <MiniSparkline />
              </div>
            </div>

            <div className="fk-card p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#64748B]">Visitors</div>
                    <div className="text-xl font-bold text-[#0F1028]">{data?.summary.visitors ?? 0}</div>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#22C55E]/12 text-[#16A34A]">
                  <TrendingUp className="w-3 h-3" /> {data?.summary.buyNowClicks ?? 0} clicks
                </span>
                <MiniSparkline />
              </div>
            </div>
          </div>

          {/* Sales Overview Chart Card */}
          <div className="fk-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[17px] font-bold text-[#0F1028]">Sales overview</h2>
                <div className="flex bg-[#F8F9FC] p-0.5 rounded-lg border border-[#E2E8F0] text-xs">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-2.5 py-1 rounded-md font-medium transition ${
                      activeTab === 'overview' ? 'bg-white text-[#6722DD] shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    Chart
                  </button>
                  <button
                    onClick={() => setActiveTab('reports')}
                    className={`px-2.5 py-1 rounded-md font-medium transition ${
                      activeTab === 'reports' ? 'bg-white text-[#6722DD] shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    Detailed Reports
                  </button>
                </div>

                {/* Time / Hour / Day / Month Granularity Switcher */}
                <div className="flex bg-[#F8F9FC] p-0.5 rounded-lg border border-[#E2E8F0] text-[11px]">
                  {[
                    { id: 'auto', label: 'Auto' },
                    { id: 'hour', label: 'Hourly (24h)' },
                    { id: 'day', label: 'Daily' },
                    { id: 'month', label: 'Monthly' }
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGranularity(g.id as 'auto' | 'hour' | 'day' | 'month')}
                      className={`px-2 py-1 rounded-md font-semibold transition ${
                        granularity === g.id ? 'bg-white text-[#6722DD] shadow-xs' : 'text-[#64748B]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <button
                  onClick={() => exportToCsv('admin-royal-sales-report.csv', exportRows)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#0F1028] font-medium flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  onClick={() => exportToExcel('admin-royal-sales-report.xls', exportRows)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#0F1028] font-medium"
                >
                  Excel
                </button>
                <button
                  onClick={() => exportToPrintPdf('Admin Royal Sales Report', exportRows)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#0F1028] font-medium"
                >
                  PDF
                </button>
              </div>
            </div>

            {activeTab === 'overview' ? (
              <div className="h-[245px] w-full">
                {loading ? (
                  <div className="h-full rounded-xl bg-[#F8F9FC] animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data?.salesChart || []} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="fkAreaPurple" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8543F8" stopOpacity={0.42} />
                          <stop offset="95%" stopColor="#8543F8" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#64748B', fontSize: 11 }}
                        interval="preserveStartEnd"
                        minTickGap={14}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomSalesTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="sales"
                        name="Revenue (₹)"
                        stroke="#7C3AED"
                        strokeWidth={2.6}
                        fill="url(#fkAreaPurple)"
                        dot={{ r: 4, fill: '#FFFFFF', stroke: '#7C3AED', strokeWidth: 2.2 }}
                        activeDot={{ r: 6, fill: '#6722DD', stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="font-semibold text-[#0F1028] mb-2">Order Breakdown</div>
                  <div className="space-y-1.5 text-[#64748B]">
                    <div className="flex justify-between"><span>Successful:</span><strong className="text-[#16A34A]">{data?.summary.paidOrders}</strong></div>
                    <div className="flex justify-between"><span>Pending:</span><strong className="text-[#F59E0B]">{data?.summary.pendingOrders}</strong></div>
                    <div className="flex justify-between"><span>Failed:</span><strong className="text-[#EF4444]">{data?.summary.failedOrders}</strong></div>
                    <div className="flex justify-between"><span>Refunded:</span><strong>{data?.summary.refundedOrders}</strong></div>
                    <div className="flex justify-between"><span>Downloads:</span><strong>{data?.summary.totalDownloads}</strong></div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="font-semibold text-[#0F1028] mb-2">Traffic & Devices</div>
                  <div className="space-y-1.5 text-[#64748B]">
                    {(data?.trafficSources || []).map((s) => (
                      <div key={s.source} className="flex justify-between capitalize">
                        <span>{s.source}</span>
                        <strong className="text-[#0F1028]">{s.count}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="font-semibold text-[#0F1028] mb-2">Top Products</div>
                  <div className="space-y-1.5 text-[#64748B]">
                    {(data?.topProducts || []).slice(0, 4).map((p) => (
                      <div key={p.name} className="flex justify-between gap-2">
                        <span className="truncate">{p.name}</span>
                        <strong className="text-[#0F1028] shrink-0">₹{p.revenue}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 24-Hour Time Activity Strip */}
                <div className="md:col-span-3 p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-[#0F1028]">
                      Hourly Time Breakdown (00:00 – 23:00 • {data?.startDate} to {data?.endDate})
                    </span>
                    <span className="text-[11px] text-[#64748B]">All 24 Hours</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
                    {(data?.hourlyBreakdown || []).map((hr) => (
                      <div
                        key={hr.label}
                        className={`p-2 rounded-lg border text-[11px] ${
                          hr.sales > 0 || hr.orders > 0 || hr.visitors > 0
                            ? 'bg-purple-50 border-purple-200'
                            : 'bg-white border-[#E2E8F0]'
                        }`}
                      >
                        <div className="font-bold text-[#0F1028]">{hr.label}</div>
                        <div className="text-[#6722DD] font-semibold">₹{hr.sales}</div>
                        <div className="text-[#64748B]">
                          {hr.orders} ord • {hr.visitors} vis
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Theme Manager Card */}
          <div className="fk-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[17px] font-bold text-[#0F1028]">Theme Manager</h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      data?.themeLiveMode === 'multiple'
                        ? 'bg-[#22C55E]/15 text-[#16A34A]'
                        : 'bg-[#F3EDFF] text-[#6722DD]'
                    }`}
                  >
                    {data?.themeLiveMode === 'multiple'
                      ? `● ${themes.filter((t) => t.active || t.liveEnabled).length} Themes Live`
                      : 'Single Live Mode'}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">Choose, upload, or run single/multiple themes live on one domain.</p>
              </div>
              <button
                onClick={() => navigate(adminRoute('themes'))}
                className="h-9 px-3.5 rounded-xl border border-[#8543F8]/40 text-[#6722DD] hover:bg-[#8543F8]/5 text-[13px] font-semibold flex items-center gap-2 transition"
              >
                <Upload className="w-4 h-4" />
                <span>Manage / Upload ZIP</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {featuredThemes.map((t, idx) => {
                const isLive = t.active || (data?.themeLiveMode === 'multiple' && Boolean(t.liveEnabled));
                return (
                <div
                  key={t.id}
                  onClick={() => handleActivateTheme(t.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleActivateTheme(t.id)}
                  className={`relative rounded-xl p-4 cursor-pointer transition border-2 ${
                    isLive
                      ? 'border-[#22C55E] bg-[#F0FDF4]/60 shadow-[0_4px_16px_rgba(34,197,94,0.14)]'
                      : 'border-[#E2E8F0] hover:border-[#8543F8]/50 bg-white'
                  }`}
                >
                  {isLive && (
                    <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-[#22C55E] text-white text-[11px] font-bold shadow-xs inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {t.active ? 'LIVE' : 'LIVE (/t)'}
                    </span>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#64748B] mb-1">{t.name}</div>
                      <div className="text-sm font-bold text-[#0F1028] leading-snug">
                        {idx === 0 ? 'Premium Digital Courses' : 'High-Quality Digital Books'}
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-1 line-clamp-2">{t.tagline}</p>
                      <span
                        className={`inline-block mt-3 px-2.5 py-1 rounded-md text-[11px] font-semibold text-white ${
                          isLive ? 'bg-[#22C55E]' : ''
                        }`}
                        style={isLive ? undefined : { backgroundColor: t.palette.primary }}
                      >
                        {t.active ? '✓ Live Now →' : isLive ? '● Live on Domain →' : 'Activate Theme →'}
                      </span>
                    </div>
                    <div
                      className="w-20 h-24 rounded-lg shrink-0 flex items-center justify-center text-white text-[10px] font-bold p-2 text-center shadow-md"
                      style={{
                        background: `linear-gradient(135deg, ${t.palette.primary}, ${t.palette.bg})`
                      }}
                    >
                      {t.name}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* Quick Monitor & Security Strip */}
          <div className="fk-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shrink-0" />
              <div>
                <div className="text-sm font-bold text-[#0F1028]">🟢 Website Health Check Monitor & Security</div>
                <div className="text-xs text-[#64748B]">
                  Scan all 30 website components, HTTP status codes, speed & 20 security controls.
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate(adminRoute('settings?tab=health'))}
                className="h-9 px-3.5 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold"
              >
                Open Health Monitor (30)
              </button>
              <button
                type="button"
                onClick={() => navigate(adminRoute('settings?tab=security'))}
                className="h-9 px-3.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#0F1028] text-xs font-semibold"
              >
                Security Settings (20)
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL — Edit Buy Now button */}
        <aside className="w-full xl:w-[330px] shrink-0 fk-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-[#0F1028]" />
            <h2 className="text-[17px] font-bold text-[#0F1028]">Edit Buy Now button</h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Button text</label>
            <input
              type="text"
              value={buttonText}
              onChange={(e) => setButtonText(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm text-[#0F1028] focus:outline-none focus:border-[#8543F8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Redirect URL</label>
            <div className="relative flex items-center">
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
                className="w-full h-10 pl-3 pr-10 rounded-xl border border-[#E2E8F0] text-sm text-[#0F1028] focus:outline-none focus:border-[#8543F8]"
              />
              <button
                type="button"
                onClick={handlePasteOrCopyUrl}
                title="Paste or copy URL"
                className="absolute right-2.5 text-[#64748B] hover:text-[#6722DD]"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#0F1028]">
                <button
                  type="button"
                  role="switch"
                  aria-checked={applyToAll}
                  onClick={() => setApplyToAll((v) => !v)}
                  className={`w-10 h-6 rounded-full transition relative ${applyToAll ? 'bg-[#7C3AED]' : 'bg-slate-300'}`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                      applyToAll ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span>Apply to all buttons</span>
              </div>
              <span title="Updates all mapped purchase CTA buttons across your landing pages">
                <Info className="w-4 h-4 text-[#64748B]" />
              </span>
            </div>

            <div className="flex items-center gap-2 text-[13px] font-medium text-[#0F1028]">
              <button
                type="button"
                role="switch"
                aria-checked={openInNewTab}
                onClick={() => setOpenInNewTab((v) => !v)}
                className={`w-10 h-6 rounded-full transition relative ${openInNewTab ? 'bg-[#7C3AED]' : 'bg-slate-300'}`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                    openInNewTab ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
              <span>Open in new tab</span>
            </div>
          </div>

          {/* Button Color */}
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Button color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={buttonColor}
                onChange={(e) => setButtonColor(e.target.value)}
                className="w-11 h-10 p-1 rounded-xl border border-[#E2E8F0] cursor-pointer bg-white"
              />
              <input
                type="text"
                value={buttonColor}
                onChange={(e) => setButtonColor(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono uppercase focus:outline-none focus:border-[#8543F8]"
              />
            </div>
          </div>

          {/* Live Preview */}
          <div className="pt-1">
            <label className="block text-xs font-medium text-[#64748B] mb-2">Preview</label>
            <a
              href={redirectUrl}
              target={openInNewTab ? '_blank' : '_self'}
              rel="noreferrer"
              style={{ backgroundColor: buttonColor }}
              className="w-full h-12 rounded-xl text-white font-semibold text-[15px] flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{buttonText || 'Buy Now – ₹99'}</span>
            </a>
          </div>

          <button
            type="button"
            onClick={handleSaveQuickButton}
            disabled={savingBtn}
            className="w-full h-11 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white font-semibold text-sm transition shadow-sm disabled:opacity-60"
          >
            {savingBtn ? 'Saving...' : 'Save changes'}
          </button>
        </aside>
      </div>
    </div>
  );
}
