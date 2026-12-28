import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AdminLayout } from './admin/components/AdminLayout';
import { ADMIN_BASE_PATH, ADMIN_LOGIN_PATH, adminRoute } from './admin/adminConfig';
import { StorefrontApp } from './storefront/StorefrontApp';
import { DownloadAccessPage, PaymentStatusPage, ThankYouPage } from './storefront/StatusPages';
import { StaticLegalPage } from './storefront/StaticPages';

const LoginPage = lazy(() => import('./admin/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const DashboardPage = lazy(() => import('./admin/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const WebsiteBuilderPage = lazy(() => import('./admin/pages/WebsiteBuilderPage').then((m) => ({ default: m.WebsiteBuilderPage })));
const ThemesPage = lazy(() => import('./admin/pages/ThemesPage').then((m) => ({ default: m.ThemesPage })));
const ProductsPage = lazy(() => import('./admin/pages/ProductsPage').then((m) => ({ default: m.ProductsPage })));
const ButtonManagerPage = lazy(() => import('./admin/pages/ButtonManagerPage').then((m) => ({ default: m.ButtonManagerPage })));
const PaymentsPage = lazy(() => import('./admin/pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const DeliveryPage = lazy(() => import('./admin/pages/DeliveryPage').then((m) => ({ default: m.DeliveryPage })));
const OrdersPage = lazy(() => import('./admin/pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const CustomersPage = lazy(() => import('./admin/pages/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const ReviewsPage = lazy(() => import('./admin/pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const SalesPopupsPage = lazy(() => import('./admin/pages/SalesPopupsPage').then((m) => ({ default: m.SalesPopupsPage })));
const OffersPage = lazy(() => import('./admin/pages/OffersPage').then((m) => ({ default: m.OffersPage })));
const MarketingPage = lazy(() => import('./admin/pages/MarketingPage').then((m) => ({ default: m.MarketingPage })));
const MediaLibraryPage = lazy(() => import('./admin/pages/MediaLibraryPage').then((m) => ({ default: m.MediaLibraryPage })));
const PagesSeoPage = lazy(() => import('./admin/pages/PagesSeoPage').then((m) => ({ default: m.PagesSeoPage })));
const SettingsPage = lazy(() => import('./admin/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function ProtectedAdmin({ children }: { children: React.ReactNode }) {
  const { admin, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FEFEFE] flex items-center justify-center text-sm text-[#64748B]">
        Verifying admin session...
      </div>
    );
  }
  if (!admin) {
    return <Navigate to={ADMIN_LOGIN_PATH} replace />;
  }
  return <AdminLayout>{children}</AdminLayout>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center text-sm text-[#64748B]">Loading...</div>
          }
        >
          <Routes>
            {/* Public Storefront Routes */}
            <Route path="/" element={<StorefrontApp />} />
            <Route path="/t/:themeSlug" element={<StorefrontApp />} />
            <Route path="/theme/:themeSlug" element={<StorefrontApp />} />
            <Route path="/product/:slug" element={<StorefrontApp />} />
            <Route path="/category/:slug" element={<StorefrontApp />} />
            <Route path="/landing/:slug" element={<StorefrontApp />} />
            <Route path="/checkout" element={<StorefrontApp />} />
            <Route path="/page/:slug" element={<StaticLegalPage />} />
            <Route path="/about" element={<StaticLegalPage forcedSlug="about" />} />
            <Route path="/contact" element={<StaticLegalPage forcedSlug="contact" />} />
            <Route path="/privacy-policy" element={<StaticLegalPage forcedSlug="privacy-policy" />} />
            <Route path="/terms-and-conditions" element={<StaticLegalPage forcedSlug="terms-and-conditions" />} />
            <Route path="/refund-policy" element={<StaticLegalPage forcedSlug="refund-policy" />} />
            <Route path="/delivery-policy" element={<StaticLegalPage forcedSlug="delivery-policy" />} />

            {/* Public Payment Status & Authorized Digital Delivery */}
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/payment-success" element={<ThankYouPage />} />
            <Route path="/payment-failed" element={<PaymentStatusPage status="failed" />} />
            <Route path="/payment-pending" element={<PaymentStatusPage status="pending" />} />
            <Route path="/payment-cancelled" element={<PaymentStatusPage status="cancelled" />} />
            <Route path="/download/:token" element={<DownloadAccessPage />} />

            {/* Admin Royal Auth & 16 Protected Modules */}
            <Route path={ADMIN_BASE_PATH} element={<LoginPage />} />
            <Route path={adminRoute('login')} element={<Navigate to={ADMIN_LOGIN_PATH} replace />} />
            <Route path={adminRoute('dashboard')} element={<ProtectedAdmin><DashboardPage /></ProtectedAdmin>} />
            <Route path={adminRoute('website-builder')} element={<ProtectedAdmin><WebsiteBuilderPage /></ProtectedAdmin>} />
            <Route path={adminRoute('themes')} element={<ProtectedAdmin><ThemesPage /></ProtectedAdmin>} />
            <Route path={adminRoute('products')} element={<ProtectedAdmin><ProductsPage /></ProtectedAdmin>} />
            <Route path={adminRoute('buttons')} element={<ProtectedAdmin><ButtonManagerPage /></ProtectedAdmin>} />
            <Route path={adminRoute('payments')} element={<ProtectedAdmin><PaymentsPage /></ProtectedAdmin>} />
            <Route path={adminRoute('delivery')} element={<ProtectedAdmin><DeliveryPage /></ProtectedAdmin>} />
            <Route path={adminRoute('orders')} element={<ProtectedAdmin><OrdersPage /></ProtectedAdmin>} />
            <Route path={adminRoute('customers')} element={<ProtectedAdmin><CustomersPage /></ProtectedAdmin>} />
            <Route path={adminRoute('reviews')} element={<ProtectedAdmin><ReviewsPage /></ProtectedAdmin>} />
            <Route path={adminRoute('sales-popups')} element={<ProtectedAdmin><SalesPopupsPage /></ProtectedAdmin>} />
            <Route path={adminRoute('offers')} element={<ProtectedAdmin><OffersPage /></ProtectedAdmin>} />
            <Route path={adminRoute('marketing')} element={<ProtectedAdmin><MarketingPage /></ProtectedAdmin>} />
            <Route path={adminRoute('media')} element={<ProtectedAdmin><MediaLibraryPage /></ProtectedAdmin>} />
            <Route path={adminRoute('pages')} element={<ProtectedAdmin><PagesSeoPage /></ProtectedAdmin>} />
            <Route path={adminRoute('settings')} element={<ProtectedAdmin><SettingsPage /></ProtectedAdmin>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
