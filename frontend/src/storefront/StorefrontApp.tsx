import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  const [params] = useSearchParams();
  const preview = params.get('preview') === '1';
  const themeOverride = params.get('theme') || '';
  const pageSlug = forcedSlug || params.get('page') || 'home';

  const [store, setStore] = useState<StorePayload | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<ProductItem | null>(null);
  const [activePopupVisible, setActivePopupVisible] = useState(false);
  const [cookieDismissed, setCookieDismissed] = useState(false);

  useEffect(() => {
    apiFetch<StorePayload>(`/api/public/store?page=${encodeURIComponent(pageSlug)}&preview=${preview ? '1' : '0'}`)
      .then((res) => {
        setStore(res);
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
  }, [pageSlug, preview]);

  // Timed Sales Popup display
  useEffect(() => {
    const popup = store?.popups?.[0];
    if (!popup || !popup.enabled) return;
    const t1 = setTimeout(() => setActivePopupVisible(true), (popup.firstDelaySec || 3) * 1000);
    return () => clearTimeout(t1);
  }, [store]);

  if (!store) {
    return (
      <div className="min-h-screen bg-[#080B16] flex items-center justify-center text-white text-sm">
        Loading Framekit Storefront...
      </div>
    );
  }

  if (store.settings?.maintenanceMode && !preview) {
    return (
      <div className="min-h-screen bg-[#080B16] text-white flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-2">
          <h1 className="text-2xl font-bold">Store Under Maintenance</h1>
          <p className="text-sm text-slate-300">We are updating our digital catalog. Please check back shortly.</p>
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
    const pay = store.payment;
    if (button?.overrideGlobal && button.action !== 'checkout' && button.redirectUrl) {
      window.open(button.redirectUrl, button.openInNewTab ? '_blank' : '_self', 'noopener');
      return;
    }

    if (pay.activeMode === 'redirect') {
      if (pay.redirect.destinationType === 'google_form' && pay.redirect.embedGoogleForm) {
        setCheckoutProduct(product);
        return;
      }
      const targetUrl = button?.redirectUrl || pay.redirect.redirectUrl;
      if (targetUrl) {
        window.open(targetUrl, pay.redirect.openInNewTab ? '_blank' : '_self', 'noopener');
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

  const popup = store.popups?.[0];
  const latestRealSale = store.recentVerifiedSales?.[0];

  return (
    <>
      {renderTheme()}

      {/* Sales Popup Widget */}
      {popup && popup.enabled && activePopupVisible && (
        <div
          className={`fixed z-40 max-w-xs rounded-2xl shadow-2xl border p-3.5 flex items-center gap-3 ${
            popup.style === 'Dark Glass'
              ? 'bg-[#0F1130]/95 text-white border-white/15 backdrop-blur-md'
              : 'bg-white text-[#0F1028] border-[#E2E8F0]'
          } ${
            popup.position === 'bottom-right'
              ? 'bottom-20 sm:bottom-5 right-4'
              : popup.position === 'top-left'
                ? 'top-20 left-4'
                : popup.position === 'top-right'
                  ? 'top-20 right-4'
                  : popup.position === 'bottom-center'
                    ? 'bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2'
                    : 'bottom-20 sm:bottom-5 left-4'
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
              {popup.id === 'popup-verified-orders' && popup.mode === 'verified_orders' && latestRealSale
                ? `${latestRealSale.customerName} just purchased for ₹${Number(latestRealSale.amount || 0).toLocaleString('en-IN')}`
                : `${popup.sampleCustomerName} just purchased for ₹${Number(popup.sampleAmount || 0).toLocaleString('en-IN')}`}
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
