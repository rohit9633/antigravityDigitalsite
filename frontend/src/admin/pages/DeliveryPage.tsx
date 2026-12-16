import React, { useEffect, useState } from 'react';
import { Ban, CheckCircle2, FileLock2, Mail, RefreshCw } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface DeliveryPermissionRow {
  token: string;
  order_id: string;
  product_id: string;
  customer_email: string;
  delivery_method: string;
  file_path: string;
  downloads_used: number;
  download_limit: number;
  expires_at: string;
  revoked: number;
  created_at: string;
}

export function DeliveryPage() {
  const [permissions, setPermissions] = useState<DeliveryPermissionRow[]>([]);
  const [logs, setLogs] = useState<Array<{ id: string; token: string; order_id: string; ip_address: string; downloaded_at: string }>>([]);
  const [outbox, setOutbox] = useState<Array<{ id: string; to_email: string; subject: string; status: string; created_at: string }>>([]);
  const [privateFiles, setPrivateFiles] = useState<string[]>([]);
  const [tab, setTab] = useState<'permissions' | 'logs' | 'emails'>('permissions');
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3000);
  };

  const loadData = async () => {
    const res = await apiFetch<{
      permissions: DeliveryPermissionRow[];
      logs: Array<{ id: string; token: string; order_id: string; ip_address: string; downloaded_at: string }>;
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

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Automatic Product Delivery</h1>
          <p className="text-sm text-[#64748B]">
            Protected tokenized downloads, private Google Drive access, download limits & email delivery logs.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-[#F8F9FC] border border-[#E2E8F0] px-3 py-2 rounded-xl">
          <FileLock2 className="w-4 h-4 text-[#6722DD]" />
          <span>
            <strong>{privateFiles.length}</strong> protected files in private storage
          </span>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[#E2E8F0] pb-2 text-xs font-semibold">
        {(['permissions', 'logs', 'emails'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 rounded-xl capitalize transition ${
              tab === t ? 'bg-[#6722DD] text-white' : 'bg-white border border-[#E2E8F0] text-[#64748B]'
            }`}
          >
            {t === 'permissions' ? 'Active Download Tokens' : t === 'logs' ? 'Download History' : 'Email Delivery Outbox'}
          </button>
        ))}
      </div>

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
              <div key={l.id} className="flex flex-wrap items-center justify-between p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <span className="font-mono">{l.token}</span>
                <span className="text-[#64748B]">Order: {l.order_id} • IP: {l.ip_address}</span>
                <span>{new Date(l.downloaded_at).toLocaleString()}</span>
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
