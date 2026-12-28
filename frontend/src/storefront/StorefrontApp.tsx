import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import type {
  ButtonConfig,
  OfferCoupon,
  PageSection,
  ProductItem,
  ReviewItem,
  SalesPopupConfig,
  ThemeDefinition
} from '../../../shared/types';
import { apiFetch } from '../lib/api';
import { CheckoutModal, type PublicPaymentSummary } from './CheckoutModal';
import { CreatorAcademyTheme } from './themes/CreatorAcademyTheme';
import {
  CustomSandboxedTheme,
  DigiStoreTheme,
  EliteAcademyTheme,
  GamingXTheme,
  SellProTheme,
  ShopKartTheme
} from './themes/OtherThemes';

interface StorePayload {
  page: { pageSlug: string; themeId: string; sections: PageSection[] };
  theme: ThemeDefinition;
  customThemeContent: { html: string; css: string; mappings: Record<string, string> } | null;
  products: ProductItem[];
  buttons: ButtonConfig[];
  reviews: ReviewItem[];
  popups: SalesPopupConfig[];
  recentVerifiedSales: Array<{ customerName: string; productName: string; amount: number; createdAt: string }>;
  offers: OfferCoupon[];
  settings: Record<string, any>;
  marketing: { cookieConsentEnabled?: boolean };
  payment: PublicPaymentSummary;
}

