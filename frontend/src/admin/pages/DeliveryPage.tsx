import React, { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileLock2,
  Mail,
  RefreshCw,
  Search
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { exportToCsv } from '../../lib/exportUtils';
import { CustomSelect } from '../components/CustomSelect';

interface DeliveryPermissionRow {
  token: string;
  order_id: string;
  order_number?: string;
  product_id: string;
  product_name?: string;
  customer_name?: string;
  customer_email: string;
  delivery_method: string;
  file_path: string;
  downloads_used: number;
  download_limit: number;
  expires_at: string;
  revoked: number;
  created_at: string;
  last_downloaded_at?: string | null;
  last_user_agent?: string | null;
  last_ip?: string | null;
}

interface DownloadLogRow {
  id: string;
  token: string;
  order_id: string;
  order_number?: string;
  customer_name?: string;
  customer_email?: string;
  product_name?: string;
  delivery_method?: string;
  file_path?: string;
  ip_address: string;
  user_agent?: string;
  downloaded_at: string;
}

function formatMethodLabel(method?: string) {
  if (method === 'google_drive') return 'Google Drive';
  if (method === 'course_access') return 'Course Access';
  if (method === 'email_only') return 'Email Link';
  return 'Protected File';
}

export function DeliveryPage() {
  const [permissions, setPermissions] = useState<DeliveryPermissionRow[]>([]);
  const [logs, setLogs] = useState<DownloadLogRow[]>([]);
  const [outbox, setOutbox] = useState<Array<{ id: string; to_email: string; subject: string; status: string; created_at: string }>>([]);
  const [privateFiles, setPrivateFiles] = useState<string[]>([]);
  const [tab, setTab] = useState<'tracker' | 'permissions' | 'logs' | 'emails'>('tracker');
  const [trackerQuery, setTrackerQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3000);
  };

  const loadData = async () => {
    const res = await apiFetch<{
      permissions: DeliveryPermissionRow[];
      logs: DownloadLogRow[];
      outbox: Array<{ id: string; to_email: string; subject: string; status: string; created_at: string }>;
      privateFiles: string[];
    }>('/api/admin/delivery');
    setPermissions(res.permissions || []);
    setLogs(res.logs || []);
    setOutbox(res.outbox || []);
    setPrivateFiles(res.privateFiles || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRevoke = async (token: string) => {
    await apiFetch(`/api/admin/delivery/${token}/revoke`, { method: 'POST' });
    await loadData();
    showToast('Download access revoked');
  };

  const handleResend = async (orderId: string) => {
    await apiFetch(`/api/admin/delivery/${orderId}/resend`, { method: 'POST' });
    await loadData();
    showToast('Delivery email queued / resent');
  };

  const filteredTracker = permissions.filter((p) => {
    const q = trackerQuery.trim().toLowerCase();
    const matchesQ =
      !q ||
      (p.customer_name || '').toLowerCase().includes(q) ||
      p.customer_email.toLowerCase().includes(q) ||
      (p.product_name || '').toLowerCase().includes(q) ||
      p.file_path.toLowerCase().includes(q);
    const matchesMethod = methodFilter === 'all' || p.delivery_method === methodFilter;
    return matchesQ && matchesMethod;
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Automatic Product Delivery</h1>
          <p className="text-sm text-[#64748B]">
            Track who downloaded which product and how, manage tokenized downloads, Google Drive access & email delivery logs.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-[#F8F9FC] border border-[#E2E8F0] px-3 py-2 rounded-xl">
          <FileLock2 className="w-4 h-4 text-[#6722DD]" />
          <span>
            <strong>{privateFiles.length}</strong> protected files in private storage
          </span>
        </div>
      </div>

      {/* Segmented Control Tab Bar */}
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#F8F9FC] border border-[#E2E8F0] text-xs font-semibold">
        {(
          [
            { id: 'tracker', label: 'Product Download Tracker' },
            { id: 'permissions', label: 'Active Download Tokens' },
            { id: 'logs', label: 'Download History' },
            { id: 'emails', label: 'Email Delivery Outbox' }
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-xl transition cursor-pointer ${
              tab === item.id
                ? 'bg-[#6722DD] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#0F1028] hover:bg-white/70'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Product Download Tracker (Name, Date, Email, Download, Button) */}
      {tab === 'tracker' && (
      <section className="fk-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F1028]">Product Download Tracker</h2>
            <p className="text-xs text-[#64748B]">
              Track customer Name, Date & Time, Email, how the Product was Downloaded, and quick action buttons.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'framekit-download-tracker.csv',
                filteredTracker.map((r) => ({
                  Name: r.customer_name || 'Customer',
                  Product: r.product_name || r.product_id,
                  Date: r.last_downloaded_at || r.created_at,
                  Email: r.customer_email,
                  DownloadMethod: formatMethodLabel(r.delivery_method),
                  File: r.file_path,
                  DownloadsUsed: `${r.downloads_used}/${r.download_limit}`,
                  Status: r.revoked ? 'Revoked' : 'Active'
                }))
              )
            }
            className="h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#6722DD]" /> Export CSV
          </button>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={trackerQuery}
              onChange={(e) => setTrackerQuery(e.target.value)}
              placeholder="Search by Name, Email, or Product..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] bg-white text-sm"
            />
          </div>
          <CustomSelect
            value={methodFilter}
            onChange={setMethodFilter}
            className="min-w-[195px]"
            options={[
              { value: 'all', label: 'All Download Methods' },
              { value: 'protected_file', label: 'Protected File' },
              { value: 'google_drive', label: 'Google Drive' },
              { value: 'course_access', label: 'Course Access' },
              { value: 'email_only', label: 'Email Link' }
            ]}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F9FC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="p-3.5 font-semibold">Name</th>
                <th className="p-3.5 font-semibold">Date</th>
                <th className="p-3.5 font-semibold">Email</th>
                <th className="p-3.5 font-semibold">Download</th>
                <th className="p-3.5 font-semibold text-right">Button</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredTracker.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-[#64748B]">
                    No product download records match your search.
                  </td>
                </tr>
              ) : (
                filteredTracker.map((p) => {
                  const dateVal = p.last_downloaded_at || p.created_at;
                  const dlUrl = `${window.location.origin}/download/${p.token}`;
                  return (
                    <tr key={p.token} className="hover:bg-[#F8F9FC]/60">
                      <td className="p-3.5">
                        <div className="font-bold text-[#0F1028]">{p.customer_name || 'Guest Customer'}</div>
                        <div className="text-[11px] text-[#6722DD] font-medium mt-0.5">
                          {p.product_name || p.product_id}
                        </div>
                      </td>
                      <td className="p-3.5 text-[#64748B] whitespace-nowrap">
                        <div className="font-medium text-[#0F1028]">
                          {new Date(dateVal).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                        <div className="text-[11px]">
                          {new Date(dateVal).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          {p.last_downloaded_at ? ' • Last DL' : ' • Issued'}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-[#0F1028]">{p.customer_email}</div>
                        <div className="text-[11px] text-[#64748B] font-mono">{p.order_number || p.order_id}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-[#F3EDFF] text-[#6722DD] font-semibold">
                            {formatMethodLabel(p.delivery_method)}
                          </span>
                          <span className="font-bold text-[#0F1028]">
                            {p.downloads_used}/{p.download_limit}
                          </span>
                          {p.revoked ? (
                            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">Revoked</span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-1 truncate max-w-[230px]" title={p.file_path}>
                          {p.file_path}
                        </div>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(dlUrl);
                            showToast('Download link copied!');
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] font-semibold inline-flex items-center gap-1"
                          title="Copy customer download link"
                        >
                          <Copy className="w-3 h-3" /> Link
                        </button>
                        <a
                          href={`/download/${p.token}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-[#6722DD] text-white hover:bg-[#5A1BC8] font-semibold inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> View
                        </a>
                        <button
                          type="button"
                          onClick={() => handleResend(p.order_id)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] font-semibold inline-flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Resend
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {tab === 'permissions' && (
        <div className="fk-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9FC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="p-3.5">Customer Email</th>
                  <th className="p-3.5">File / Method</th>
                  <th className="p-3.5">Usage</th>
                  <th className="p-3.5">Expires</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {permissions.map((p) => (
                  <tr key={p.token}>
                    <td className="p-3.5 font-medium">
                      {p.customer_email}
                      <div className="text-[11px] text-[#64748B] font-mono">{p.token}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold">{p.file_path}</div>
                      <div className="text-[11px] text-[#64748B]">{p.delivery_method}</div>
                    </td>
                    <td className="p-3.5 font-semibold">
                      {p.downloads_used} / {p.download_limit}
                    </td>
                    <td className="p-3.5 text-[#64748B]">{new Date(p.expires_at).toLocaleDateString()}</td>
                    <td className="p-3.5">
                      {p.revoked ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">Revoked</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#16A34A] font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handleResend(p.order_id)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] font-semibold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" /> Resend
                      </button>
                      {!p.revoked && (
                        <button
                          type="button"
                          onClick={() => handleRevoke(p.token)}
                          className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold inline-flex items-center gap-1"
                        >
                          <Ban className="w-3 h-3" /> Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="fk-card p-4 space-y-2 text-xs">
          {logs.length === 0 ? (
            <p className="text-[#64748B] py-6 text-center">No customer downloads recorded yet.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <div>
                  <div className="font-semibold text-[#0F1028]">
                    {l.customer_name || 'Customer'} ({l.customer_email || 'N/A'}) — {l.product_name || l.order_id}
                  </div>
                  <div className="text-[#64748B]">
                    Method: {formatMethodLabel(l.delivery_method)} • File: {l.file_path || l.token} • IP: {l.ip_address}
                  </div>
                </div>
                <span className="font-medium">{new Date(l.downloaded_at).toLocaleString('en-IN')}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'emails' && (
        <div className="fk-card p-4 space-y-2 text-xs">
          {outbox.length === 0 ? (
            <p className="text-[#64748B] py-6 text-center">No delivery emails sent yet.</p>
          ) : (
            outbox.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#6722DD]" />
                  <div>
                    <div className="font-semibold">{m.subject}</div>
                    <div className="text-[#64748B]">To: {m.to_email}</div>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#22C55E]/15 text-[#16A34A] font-semibold">{m.status}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
