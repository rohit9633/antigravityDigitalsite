import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, Cpu, Search, ShoppingBag, ShoppingCart, Sparkles, X } from 'lucide-react';
import type { ButtonConfig, ProductItem } from '../../../../shared/types';
import { CountdownPill, type ThemeProps } from './CreatorAcademyTheme';

// THEME 01 — SHOPKART (White & Blue E-Commerce with Search, Categories & Cart)
export function ShopKartTheme({ products, buttons, settings, onBuyClick }: ThemeProps) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [cart, setCart] = useState<Array<{ product: ProductItem; qty: number }>>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))];
  const filtered = products.filter(
    (p) => (cat === 'All' || p.category === cat) && (!query || p.name.toLowerCase().includes(query.toLowerCase()))
  );
  const heroBtn = buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0];

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif' }} className="min-h-screen bg-white text-[#0F172A]">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="text-xl font-bold text-[#2563EB]">{settings?.storeName || 'ShopKart'}</div>
          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold flex items-center gap-2"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Cart ({cart.reduce((s, c) => s + c.qty, 0)})</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-4 py-2 rounded-full text-xs font-semibold ${
                cat === c ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition">
              <div>
                <img src={p.thumbnailUrl} alt={p.name} className="w-full h-48 object-cover" />
                <div className="p-4 space-y-2">
                  <span className="text-[11px] font-semibold text-[#2563EB]">{p.category}</span>
                  <h3 className="font-bold text-base">{p.name}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{p.shortDescription}</p>
                </div>
              </div>
              <div className="p-4 pt-0 flex items-center justify-between gap-2">
                <div>
                  <span className="text-lg font-bold">₹{p.sellingPrice}</span>
                  <span className="text-xs line-through text-slate-400 ml-1.5">₹{p.originalPrice}</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCart((prev) => {
                        const ex = prev.find((i) => i.product.id === p.id);
                        return ex ? prev.map((i) => (i.product.id === p.id ? { ...i, qty: i.qty + 1 } : i)) : [...prev, { product: p, qty: 1 }];
                      });
                      setCartOpen(true);
                    }}
                    className="h-9 px-3 rounded-xl border border-[#2563EB] text-[#2563EB] text-xs font-semibold"
                  >
                    + Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyClick(p, heroBtn)}
                    className="h-9 px-3.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="w-full max-w-sm bg-white h-full p-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-bold">Your Cart</h3>
                <button onClick={() => setCartOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              {cart.length === 0 ? (
                <p className="text-sm text-slate-500">Your cart is empty.</p>
              ) : (
                cart.map((c) => (
                  <div key={c.product.id} className="flex justify-between items-center text-sm border-b pb-2">
                    <div>
                      <div className="font-semibold">{c.product.name}</div>
                      <div className="text-xs text-slate-500">Qty: {c.qty} × ₹{c.product.sellingPrice}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuyClick(c.product, heroBtn)}
                      className="px-3 py-1 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
                    >
                      Checkout
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// THEME 02 — DIGISTORE (Purple & White Digital Marketplace)
export function DigiStoreTheme({ products, buttons, settings, onBuyClick }: ThemeProps) {
  const heroBtn = buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0];
  return (
    <div className="min-h-screen bg-[#FEFEFE] text-[#0F1028]">
      <header className="border-b border-[#E2E8F0] bg-white px-4 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="font-extrabold text-xl text-[#7C3AED] flex items-center gap-2">
            <Sparkles className="w-5 h-5" /> {settings?.storeName || 'DigiStore'}
          </div>
          <Link to="/admin/login" className="text-xs font-semibold text-[#64748B]">Owner Login</Link>
        </div>
      </header>
      <section className="max-w-6xl mx-auto px-4 py-12 space-y-8">
        <div className="rounded-3xl bg-gradient-to-r from-[#7C3AED] to-[#6722DD] text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold">DIGITAL MARKETPLACE</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold">Instant E-Books, Courses & Templates</h1>
            <p className="text-sm text-purple-100">Curated digital products with instant secure download & lifetime access.</p>
          </div>
          {products[0] && (
            <button
              type="button"
              onClick={() => onBuyClick(products[0], heroBtn)}
              className="h-12 px-6 rounded-xl bg-[#22C55E] text-white font-bold flex items-center gap-2 shadow-lg shrink-0"
            >
              <ShoppingBag className="w-4 h-4" /> {heroBtn?.text || `Buy Featured ₹${products[0].sellingPrice}`}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <div key={p.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3 shadow-xs">
              <img src={p.thumbnailUrl} alt={p.name} className="w-full h-44 object-cover rounded-xl" />
              <div className="flex justify-between items-center text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDFF] text-[#6722DD] font-semibold">{p.category}</span>
                <span className="font-bold text-base">₹{p.sellingPrice}</span>
              </div>
              <h3 className="font-bold">{p.name}</h3>
              <p className="text-xs text-[#64748B]">{p.shortDescription}</p>
              <button
                type="button"
                onClick={() => onBuyClick(p, heroBtn)}
                className="w-full h-10 rounded-xl bg-[#7C3AED] hover:bg-[#6722DD] text-white text-xs font-bold"
              >
                Buy Now – ₹{p.sellingPrice}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// THEME 03 — SELLPRO (Orange & Cream Single-Product Sales Funnel)
export function SellProTheme({ products, buttons, offers, onBuyClick }: ThemeProps) {
  const p = products[0];
  const heroBtn = buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0];
  const offer = offers.find((o) => o.countdownEnabled);
  if (!p) return null;

  return (
    <div style={{ fontFamily: 'Montserrat, sans-serif' }} className="min-h-screen bg-[#FFFBF5] text-[#1C1917] pb-20 sm:pb-0">
      <div className="bg-[#EA580C] text-white text-center py-2 px-4 text-xs font-bold">
        FLASH LAUNCH OFFER — GET {p.name.toUpperCase()} AT ₹{p.sellingPrice} ONLY!
      </div>
      <section className="max-w-4xl mx-auto px-4 py-12 text-center space-y-6">
        {offer && <CountdownPill expiresOn={offer.expiresOn} title={offer.countdownTitle} />}
        <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">{p.name}</h1>
        <p className="text-base text-[#78716C] max-w-2xl mx-auto">{p.fullDescription}</p>
        <img src={p.thumbnailUrl} alt={p.name} className="w-full max-w-lg mx-auto rounded-2xl shadow-xl border-4 border-white" />
        <div className="space-y-3">
          <div className="text-3xl font-extrabold text-[#EA580C]">
            ₹{p.sellingPrice} <span className="text-lg line-through text-stone-400">₹{p.originalPrice}</span>
          </div>
          <button
            type="button"
            onClick={() => onBuyClick(p, heroBtn)}
            className="h-14 px-10 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-base shadow-lg"
          >
            {heroBtn?.text || `Buy Now – ₹${p.sellingPrice}`}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 text-left">
          {p.bonuses.map((b, i) => (
            <div key={i} className="p-4 rounded-2xl bg-[#FFF3E0] border border-orange-200 text-xs font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span>{b}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// THEME 04 — GAMINGX (Black & Neon Green Gaming/Tech Showcase)
export function GamingXTheme({ products, buttons, settings, onBuyClick }: ThemeProps) {
  const heroBtn = buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0];
  return (
    <div className="min-h-screen bg-[#050807] text-[#F8FAFC]">
      <header className="border-b border-[#22C55E]/30 px-4 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div style={{ fontFamily: 'Orbitron, sans-serif' }} className="text-xl font-extrabold text-[#39FF14] flex items-center gap-2">
            <Cpu className="w-5 h-5" /> {settings?.storeName || 'GAMINGX'}
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-12 space-y-8">
        <h1 style={{ fontFamily: 'Orbitron, sans-serif' }} className="text-3xl sm:text-4xl font-extrabold text-center">
          NEXT-GEN <span className="text-[#39FF14]">GAMING & TECH</span> GEAR
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <div key={p.id} className="rounded-2xl bg-[#0F1613] border border-[#22C55E]/30 p-4 space-y-3">
              <img src={p.thumbnailUrl} alt={p.name} className="w-full h-44 object-cover rounded-xl" />
              <h3 style={{ fontFamily: 'Orbitron, sans-serif' }} className="font-bold text-sm text-[#39FF14]">
                {p.name}
              </h3>
              <p className="text-xs text-slate-400">{p.shortDescription}</p>
              <div className="flex items-center justify-between pt-2">
                <span className="text-lg font-extrabold">₹{p.sellingPrice}</span>
                <button
                  type="button"
                  onClick={() => onBuyClick(p, heroBtn)}
                  className="px-4 py-2 rounded-xl bg-[#22C55E] text-black font-extrabold text-xs"
                >
                  BUY NOW
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

// THEME 05 — ELITE ACADEMY (Navy Blue & Gold Courses & Coaching)
export function EliteAcademyTheme({ products, buttons, settings, onBuyClick }: ThemeProps) {
  const heroBtn = buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0];
  return (
    <div className="min-h-screen bg-[#0A1628] text-[#F8FAFC]">
      <header className="border-b border-[#D4AF37]/30 px-4 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div style={{ fontFamily: 'Playfair Display, serif' }} className="text-2xl font-bold text-[#D4AF37] flex items-center gap-2">
            <Award className="w-6 h-6" /> {settings?.storeName || 'Elite Academy'}
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-14 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h1 style={{ fontFamily: 'Playfair Display, serif' }} className="text-4xl font-bold">
            Master High-Income Digital Skills
          </h1>
          <p className="text-sm text-slate-300">Structured mentorship, curriculum modules & premium creator resources.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {products.map((p) => (
            <div key={p.id} className="rounded-2xl bg-[#13223B] border border-[#D4AF37]/40 p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37]">
                  <BookOpen className="w-4 h-4" /> {p.category}
                </div>
                <h3 style={{ fontFamily: 'Playfair Display, serif' }} className="text-2xl font-bold">{p.name}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{p.fullDescription}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-2xl font-bold text-[#D4AF37]">₹{p.sellingPrice}</span>
                <button
                  type="button"
                  onClick={() => onBuyClick(p, heroBtn)}
                  className="h-11 px-6 rounded-xl bg-[#D4AF37] text-[#0A1628] font-bold text-sm"
                >
                  Enroll Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

// CUSTOM ZIP SANDBOXED THEME RENDERER
export function CustomSandboxedTheme({
  html,
  css,
  mappings,
  products,
  buttons,
  onBuyClick
}: {
  html: string;
  css: string;
  mappings: Record<string, string>;
  products: ProductItem[];
  buttons: ButtonConfig[];
  onBuyClick: (product: ProductItem, button?: ButtonConfig) => void;
}) {
  const p = products[0];
  const heroBtn = buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0];

  return (
    <div className="min-h-screen bg-[#080B16] flex flex-col">
      <iframe
        title="Custom Store Theme"
        sandbox=""
        srcDoc={`<style>${css}</style>${html}`}
        className="w-full flex-1 min-h-[75vh] border-0 bg-white"
      />
      {p && (
        <div className="bg-[#0F1130] text-white p-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-4">
          <span className="text-sm font-semibold">{mappings.heroHeading || p.name}</span>
          <button
            type="button"
            onClick={() => onBuyClick(p, heroBtn)}
            className="px-6 py-2.5 rounded-xl bg-[#22C55E] text-white font-bold text-sm"
          >
            {mappings.buyButtonText || heroBtn?.text || `Buy Now – ₹${p.sellingPrice}`}
          </button>
        </div>
      )}
    </div>
  );
}
