import React, { useEffect, useState } from 'react';
import { Download, Plus, Search, ShoppingCart, Trash2, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { exportToCsv } from '../../lib/exportUtils';

interface CustomerItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
  ordersCount: number;
  totalSpend: number;
  city: string;
}

export function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: 'Delhi' });

  const loadCustomers = async () => {
    const res = await apiFetch<{ customers: CustomerItem[] }>('/api/admin/customers');
    setCustomers(res.customers || []);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/customers', { method: 'POST', body: JSON.stringify(form) });
    setAdding(false);
    setForm({ name: '', email: '', phone: '', city: 'Delhi' });
    await loadCustomers();
  };

  const filtered = customers.filter(
    (c) =>
      !query ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.email.toLowerCase().includes(query.toLowerCase()) ||
      c.city.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold text-[#0F1028]">
          <span className="text-[#8543F8] mr-2">09</span>Customers
        </h1>
        <button
          type="button"
          onClick={() =>
            exportToCsv(
              'admin-royal-customers.csv',
              filtered.map((c) => ({
                Name: c.name,
                Email: c.email,
                Phone: c.phone,
                Orders: c.ordersCount,
                TotalSpend: c.totalSpend,
                City: c.city
              }))
            )
          }
          className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Export
        </button>
      </div>

      {/* Search + Add Customer Row matching Reference Image 02 */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E2E8F0] bg-white text-sm focus:outline-none focus:border-[#8543F8]"
          />
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="h-11 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="fk-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input
            required
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E2E8F0]"
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E2E8F0]"
          />
          <input
            placeholder="Mobile"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E2E8F0]"
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 h-10 rounded-xl bg-[#6722DD] text-white font-semibold">
              Save
            </button>
            <button type="button" onClick={() => setAdding(false)} className="px-3 h-10 rounded-xl border border-[#E2E8F0]">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Table matching Reference Image 02 */}
      <div className="fk-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F8F9FC] border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
            <tr>
              <th className="p-4 flex items-center gap-2">
                <Users className="w-4 h-4" /> Customer
              </th>
              <th className="p-4">Orders</th>
              <th className="p-4 text-right">Total Spend</th>
              <th className="p-4 text-right w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-[#F8F9FC]/60">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        c.avatarUrl ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=8543F8&color=fff`
                      }
                      alt={c.name}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div>
                      <div className="font-semibold text-[#0F1028]">{c.name}</div>
                      <div className="text-xs text-[#64748B]">{c.email}</div>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F3EDFF] text-[#6722DD] text-xs font-bold">
                    <ShoppingCart className="w-3.5 h-3.5" /> {c.ordersCount}
                  </span>
                </td>
                <td className="p-4 text-right font-bold text-[#0F1028]">
                  ₹{Number(c.totalSpend || 0).toLocaleString('en-IN')}
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/customers/${c.id}`, { method: 'DELETE' });
                      loadCustomers();
                    }}
                    className="p-1.5 text-[#64748B] hover:text-red-600 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
