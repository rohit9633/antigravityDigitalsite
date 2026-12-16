import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Download, ExternalLink, XCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

export function ThankYouPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const orderParam = params.get('order') || '';
  const [data, setData] = useState<{
    order?: {
      order_number: string;
      product_name: string;
      customer_name: string;
      amount: number;
      currency: string;
      status: string;
      download_token: string;
      gateway_payment_id?: string;
    };
    thankYouConfig?: {
      heading?: string;
      message?: string;
      downloadButtonText?: string;
      whatsappGroupUrl?: string;
      telegramGroupUrl?: string;
      supportEmail?: string;
    };
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const key = token || orderParam;
    if (!key) {
      setError('No verified order reference found. Paid downloads require server payment confirmation.');
      return;
    }
    apiFetch<NonNullable<typeof data>>(`/api/public/order-status/${encodeURIComponent(key)}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Order not found.'));
  }, [token, orderParam]);

  if (error || (data?.order && data.order.status !== 'paid')) {
    return (
      <div className="min-h-screen bg-[#080B16] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#111827] border border-[#263048] rounded-2xl p-6 text-center space-y-4">
          <Clock className="w-12 h-12 text-amber-400 mx-auto" />
          <h1 className="text-xl font-bold">Payment Verification Required</h1>
          <p className="text-sm text-slate-300">
            {error || 'Your order is currently pending payment confirmation. Product access unlocks automatically once verified.'}
          </p>
          <Link to="/" className="inline-block px-5 py-2.5 rounded-xl bg-[#7C3AED] text-white text-sm font-semibold">
            Return to Store
          </Link>
        </div>
      </div>
    );
  }

  const order = data?.order;
  const ty = data?.thankYouConfig || {};
  const dlToken = token || order?.download_token || '';

  return (
    <div className="min-h-screen bg-[#080B16] text-white flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-[#111827] border border-[#263048] rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-[#22C55E]/20 text-[#22C55E] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold">{ty.heading || 'Payment Successful! 🎉'}</h1>
          <p className="text-sm text-slate-300">
            {ty.message || 'Your payment is verified. Download your digital product below.'}
          </p>
        </div>

        {order && (
          <div className="rounded-xl bg-[#080B16] border border-[#263048] p-4 text-xs space-y-2">
            <div className="flex justify-between"><span className="text-slate-400">Order ID:</span><strong>{order.order_number}</strong></div>
            <div className="flex justify-between"><span className="text-slate-400">Customer:</span><strong>{order.customer_name}</strong></div>
            <div className="flex justify-between"><span className="text-slate-400">Product:</span><strong>{order.product_name}</strong></div>
            <div className="flex justify-between"><span className="text-slate-400">Amount Paid:</span><strong className="text-[#22C55E]">{order.currency} {order.amount}</strong></div>
          </div>
        )}

        {dlToken && (
          <div className="space-y-2.5">
            <a
              href={`/api/public/download/${encodeURIComponent(dlToken)}`}
              className="w-full h-12 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              <span>{ty.downloadButtonText || 'Download Product Now'}</span>
            </a>
            <Link
              to={`/download/${dlToken}`}
              className="w-full h-10 rounded-xl border border-[#263048] text-xs font-semibold flex items-center justify-center gap-1.5 text-slate-300 hover:text-white"
            >
              View Download Limit & Access Page
            </Link>
          </div>
        )}

        {(ty.whatsappGroupUrl || ty.telegramGroupUrl) && (
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            {ty.whatsappGroupUrl && (
              <a href={ty.whatsappGroupUrl} target="_blank" rel="noreferrer" className="h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                WhatsApp Group <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {ty.telegramGroupUrl && (
              <a href={ty.telegramGroupUrl} target="_blank" rel="noreferrer" className="h-10 rounded-xl bg-sky-600/20 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                Telegram Channel <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        <div className="text-center pt-2">
          <Link to="/" className="text-xs text-slate-400 hover:text-white underline">
            ← Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PaymentStatusPage({ status }: { status: 'failed' | 'pending' | 'cancelled' }) {
  const map = {
    failed: {
      icon: XCircle,
      color: 'text-red-500',
      title: 'Payment Failed',
      desc: 'Your payment could not be completed. No paid access was granted; please try again.'
    },
    pending: {
      icon: Clock,
      color: 'text-amber-500',
      title: 'Payment Pending Verification',
      desc: 'We are awaiting confirmation from the payment gateway. Once verified, your download link will be sent via email.'
    },
    cancelled: {
      icon: AlertTriangle,
      color: 'text-slate-400',
      title: 'Payment Cancelled',
      desc: 'You cancelled the checkout session before completion.'
    }
  }[status];
  const Icon = map.icon;

  return (
    <div className="min-h-screen bg-[#080B16] text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#111827] border border-[#263048] rounded-2xl p-7 text-center space-y-4">
        <Icon className={`w-12 h-12 mx-auto ${map.color}`} />
        <h1 className="text-xl font-bold">{map.title}</h1>
        <p className="text-sm text-slate-300">{map.desc}</p>
        <Link to="/" className="inline-block px-5 py-2.5 rounded-xl bg-[#7C3AED] text-white text-sm font-semibold">
          Try Again on Store
        </Link>
      </div>
    </div>
  );
}

export function DownloadAccessPage() {
  const { token } = useParams();
  const [info, setInfo] = useState<{
    permission?: {
      token: string;
      fileName: string;
      downloadsUsed: number;
      downloadLimit: number;
      expiresAt: string;
      revoked: boolean;
      expired: boolean;
    };
    order?: { order_number: string; product_name: string; customer_name: string; status: string };
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    apiFetch<NonNullable<typeof info>>(`/api/public/download-info/${encodeURIComponent(token)}`)
      .then(setInfo)
      .catch((err) => setError(err instanceof Error ? err.message : 'Download link invalid.'));
  }, [token]);

  const p = info?.permission;

  return (
    <div className="min-h-screen bg-[#080B16] text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#111827] border border-[#263048] rounded-2xl p-6 space-y-4 text-center">
        <h1 className="text-xl font-bold">Digital Product Access</h1>
        {error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : !p ? (
          <p className="text-sm text-slate-400">Verifying download permission...</p>
        ) : p.revoked || p.expired || p.downloadsUsed >= p.downloadLimit ? (
          <div className="space-y-2 text-sm text-amber-300">
            <AlertTriangle className="w-10 h-10 mx-auto" />
            <p>
              {p.revoked
                ? 'Access has been revoked.'
                : p.expired
                  ? 'This download link has expired.'
                  : 'Download limit reached.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#080B16] border border-[#263048] text-xs space-y-1.5 text-left">
              <div><strong>Product:</strong> {info?.order?.product_name}</div>
              <div><strong>File:</strong> {p.fileName}</div>
              <div><strong>Downloads Used:</strong> {p.downloadsUsed} / {p.downloadLimit}</div>
              <div><strong>Expires:</strong> {new Date(p.expiresAt).toLocaleDateString()}</div>
            </div>
            <a
              href={`/api/public/download/${encodeURIComponent(p.token)}`}
              className="w-full h-12 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" /> Download File
            </a>
          </div>
        )}
        <Link to="/" className="block text-xs text-slate-400 underline">
          ← Back to Store
        </Link>
      </div>
    </div>
  );
}
