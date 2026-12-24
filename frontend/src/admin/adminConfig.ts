export const ADMIN_BASE_PATH = '/RoyalAdminLogin';
export const ADMIN_LOGIN_PATH = ADMIN_BASE_PATH;
export const ADMIN_BRAND_NAME = 'Admin Royal';

export function adminRoute(sub?: string): string {
  if (!sub) return ADMIN_BASE_PATH;
  return `${ADMIN_BASE_PATH}/${sub.replace(/^\/+/, '')}`;
}
