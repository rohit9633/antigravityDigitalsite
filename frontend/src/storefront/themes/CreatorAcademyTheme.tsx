import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Gift,
  Play,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Video,
  Zap
} from 'lucide-react';
import type { ButtonConfig, OfferCoupon, PageSection, ProductItem, ReviewItem } from '../../../../shared/types';

export interface ThemeProps {
  sections: PageSection[];
  products: ProductItem[];
  buttons: ButtonConfig[];
  reviews: ReviewItem[];
  offers: OfferCoupon[];
  settings: Record<string, any>;
  onBuyClick: (product: ProductItem, button?: ButtonConfig) => void;
}

export function CountdownPill({ expiresOn, title }: { expiresOn: string; title?: string }) {
  const [left, setLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    const tick = () => {
      const target = new Date(`${expiresOn}T23:59:59Z`).getTime();
      const diff = Math.max(0, target - Date.now());
      setLeft({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff / 3600000) % 24),
        m: Math.floor((diff / 60000) % 60),
        s: Math.floor((diff / 1000) % 60)
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresOn]);

  return (
    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141004] border border-[#FACC15]/40 text-[#FACC15] text-xs font-bold">
      <Clock className="w-3.5 h-3.5" />
      <span>{title || 'Offer Ends In'}:</span>
      <span className="font-mono">
        {left.d}d : {String(left.h).padStart(2, '0')}h : {String(left.m).padStart(2, '0')}m : {String(left.s).padStart(2, '0')}s
      </span>
    </div>
  );
}

