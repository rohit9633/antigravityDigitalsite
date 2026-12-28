export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export function emitAdminChangePopup(title: string, detail = '') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('fk-admin-change', { detail: { title, detail } }));
}

function buildAdminChangeLabel(
  url: string,
  method: string,
  reqBody: Record<string, unknown>,
  resData: Record<string, unknown>
): { title: string; detail: string } | null {
  const m = method.toUpperCase();
  if (m === 'GET') return null;

  // Never trigger green success popup on auth login/logout or failed verification
  if (url.includes('/api/auth/login') || url.includes('/api/auth/logout') || url.includes('/api/auth/reverify')) {
    return null;
  }
  if (url.includes('/api/payments/admin/verify')) {
    if (resData.verified === false) return null;
    return {
      title: `Verified: ${String(reqBody.provider || 'Gateway').toUpperCase()} Credentials`,
      detail: String(resData.status || 'Verification Successful')
    };
  }

  if (url.includes('/api/admin/builder/publish')) {
    return { title: `Published: /${String(reqBody.pageSlug || 'home')}`, detail: 'Live storefront updated' };
  }
  if (url.includes('/api/admin/builder/draft')) {
    return { title: `Draft Saved: /${String(reqBody.pageSlug || 'home')}`, detail: 'Website Builder changes saved' };
  }
  if (url.includes('/api/admin/builder/duplicate-page')) {
    return { title: `Page Created: /${String(reqBody.newSlug || '')}`, detail: 'Landing page duplicated' };
  }
  if (url.includes('/api/admin/builder/restore-version')) {
    return { title: 'Version Restored', detail: 'Previous snapshot loaded into draft' };
  }
  if (url.includes('/api/admin/themes/upload-zip')) {
    const rep = resData.report as Record<string, unknown> | undefined;
    return { title: `Theme Uploaded: ${String(rep?.name || 'Custom ZIP')}`, detail: 'Ready to map & activate' };
  }
  if (url.includes('/api/admin/themes/live-mode')) {
    const mode = resData.themeLiveMode === 'multiple' ? 'Multiple Themes Live (Same Domain)' : 'Single Theme Live';
    return { title: `Theme Mode: ${mode}`, detail: 'Storefront live routing updated' };
  }
  if (url.includes('/api/admin/themes/live-all')) {
    return { title: 'All Themes Updated on Domain', detail: 'Multi-theme live status saved' };
  }
  if (url.includes('/api/admin/themes/') && url.endsWith('/toggle-live')) {
    return { title: 'Theme Live Status Updated', detail: 'Same-domain live themes refreshed' };
  }
  if (url.includes('/api/admin/themes/') && url.endsWith('/activate')) {
    const themes = resData.themes as Array<Record<string, unknown>> | undefined;
    const active = themes?.find((t) => t.active);
    return { title: `Live Theme Active: ${String(active?.name || 'Selected Theme')}`, detail: 'Storefront appearance updated' };
  }
  if (url.includes('/api/admin/themes/') && url.endsWith('/mappings')) {
    return { title: 'Theme Mappings Saved', detail: 'Custom element bindings updated' };
  }
  if (url.includes('/api/admin/themes/') && url.endsWith('/duplicate')) {
    const t = resData.theme as Record<string, unknown> | undefined;
    return { title: `Theme Duplicated: ${String(t?.name || 'Copy')}`, detail: '' };
  }
  if (url.includes('/api/admin/themes/') && url.endsWith('/pin')) {
    const t = resData.theme as Record<string, unknown> | undefined;
    return {
      title: `${t?.pinned ? 'Theme Pinned' : 'Theme Unpinned'}: ${String(t?.name || 'Theme')}`,
      detail: ''
    };
  }
  if (url.includes('/api/admin/themes/') && url.endsWith('/html') && m === 'PUT') {
    return { title: 'Custom Theme Page Updated', detail: 'Saved directly from Visual Editor' };
  }
  if (url.includes('/api/admin/themes/') && m === 'PUT') {
    const t = resData.theme as Record<string, unknown> | undefined;
    return { title: `Theme Renamed: ${String(t?.name || reqBody.name || 'Theme')}`, detail: '' };
  }
  if (url.includes('/api/admin/themes/') && m === 'DELETE') {
    return { title: 'Theme Deleted', detail: '' };
  }
  if (url.includes('/api/admin/products')) {
    if (m === 'DELETE') return { title: 'Product Deleted', detail: '' };
    const prod = resData.product as Record<string, unknown> | undefined;
    return { title: `Product Saved: ${String(prod?.name || reqBody.name || 'Product')}`, detail: '' };
  }
  if (url.includes('/api/admin/buttons/global-apply')) {
    const count = Number(resData.updatedCount || 0);
    if (reqBody.clearUrl) {
      return { title: `Buttons Cleared (${count})`, detail: 'Redirect URLs cleared' };
    }
    return { title: `Buttons Updated (${count}): ${String(reqBody.text || 'Buy Now')}`, detail: '' };
  }
  if (url.includes('/api/admin/buttons')) {
    if (m === 'DELETE') return { title: 'Button Deleted', detail: '' };
    const btn = resData.button as Record<string, unknown> | undefined;
    return { title: `Button Saved: ${String(btn?.name || reqBody.name || 'CTA Button')}`, detail: '' };
  }
  if (url.includes('/api/payments/admin/activate-api')) {
    return { title: `Payment Activated: ${String(reqBody.provider || '').toUpperCase()}`, detail: String(resData.status || '') };
  }
  if (url.includes('/api/payments/admin/save-redirect')) {
    return {
      title: `Payment Redirect Saved: ${String(reqBody.buttonText || 'Buy Now')}`,
      detail: `${Number(resData.updatedButtonsCount || 0)} buttons updated`
    };
  }
  if (url.includes('/api/payments/admin/switch-mode')) {
    return { title: `Payment Mode Changed: ${String(reqBody.mode || '').toUpperCase()}`, detail: '' };
  }
  if (url.includes('/api/payments/admin/disable-api')) {
    return { title: `Gateway Disabled: ${String(reqBody.provider || '').toUpperCase()}`, detail: '' };
  }
  if (url.includes('/api/payments/admin/remove-credentials')) {
    return { title: `Credentials Cleared: ${String(reqBody.provider || '').toUpperCase()}`, detail: '' };
  }
  if (url.includes('/api/admin/delivery/') && url.endsWith('/revoke')) {
    return { title: 'Download Access Revoked', detail: '' };
  }
  if (url.includes('/api/admin/delivery/') && url.endsWith('/resend')) {
    return { title: 'Product Delivery Resent', detail: 'Email queued for customer' };
  }
  if (url.includes('/api/admin/orders/') && url.endsWith('/status')) {
    return { title: `Order Status Changed: ${String(reqBody.status || '').toUpperCase()}`, detail: '' };
  }
  if (url.includes('/api/admin/customers')) {
    if (m === 'DELETE') return { title: 'Customer Deleted', detail: '' };
    const cust = resData.customer as Record<string, unknown> | undefined;
    return { title: `Customer Saved: ${String(cust?.name || reqBody.name || 'Customer')}`, detail: '' };
  }
  if (url.includes('/api/admin/reviews/generate-demo')) {
    return { title: 'Demo Reviews Generated', detail: '3 labeled sample reviews added' };
  }
  if (url.includes('/api/admin/reviews')) {
    if (m === 'DELETE') return { title: 'Review Deleted', detail: '' };
    const rev = resData.review as Record<string, unknown> | undefined;
    return {
      title: `Review Updated: ${String(rev?.customerName || reqBody.customerName || 'Customer')}`,
      detail: `${String(rev?.rating || reqBody.rating || 5)}★ • ${String(rev?.status || '')}`
    };
  }
  if (url.includes('/api/admin/popups')) {
    if (m === 'DELETE') return { title: 'Sales Popup Deleted', detail: '' };
    const pop = resData.popup as Record<string, unknown> | undefined;
    return { title: `Sales Popup Saved: ${String(pop?.name || reqBody.name || 'Popup')}`, detail: '' };
  }
  if (url.includes('/api/admin/offers')) {
    if (m === 'DELETE') return { title: 'Offer Deleted', detail: '' };
    const off = resData.offer as Record<string, unknown> | undefined;
    return { title: `Offer Saved: ${String(off?.code || reqBody.code || 'Coupon')}`, detail: '' };
  }
  if (url.includes('/api/admin/marketing')) {
    return { title: 'Marketing & Analytics Updated', detail: '' };
  }
  if (url.includes('/api/admin/media')) {
    if (m === 'DELETE') return { title: 'Media File Deleted', detail: '' };
    const item = resData.item as Record<string, unknown> | undefined;
    return { title: `Media Saved: ${String(item?.name || 'File')}`, detail: '' };
  }
  if (url.includes('/api/admin/pages')) {
    if (m === 'DELETE') return { title: 'Page Deleted', detail: '' };
    const page = resData.page as Record<string, unknown> | undefined;
    return { title: `Page Saved: ${String(page?.title || reqBody.title || 'Page')}`, detail: '' };
  }
  if (url.includes('/api/admin/seo/broken-links-scan')) {
    return {
      title: 'Broken Link Scan Completed',
      detail: `${Number(resData.brokenCount || 0)} broken / ${Number(resData.totalChecked || 0)} checked`
    };
  }
  if (url.includes('/api/admin/domain/verify')) {
    return { title: 'Domain Connection Checked', detail: 'DNS, SSL & Hosting status updated' };
  }
  if (url.includes('/api/admin/settings')) {
    return { title: `Settings Saved: ${String(reqBody.storeName || 'Store Settings')}`, detail: '' };
  }
  if (url.includes('/api/auth/profile')) {
    return { title: `Admin Profile Updated: ${String(reqBody.name || 'Owner')}`, detail: '' };
  }
  if (url.includes('/api/auth/sessions/') && m === 'DELETE') {
    return { title: 'Device Session Logged Out', detail: '' };
  }
  if (url.includes('/api/admin/backups/create')) {
    const bak = resData.backup as Record<string, unknown> | undefined;
    return { title: `Backup Created: ${String(bak?.name || 'Backup')}`, detail: '' };
  }
  if (url.includes('/api/admin/backups/') && url.endsWith('/restore')) {
    return { title: 'Website Restored from Backup', detail: '' };
  }
  if (url.includes('/api/admin/health/scan')) {
    const sum = resData.summary as Record<string, unknown> | undefined;
    return {
      title: 'Website Health Check Completed',
      detail: `${Number(sum?.workingCount || 0)}/30 Working • ${Number(sum?.checkCount || 0)} Check • ${Number(sum?.errorCount || 0)} Error`
    };
  }
  if (url.includes('/api/auth/verify-email')) {
    return { title: 'Admin Email Verified', detail: '' };
  }
  if (url.includes('/api/auth/recovery-test')) {
    return { title: 'Account Recovery Verified', detail: String(resData.recoveryEmail || '') };
  }
  if (url.includes('/api/auth/2fa/recovery-codes/generate')) {
    return { title: '8 New Recovery Codes Generated', detail: 'Store them safely!' };
  }
  if (url.includes('/api/auth/reverify')) {
    return { title: 'Password Re-Authentication Verified', detail: 'Sensitive actions unlocked' };
  }
  if (url.includes('/api/auth/change-password')) {
    return { title: 'Admin Password Changed', detail: '' };
  }
  if (url.includes('/api/auth/2fa/enable')) {
    return { title: '2FA Security Enabled', detail: '' };
  }
  if (url.includes('/api/auth/staff')) {
    return m === 'DELETE' ? { title: 'Staff Account Removed', detail: '' } : { title: 'Staff Account Added', detail: '' };
  }

  return null;
}

export async function apiFetch<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {})
  };

  const resp = await fetch(url, {
    ...options,
    headers,
    credentials: 'include'
  });

  const contentType = resp.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await resp.json() : {};

  if (!resp.ok) {
    throw new ApiError(
      String((data as Record<string, unknown>)?.error || (data as Record<string, unknown>)?.message || `HTTP ${resp.status}`),
      resp.status,
      data as Record<string, unknown>
    );
  }

  let parsedReqBody: Record<string, unknown> = {};
  if (!isFormData && typeof options.body === 'string') {
    try {
      parsedReqBody = JSON.parse(options.body) as Record<string, unknown>;
    } catch {
      parsedReqBody = {};
    }
  }
  const changeNotice = buildAdminChangeLabel(url, options.method || 'GET', parsedReqBody, data as Record<string, unknown>);
  if (changeNotice) {
    emitAdminChangePopup(changeNotice.title, changeNotice.detail);
  }

  return data as T;
}
