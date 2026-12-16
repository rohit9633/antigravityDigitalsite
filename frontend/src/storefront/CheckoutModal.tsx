import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck, Tag, X } from 'lucide-react';
import type { ProductItem } from '../../../shared/types';
import { apiFetch } from '../lib/api';

export interface PublicPaymentSummary {
  activeMode: 'api' | 'redirect';
  allowMethodChooserModal: boolean;
  activeApiProvider: 'razorpay' | 'cashfree';
  razorpayEnabled: boolean;
  cashfreeEnabled: boolean;
  redirect: {
    buttonText: string;
    redirectUrl: string;
    destinationType: string;
    openInNewTab: boolean;
    embedGoogleForm: boolean;
    googleFormPaymentNote: string;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutModal({
  product,
  payment,
  onClose
}: {
  product: ProductItem;
  payment: PublicPaymentSummary;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<'razorpay' | 'cashfree'>(payment.activeApiProvider || 'razorpay');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const finalPrice = Math.max(1, product.sellingPrice - discount);

  const applyCoupon = async () => {
    setCouponMsg('');
    try {
      const res = await apiFetch<{ valid: boolean; discountAmount: number; reason?: string }>('/api/public/validate-coupon', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, couponCode, customerEmail: email })
      });
      if (!res.valid) {
        setDiscount(0);
        setCouponMsg(res.reason || 'Invalid coupon');
      } else {
        setDiscount(res.discountAmount);
        setCouponMsg(`Coupon applied! Saved ₹${res.discountAmount}`);
      }
    } catch {
      setCouponMsg('Could not validate coupon');
    }
  };

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleApiCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setProcessing(true);

    try {
      const res = await apiFetch<{
        ok: boolean;
        order: {
          id: string;
          orderNumber: string;
          amount: number;
          currency: string;
          provider: 'razorpay' | 'cashfree';
          environment: 'test' | 'live';
          gatewayOrderId: string;
          publicKeyId: string;
          paymentSessionId?: string;
        };
      }>('/api/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          couponCode,
          preferredProvider: selectedProvider
        })
      });

      const ord = res.order;
      if (ord.provider === 'razorpay') {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout SDK.');
        }
        const rzp = new window.Razorpay({
          key: ord.publicKeyId,
          amount: ord.amount * 100,
          currency: ord.currency,
          name: product.name,
          description: `Order ${ord.orderNumber}`,
          order_id: ord.gatewayOrderId,
          prefill: { name, email, contact: phone },
          handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            const verify = await apiFetch<{ ok: boolean; downloadToken?: string; orderNumber?: string }>(
              '/api/payments/verify-payment',
              {
                method: 'POST',
                body: JSON.stringify({
                  orderId: ord.id,
                  provider: 'razorpay',
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature
                })
              }
            );
            onClose();
            navigate(`/thank-you?token=${encodeURIComponent(verify.downloadToken || '')}&order=${encodeURIComponent(verify.orderNumber || ord.orderNumber)}`);
          },
          modal: {
            ondismiss: () => setProcessing(false)
          }
        });
        rzp.open();
        return;
      }

      // Cashfree hosted session
      if (ord.paymentSessionId) {
        const mode = ord.environment === 'live' ? 'production' : 'sandbox';
        window.location.href = `https://${mode === 'production' ? 'payments' : 'payments-test'}.cashfree.com/forms/${encodeURIComponent(ord.paymentSessionId)}`;
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout initialization failed.');
      setProcessing(false);
    }
  };

  // Embedded Google Form view when configured
  if (payment.activeMode === 'redirect' && payment.redirect.destinationType === 'google_form' && payment.redirect.embedGoogleForm) {
    return (
      <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
        <div className="bg-white text-[#0F1028] rounded-2xl w-full max-w-2xl p-5 space-y-3 max-h-[90vh] flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base">{product.name} — Customer Information Form</h3>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>
          </div>
          {payment.redirect.googleFormPaymentNote && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {payment.redirect.googleFormPaymentNote}
            </div>
          )}
          <iframe src={payment.redirect.redirectUrl} title="Google Form" className="w-full h-[460px] rounded-xl border border-[#E2E8F0]" />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white text-[#0F1028] rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl border border-[#E2E8F0]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6722DD]">Instant Guest Checkout</span>
            <h3 className="text-lg font-bold leading-snug mt-0.5">{product.name}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
          <span className="text-xs font-medium text-[#64748B]">Total Payable</span>
          <div className="text-right">
            {discount > 0 && <span className="text-xs line-through text-[#64748B] mr-2">₹{product.sellingPrice}</span>}
            <span className="text-xl font-extrabold text-[#0F1028]">
              {product.currency === 'USD' ? '$' : '₹'}
              {finalPrice}
            </span>
          </div>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

        <form onSubmit={handleApiCheckout} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Full Name *</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rohit Kumar"
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Email (for instant product delivery) *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">WhatsApp / Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>

          {/* Coupon Input */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code (e.g. SAVE20)"
                className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#E2E8F0]"
              />
            </div>
            <button type="button" onClick={applyCoupon} className="h-9 px-3 rounded-xl border border-[#6722DD] text-[#6722DD] font-semibold">
              Apply
            </button>
          </div>
          {couponMsg && (
            <div className={`text-[11px] font-semibold ${discount > 0 ? 'text-[#16A34A]' : 'text-red-600'}`}>{couponMsg}</div>
          )}

          {/* Optional Method Chooser when both Razorpay & Cashfree are enabled */}
          {payment.allowMethodChooserModal && payment.razorpayEnabled && payment.cashfreeEnabled && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {(['razorpay', 'cashfree'] as const).map((gw) => (
                <button
                  key={gw}
                  type="button"
                  onClick={() => setSelectedProvider(gw)}
                  className={`h-10 rounded-xl border font-semibold capitalize ${
                    selectedProvider === gw ? 'border-[#6722DD] bg-[#F3EDFF] text-[#6722DD]' : 'border-[#E2E8F0]'
                  }`}
                >
                  Pay via {gw}
                </button>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={processing}
            className="w-full h-11 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{processing ? 'Creating Secure Order...' : `Pay ${product.currency === 'USD' ? '$' : '₹'}${finalPrice} Securely`}</span>
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
          <span>No account required • 100% Verified Payment & Instant Delivery</span>
        </div>
      </div>
    </div>
  );
}