export function StorefrontApp({ forcedSlug }: { forcedSlug?: string }) {
  const { themeSlug } = useParams();
  const [params] = useSearchParams();
  const preview = params.get('preview') === '1';
  const themeOverride = themeSlug || params.get('theme') || '';
  const pageSlug = forcedSlug || params.get('page') || 'home';

  const [store, setStore] = useState<StorePayload | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<ProductItem | null>(null);
  const [activePopupVisible, setActivePopupVisible] = useState(false);
  const [popupIndex, setPopupIndex] = useState(0);
  const [cookieDismissed, setCookieDismissed] = useState(false);

  useEffect(() => {
    const qs = new URLSearchParams({
      page: pageSlug,
      preview: preview ? '1' : '0'
    });
    if (themeOverride) qs.set('theme', themeOverride);
    apiFetch<StorePayload>(`/api/public/store?${qs.toString()}`)
      .then((res) => {
        setStore(res);
        // Apply dynamic SEO Title, Favicon, and Redirect rules from Admin Settings
        const seo = res.settings?.seo || {};
        if (seo.defaultTitle || res.settings?.storeName) {
          document.title = seo.defaultTitle || res.settings.storeName;
        }
        const upsertMeta = (name: string, content: string) => {
          if (!content) return;
          let m = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
          if (!m) {
            m = document.createElement('meta');
            m.name = name;
            document.head.appendChild(m);
          }
          m.content = content;
        };
        if (seo.metaDescription) upsertMeta('description', seo.metaDescription);
        if (seo.keywords) upsertMeta('keywords', seo.keywords);
        if (seo.googleSearchConsoleCode) upsertMeta('google-site-verification', seo.googleSearchConsoleCode);
        if (seo.indexingEnabled === false) upsertMeta('robots', 'noindex, nofollow');
        if (seo.canonicalUrl) {
          let can = document.querySelector<HTMLLinkElement>("link[rel='canonical']");
          if (!can) {
            can = document.createElement('link');
            can.rel = 'canonical';
            document.head.appendChild(can);
          }
          can.href = seo.canonicalUrl;
        }
        if (seo.structuredData) {
          let ld = document.querySelector<HTMLScriptElement>('script[data-fk-jsonld="1"]');
          if (!ld) {
            ld = document.createElement('script');
            ld.type = 'application/ld+json';
            ld.setAttribute('data-fk-jsonld', '1');
            document.head.appendChild(ld);
          }
          ld.textContent = seo.structuredData;
        }
        if (res.settings?.faviconUrl) {
          let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
          if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
          }
          link.href = res.settings.faviconUrl;
        }
        const matchedRedirect = (seo.redirects || []).find(
          (r: { from: string; to: string }) => r.from && r.to && r.from === window.location.pathname
        );
        if (matchedRedirect) {
          window.location.replace(matchedRedirect.to);
          return;
        }
        // Track genuine PageView
        apiFetch('/api/public/track', {
          method: 'POST',
          body: JSON.stringify({
            eventName: 'PageView',
            pageSlug,
            device: window.innerWidth < 768 ? 'mobile' : 'desktop'
          })
        }).catch(() => {});
      })
      .catch(() => {});
  }, [pageSlug, preview, themeOverride]);

  // Timed Sales Popup rotation — slides in from left corner and stays for displayDurationSec
  useEffect(() => {
    const enabledList = (store?.popups || []).filter((p) => p.enabled);
    if (!enabledList.length) {
      setActivePopupVisible(false);
      return;
    }

    let cancelled = false;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let nextTimer: ReturnType<typeof setTimeout> | undefined;

    const runCycle = (idx: number, initialDelayMs: number) => {
      if (cancelled) return;
      const current = enabledList[idx % enabledList.length];
      showTimer = setTimeout(() => {
        if (cancelled) return;
        setPopupIndex(idx % enabledList.length);
        setActivePopupVisible(true);

        const stayMs = Math.max(1, Number(current.displayDurationSec || 5)) * 1000;
        hideTimer = setTimeout(() => {
          if (cancelled) return;
          setActivePopupVisible(false);
          const gapMs =
            enabledList.length > 1
              ? Math.max(1000, Number(current.intervalSec || 3) * 1000)
              : Math.max(3000, Number(current.intervalSec || 10) * 1000);
          nextTimer = setTimeout(() => runCycle(idx + 1, 0), gapMs);
        }, stayMs);
      }, initialDelayMs);
    };

    const firstDelay = Math.max(1, Number(enabledList[0].firstDelaySec || 2)) * 1000;
    runCycle(0, firstDelay);

    return () => {
      cancelled = true;
      if (showTimer) clearTimeout(showTimer);
      if (hideTimer) clearTimeout(hideTimer);
      if (nextTimer) clearTimeout(nextTimer);
    };
  }, [store]);

  if (!store) {
    return (
      <div className="min-h-screen bg-[#080B16] flex items-center justify-center text-white text-sm">
        Loading Framekit Storefront...
      </div>
    );
  }

  if ((store.settings?.maintenanceMode || store.settings?.websiteEnabled === false) && !preview) {
    return (
      <div className="min-h-screen bg-[#080B16] text-white flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-3 rounded-2xl border border-white/10 bg-white/5 p-6">
          <h1 className="text-2xl font-bold">
            {store.settings?.websiteEnabled === false ? 'Store Currently Offline' : 'Store Under Maintenance'}
          </h1>
          <p className="text-sm text-slate-300">
            {store.settings?.maintenanceMessage ||
              'We are updating our digital catalog. Please check back shortly.'}
          </p>
        </div>
      </div>
    );
  }

  const handleBuyClick = (product: ProductItem, button?: ButtonConfig) => {
    apiFetch('/api/public/track', {
      method: 'POST',
      body: JSON.stringify({
        eventName: 'BuyNowClick',
        pageSlug,
        productId: product.id,
        buttonId: button?.id || '',
        amount: product.sellingPrice
      })
    }).catch(() => {});

    // Check active checkout mode
    const normalizeExternal = (u: string) =>
      !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(u) && !u.startsWith('/') && u.includes('.') ? `https://${u}` : u;
    const pay = store.payment;
    if (button?.overrideGlobal && button.action !== 'checkout' && button.redirectUrl) {
      window.open(normalizeExternal(button.redirectUrl), button.openInNewTab ? '_blank' : '_self', 'noopener');
      return;
    }

    if (pay.activeMode === 'redirect') {
      if (pay.redirect.destinationType === 'google_form' && pay.redirect.embedGoogleForm) {
        setCheckoutProduct(product);
        return;
      }
      const targetUrl = button?.redirectUrl || pay.redirect.redirectUrl;
      if (targetUrl) {
        window.open(normalizeExternal(targetUrl), pay.redirect.openInNewTab ? '_blank' : '_self', 'noopener');
        return;
      }
    }

    // API Mode Checkout Modal
    setCheckoutProduct(product);
  };

  const activeThemeId = themeOverride || store.theme?.id || 'creator-academy';
  const themeProps = {
    sections: store.page?.sections || [],
    products: store.products || [],
    buttons: store.buttons || [],
    reviews: store.reviews || [],
    offers: store.offers || [],
    settings: store.settings || {},
    onBuyClick: handleBuyClick
  };

  const renderTheme = () => {
    if (store.theme?.isCustom && store.customThemeContent && !themeOverride) {
      return (
        <CustomSandboxedTheme
          html={store.customThemeContent.html}
          css={store.customThemeContent.css}
          mappings={store.customThemeContent.mappings}
          products={store.products}
          buttons={store.buttons}
          onBuyClick={handleBuyClick}
        />
      );
    }
    switch (activeThemeId) {
      case 'shopkart':
        return <ShopKartTheme {...themeProps} />;
      case 'digistore':
        return <DigiStoreTheme {...themeProps} />;
      case 'sellpro':
        return <SellProTheme {...themeProps} />;
      case 'gamingx':
        return <GamingXTheme {...themeProps} />;
      case 'elite-academy':
        return <EliteAcademyTheme {...themeProps} />;
      default:
        return <CreatorAcademyTheme {...themeProps} />;
    }
  };

  const enabledPopups = (store.popups || []).filter((p) => p.enabled);
  const popup = enabledPopups[popupIndex % Math.max(1, enabledPopups.length)];
  const isMultiSlide = enabledPopups.length >= 2;
  const latestRealSale = store.recentVerifiedSales?.[0];
  const popupProductLabel =
    popup?.customProductName ||
    store.products?.find((pr) => pr.id === popup?.productId)?.name ||
    '';

  return (
    <>
      {renderTheme()}

      {/* Sales Popup Widget — slides cleanly from left corner (always left-corner when 2+ popups are active) */}
      {popup && popup.enabled && activePopupVisible && (
        <div
          key={`${popup.id}-${popupIndex}`}
          className={`fixed z-40 max-w-xs rounded-2xl shadow-2xl border p-3.5 flex items-center gap-3 animate-fk-slide-left ${
            popup.style === 'Dark Glass'
              ? 'bg-[#0F1130]/95 text-white border-white/15 backdrop-blur-md'
              : 'bg-white text-[#0F1028] border-[#E2E8F0]'
          } ${
            isMultiSlide || popup.position === 'bottom-left'
              ? 'bottom-20 sm:bottom-5 left-4'
              : popup.position === 'bottom-right'
                ? 'bottom-20 sm:bottom-5 right-4'
                : popup.position === 'top-left'
                  ? 'top-20 left-4'
                  : popup.position === 'top-right'
                    ? 'top-20 right-4'
                    : 'bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="text-xs min-w-0 flex-1">
            <div className="font-bold flex items-center gap-1.5">
              <span>
                {popup.mode === 'demo_labeled'
                  ? 'New order (Demo)'
                  : popup.mode === 'announcement'
                    ? 'Special Offer'
                    : 'New order (Verified)'}
              </span>
            </div>
            <div className={`${popup.style === 'Dark Glass' ? 'text-slate-300' : 'text-[#64748B]'} truncate`}>
              {popup.id === 'popup-verified-orders' && popup.mode === 'verified_orders' && latestRealSale && !popup.customProductName
                ? `${latestRealSale.customerName} just purchased for ₹${Number(latestRealSale.amount || 0).toLocaleString('en-IN')}`
                : `${popup.sampleCustomerName} just purchased ${popupProductLabel ? `${popupProductLabel} ` : ''}for ₹${Number(popup.sampleAmount || 0).toLocaleString('en-IN')}`}
            </div>
          </div>
          {popup.showCloseButton && (
            <button onClick={() => setActivePopupVisible(false)} className="text-[#64748B] hover:text-[#0F1028]">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Cookie Consent */}
      {store.marketing?.cookieConsentEnabled && !cookieDismissed && (
        <div className="fixed bottom-4 right-4 z-30 bg-[#0F1130] text-white text-xs p-3.5 rounded-xl border border-white/15 shadow-lg flex items-center gap-3 max-w-sm">
          <span>We use essential cookies to process orders & analytics securely.</span>
          <button
            type="button"
            onClick={() => setCookieDismissed(true)}
            className="px-3 py-1 rounded-lg bg-[#7C3AED] font-semibold shrink-0"
          >
            Accept
          </button>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutProduct && (
        <CheckoutModal product={checkoutProduct} payment={store.payment} onClose={() => setCheckoutProduct(null)} />
      )}
    </>
  );
}