export function CreatorAcademyTheme({ sections, products, buttons, reviews, offers, settings, onBuyClick }: ThemeProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const byType = (type: string) => sections.find((s) => s.type === type && s.visible);
  const ann = byType('announcement');
  const hdr = byType('header');
  const hero = byType('hero');
  const primaryProduct =
    products.find((p) => p.id === (hero?.content.productId || 'prod-youtube-mastery')) || products[0];
  const heroBtn = buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0];
  const headerBtn = buttons.find((b) => b.id === 'btn-header-buy') || heroBtn;
  const pricingBtn = buttons.find((b) => b.id === 'btn-pricing-buy') || heroBtn;
  const finalBtn = buttons.find((b) => b.id === 'btn-final-buy') || heroBtn;
  const stickyBtn = buttons.find((b) => b.id === 'btn-sticky-mobile-buy') || heroBtn;
  const activeOffer = offers.find((o) => o.countdownEnabled);
  const highlights = byType('highlights');
  const prob = byType('problem-solution');
  const benefits = byType('benefits');
  const curriculum = byType('curriculum');
  const gallery = byType('gallery');
  const videoSec = byType('video-preview');
  const bonuses = byType('bonuses');
  const pricing = byType('pricing');
  const reviewsSec = byType('reviews');
  const howTo = byType('how-to-purchase');
  const faq = byType('faq');
  const finalCta = byType('final-cta');

  const buyButton = (btn: ButtonConfig | undefined, fallbackText: string, className = '') => {
    if (!primaryProduct) return null;
    const bg = btn?.backgroundColor || '#22C55E';
    const color = btn?.textColor || '#FFFFFF';
    return (
      <button
        type="button"
        onClick={() => onBuyClick(primaryProduct, btn)}
        style={{ backgroundColor: bg, color }}
        className={`inline-flex items-center justify-center gap-2 font-bold rounded-2xl shadow-lg hover:brightness-105 active:scale-[0.99] transition cursor-pointer min-h-[48px] px-7 py-3.5 ${className}`}
      >
        <ShoppingBag className="w-5 h-5" />
        <span>{btn?.text || fallbackText}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#080B16] text-white font-jakarta pb-24 sm:pb-0">
      {/* 1. Announcement Bar */}
      {ann && (
        <div
          style={{ backgroundColor: ann.style.backgroundColor || '#7C3AED', color: ann.style.textColor || '#FFFFFF' }}
          className="px-4 py-2.5 text-center text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-center gap-2"
        >
          {ann.content.badge && (
            <span className="px-2 py-0.5 rounded-full bg-[#FACC15] text-[#141004] text-[10px] font-extrabold">
              {ann.content.badge}
            </span>
          )}
          <span>{ann.content.heading}</span>
        </div>
      )}

      {/* 2. Header */}
      {hdr && (
        <header className="sticky top-0 z-30 bg-[#080B16]/90 backdrop-blur-md border-b border-[#263048]">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#06B6D4] flex items-center justify-center font-extrabold text-sm">
                CA
              </div>
              <span className="font-bold text-base sm:text-lg">{settings?.storeName || hdr.content.heading || 'Creator Academy'}</span>
            </div>
            <nav className="hidden md:flex items-center gap-6 text-sm text-[#CBD5E1]">
              {(hdr.content.items || []).map((nav, i) => (
                <a key={i} href={nav.description || '#'} className="hover:text-white transition">
                  {nav.title}
                </a>
              ))}
              <Link to="/admin/login" className="text-xs text-slate-400 hover:text-white">
                Admin
              </Link>
            </nav>
            {headerBtn && primaryProduct && (
              <button
                type="button"
                onClick={() => onBuyClick(primaryProduct, headerBtn)}
                style={{ backgroundColor: headerBtn.backgroundColor || '#22C55E', color: headerBtn.textColor || '#fff' }}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{headerBtn.text}</span>
              </button>
            )}
          </div>
        </header>
      )}

      {/* 3. Hero Section */}
      {hero && primaryProduct && (
        <section className="relative overflow-hidden py-12 sm:py-20 px-4">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(124,58,237,0.28),transparent_50%),radial-gradient(circle_at_bottom_left,rgba(6,182,212,0.16),transparent_45%)] pointer-events-none" />
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative">
            <div className="lg:col-span-7 space-y-5">
              {hero.content.badge && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/40 text-[#C4B5FD] text-xs font-bold">
                  <Zap className="w-3.5 h-3.5 text-[#FACC15]" /> {hero.content.badge}
                </span>
              )}
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
                {hero.content.heading}
              </h1>
              {hero.content.subheading && (
                <p className="text-base sm:text-lg font-semibold text-[#06B6D4]">{hero.content.subheading}</p>
              )}
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">{hero.content.description}</p>

              {activeOffer && <CountdownPill expiresOn={activeOffer.expiresOn} title={activeOffer.countdownTitle} />}

              <div className="flex flex-wrap items-center gap-4 pt-2">
                {buyButton(heroBtn, hero.content.buttonText || `Buy Now – ₹${primaryProduct.sellingPrice}`, 'text-base')}
                <div className="text-xs text-[#CBD5E1]">
                  <div className="flex items-center gap-1 text-[#FACC15] font-bold">
                    <Star className="w-3.5 h-3.5 fill-[#FACC15]" /> 4.9/5 Rating (1,200+ Students)
                  </div>
                  <div>Instant Download • No Login Needed</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#111827] border border-[#263048] p-3 shadow-2xl">
                <img
                  src={hero.content.imageUrl || primaryProduct.thumbnailUrl}
                  alt={primaryProduct.name}
                  className="w-full h-64 sm:h-80 object-cover rounded-xl"
                />
                <div className="p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-[#CBD5E1]">Today Only Price</div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold text-[#22C55E]">₹{primaryProduct.sellingPrice}</span>
                      <span className="text-sm line-through text-slate-400">₹{primaryProduct.originalPrice}</span>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#FACC15] text-[#141004] text-xs font-extrabold">
                    95% OFF
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Product Highlights */}
      {highlights && (
        <section className="py-12 px-4 bg-[#111827]/70 border-y border-[#263048]">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8">{highlights.content.heading}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(highlights.content.items || []).map((item, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-[#080B16] border border-[#263048] space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-[#7C3AED]/20 text-[#06B6D4] flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base">{item.title}</h3>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5 & 6. Problem & Solution + Benefits */}
      {(prob || benefits) && (
        <section className="py-14 px-4">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
            {prob && (
              <div className="p-6 rounded-2xl bg-[#111827] border border-[#263048] space-y-4">
                <h2 className="text-xl font-bold">{prob.content.heading}</h2>
                <div className="space-y-3">
                  {(prob.content.items || []).map((it, i) => (
                    <div key={i} className="p-3.5 rounded-xl bg-[#080B16] border border-[#263048]">
                      <div className="font-bold text-sm text-[#FACC15]">{it.title}</div>
                      <div className="text-xs text-[#CBD5E1] mt-1">{it.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {benefits && (
              <div className="p-6 rounded-2xl bg-[#111827] border border-[#263048] space-y-4">
                <h2 className="text-xl font-bold">{benefits.content.heading}</h2>
                <div className="space-y-3">
                  {(benefits.content.items || []).map((it, i) => (
                    <div key={i} className="p-3.5 rounded-xl bg-[#080B16] border border-[#263048] flex gap-3">
                      <ShieldCheck className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-sm">{it.title}</div>
                        <div className="text-xs text-[#CBD5E1] mt-1">{it.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 7. Course Curriculum */}
      {curriculum && (
        <section id="curriculum" className="py-14 px-4 bg-[#111827]/60 border-y border-[#263048]">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold">{curriculum.content.heading}</h2>
              <p className="text-sm text-[#CBD5E1]">{curriculum.content.description}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(curriculum.content.items || []).map((mod, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-[#080B16] border border-[#263048] flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#7C3AED]/20 text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm">{mod.title}</h3>
                    </div>
                    {mod.duration && <span className="text-[11px] text-[#06B6D4] font-semibold">{mod.duration}</span>}
                    <p className="text-xs text-[#CBD5E1] mt-1">{mod.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Gallery & 9. Video Preview */}
      {(gallery || videoSec) && (
        <section className="py-14 px-4">
          <div className="max-w-6xl mx-auto space-y-10">
            {gallery && (
              <div>
                <h2 className="text-2xl font-bold text-center mb-6">{gallery.content.heading}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(gallery.content.items || []).map((g, i) => (
                    <div key={i} className="rounded-2xl bg-[#111827] border border-[#263048] overflow-hidden">
                      {g.imageUrl && <img src={g.imageUrl} alt={g.title} className="w-full h-44 object-cover" />}
                      <div className="p-3 text-xs font-semibold text-center">{g.title}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {videoSec && (
              <div className="max-w-3xl mx-auto text-center space-y-4">
                <h2 className="text-2xl font-bold">{videoSec.content.heading}</h2>
                <p className="text-xs sm:text-sm text-[#CBD5E1]">{videoSec.content.description}</p>
                <div className="aspect-video rounded-2xl overflow-hidden border border-[#263048] bg-[#111827] flex items-center justify-center">
                  {videoSec.content.videoUrl ? (
                    <iframe
                      title="Course Preview"
                      src={videoSec.content.videoUrl}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  ) : (
                    <Play className="w-12 h-12 text-[#7C3AED]" />
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 10. Bonuses */}
      {bonuses && (
        <section id="bonuses" className="py-14 px-4 bg-[#111827]/70 border-y border-[#263048]">
          <div className="max-w-5xl mx-auto space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#FACC15]">{bonuses.content.heading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(bonuses.content.items || []).map((b, i) => (
                <div key={i} className="p-5 rounded-2xl bg-[#080B16] border border-[#FACC15]/30 space-y-2">
                  <Gift className="w-7 h-7 text-[#FACC15]" />
                  <h3 className="font-bold text-sm">{b.title}</h3>
                  {b.price && <span className="inline-block text-xs font-bold text-[#22C55E]">{b.price}</span>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. Pricing */}
      {pricing && primaryProduct && (
        <section id="pricing" className="py-16 px-4">
          <div className="max-w-xl mx-auto rounded-3xl bg-gradient-to-b from-[#111827] to-[#080B16] border-2 border-[#7C3AED] p-8 text-center space-y-5 shadow-2xl">
            {pricing.content.badge && (
              <span className="inline-block px-3 py-1 rounded-full bg-[#FACC15] text-[#141004] text-xs font-extrabold">
                {pricing.content.badge}
              </span>
            )}
            <h2 className="text-2xl sm:text-3xl font-extrabold">{pricing.content.heading}</h2>
            <p className="text-sm text-[#CBD5E1]">{pricing.content.description}</p>
            <div className="flex items-baseline justify-center gap-3">
              <span className="text-5xl font-extrabold text-[#22C55E]">₹{primaryProduct.sellingPrice}</span>
              <span className="text-xl line-through text-slate-400">₹{primaryProduct.originalPrice}</span>
            </div>
            {buyButton(pricingBtn, pricing.content.buttonText || `Buy Now – ₹${primaryProduct.sellingPrice}`, 'w-full text-base')}
          </div>
        </section>
      )}

      {/* 12. Customer Reviews */}
      {reviewsSec && (
        <section id="reviews" className="py-14 px-4 bg-[#111827]/60 border-y border-[#263048]">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-bold">{reviewsSec.content.heading}</h2>
              <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">{reviewsSec.content.description}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.map((r) => (
                <div key={r.id} className="p-5 rounded-2xl bg-[#080B16] border border-[#263048] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={
                          r.avatarUrl ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(r.customerName)}&background=7C3AED&color=fff`
                        }
                        alt={r.customerName}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-sm font-bold">{r.customerName}</div>
                        <div className="text-[11px] text-slate-400">{r.location}</div>
                      </div>
                    </div>
                    {r.isDemo ? (
                      <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-bold">DEMO</span>
                    ) : r.verifiedPurchase ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/20 text-[#22C55E] text-[10px] font-bold">Verified</span>
                    ) : null}
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className={`w-3.5 h-3.5 ${idx < r.rating ? 'text-[#FACC15] fill-[#FACC15]' : 'text-slate-600'}`} />
                    ))}
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 13. How to Purchase */}
      {howTo && (
        <section className="py-12 px-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl font-bold text-center mb-7">{howTo.content.heading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(howTo.content.items || []).map((step, i) => (
                <div key={i} className="p-5 rounded-2xl bg-[#111827] border border-[#263048] space-y-1.5">
                  <div className="text-sm font-bold text-[#06B6D4]">{step.title}</div>
                  <p className="text-xs text-[#CBD5E1]">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 14. FAQ */}
      {faq && (
        <section id="faq" className="py-14 px-4 bg-[#111827]/60 border-y border-[#263048]">
          <div className="max-w-3xl mx-auto space-y-4">
            <h2 className="text-2xl font-bold text-center mb-6">{faq.content.heading}</h2>
            {(faq.content.items || []).map((item, idx) => (
              <div key={idx} className="rounded-2xl bg-[#080B16] border border-[#263048] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-3 text-sm font-semibold"
                >
                  <span>{item.title}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && <div className="px-4 pb-4 text-xs text-[#CBD5E1] leading-relaxed">{item.description}</div>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 15. Final CTA */}
      {finalCta && primaryProduct && (
        <section className="py-14 px-4">
          <div className="max-w-4xl mx-auto rounded-3xl bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] p-8 sm:p-10 text-center space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold">{finalCta.content.heading}</h2>
            <p className="text-sm text-purple-100">{finalCta.content.description}</p>
            {buyButton(finalBtn, finalCta.content.buttonText || `Buy Now – ₹${primaryProduct.sellingPrice}`)}
          </div>
        </section>
      )}

      {/* 16 & 17. Footer + Social Sharing */}
      <footer className="py-10 px-4 border-t border-[#263048] text-xs text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>{settings?.copyrightText || '© 2026 Creator Academy. Powered by Framekit.'}</div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/contact" className="hover:text-white">Contact</Link>
            <Link to="/privacy-policy" className="hover:text-white">Privacy</Link>
            <Link to="/terms-and-conditions" className="hover:text-white">Terms</Link>
            <Link to="/refund-policy" className="hover:text-white">Refund</Link>
            <Link to="/delivery-policy" className="hover:text-white">Delivery</Link>
            <button
              type="button"
              onClick={() => {
                const url = encodeURIComponent(window.location.href);
                window.open(`https://wa.me/?text=${url}`, '_blank');
              }}
              className="inline-flex items-center gap-1 text-[#22C55E] font-semibold"
            >
              <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp
            </button>
          </div>
        </div>
      </footer>

      {/* 18. Sticky Mobile Purchase Bar */}
      {stickyBtn && primaryProduct && (
        <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-[#080B16]/95 backdrop-blur-md border-t border-[#263048] px-4 py-2.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-slate-400 line-through">₹{primaryProduct.originalPrice}</div>
            <div className="text-lg font-extrabold text-[#22C55E]">₹{primaryProduct.sellingPrice}</div>
          </div>
          <button
            type="button"
            onClick={() => onBuyClick(primaryProduct, stickyBtn)}
            style={{ backgroundColor: stickyBtn.backgroundColor || '#22C55E', color: stickyBtn.textColor || '#fff' }}
            className="flex-1 h-11 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{stickyBtn.text}</span>
          </button>
        </div>
      )}
    </div>
  );
}
