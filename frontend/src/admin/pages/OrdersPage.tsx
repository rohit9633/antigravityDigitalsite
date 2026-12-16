import React, { useEffect, useState } from 'react';
import { Download, Printer, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { exportToCsv, exportToExcel } from '../../lib/exportUtils';
import { CustomSelect } from '../components/CustomSelect';

interface OrderRow {
  id: string;
  order_number: string;
  product_name: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  amount: number;
  currency: string;
  gateway: string;
  gateway_payment_id: string;
  status: string;
  delivery_status: string;
  created_at: string;
}

export function OrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3000);
  };

  const loadOrders = async () => {
    const res = await apiFetch<{ orders: OrderRow[] }>('/api/admin/orders');
    setOrders(res.orders || []);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await apiFetch(`/api/admin/orders/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status })
    });
    await loadOrders();
    showToast(`Order marked ${status}`);
  };

  const printInvoice = (o: OrderRow) => {
    const win = window.open('', '_blank', 'width=720,height=640');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><title>Invoice ${o.order_number}</title>
    <style>body{font-family:Inter,sans-serif;padding:32px;color:#0F1028}.box{border:1px solid #E2E8F0;border-radius:12px;padding:24px}</style>
    </head><body><div class="box"><h2>Framekit Tax Invoice</h2><p><strong>Order:</strong> ${o.order_number}</p>
    <p><strong>Date:</strong> ${new Date(o.created_at).toLocaleString()}</p>
    <p><strong>Customer:</strong> ${o.customer_name} (${o.customer_email})</p><hr/>
    <p><strong>Product:</strong> ${o.product_name}</p>
    <p><strong>Amount Paid:</strong> ${o.currency} ${o.amount}</p>
    <p><strong>Gateway:</strong> ${o.gateway} (${o.gateway_payment_id || 'N/A'})</p>
    <p><strong>Status:</strong> ${o.status.toUpperCase()}</p></div></body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 200);
  };

  const filtered = orders.filter((o) => {
    const matchesQ =
      !query ||
      o.order_number.toLowerCase().includes(query.toLowerCase()) ||
      o.customer_name.toLowerCase().includes(query.toLowerCase()) ||
      o.customer_email.toLowerCase().includes(query.toLowerCase()) ||
      o.product_name.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  const exportRows = filtered.map((o) => ({
    OrderNumber: o.order_number,
    Customer: o.customer_name,
    Email: o.customer_email,
    Product: o.product_name,
    Amount: o.amount,
    Gateway: o.gateway,
    Status: o.status,
    Delivery: o.delivery_status,
    Date: o.created_at
  }));

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Orders</h1>
          <p className="text-sm text-[#64748B]">Track verified payments, refunds, invoices and automatic digital delivery.</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => exportToCsv('framekit-orders.csv', exportRows)}
            className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => exportToExcel('framekit-orders.xls', exportRows)}
            className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white font-semibold"
          >
            Excel
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, customer, email, product..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] bg-white text-sm"
          />
        </div>
        <CustomSelect
          value={statusFilter}
          onChange={setStatusFilter}
          className="min-w-[170px]"
          options={[
            { value: 'all', label: 'All Orders' },
            { value: 'paid', label: 'Paid / Successful' },
            { value: 'pending', label: 'Pending' },
            { value: 'failed', label: 'Failed' },
            { value: 'refunded', label: 'Refunded' }
          ]}
        />
      </div>

      <div className="fk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F9FC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="p-3.5">Order</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Product</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Payment</th>
                <th className="p-3.5">Delivery</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#F8F9FC]/60">
                  <td className="p-3.5 font-semibold">
                    {o.order_number}
                    <div className="text-[11px] font-normal text-[#64748B]">{new Date(o.created_at).toLocaleDateString()}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold">{o.customer_name}</div>
                    <div className="text-[11px] text-[#64748B]">{o.customer_email}</div>
                  </td>
                  <td className="p-3.5 max-w-[200px] truncate">{o.product_name}</td>
                  <td className="p-3.5 font-bold">₹{o.amount}</td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                        o.status === 'paid'
                          ? 'bg-[#22C55E]/15 text-[#16A34A]'
                          : o.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {o.status}
                    </span>
                    <div className="text-[11px] text-[#64748B] mt-0.5">{o.gateway}</div>
                  </td>
                  <td className="p-3.5 capitalize">{o.delivery_status}</td>
                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => printInvoice(o)}
                      className="px-2 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-white inline-flex items-center gap-1"
                      title="Print Invoice"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    {o.status === 'paid' && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/delivery/${o.id}/resend`, { method: 'POST' });
                            showToast('Delivery resent');
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-white font-medium inline-flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Resend
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStatus(o.id, 'refunded')}
                          className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-medium"
                        >
                          Refund
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
