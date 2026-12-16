# FRAMEKIT — Verification & Test Report

**Test Date:** 2026-12-15  
**Node Version:** v24.22.1  
**Build & Test Command:** `npm run build`, `npm --prefix functions run build`, `npm test`

## 1. Compilation & Production Build Results
| Target | Command | Result |
| --- | --- | --- |
| Backend TypeScript | `npm --prefix backend run build` (`tsc`) | Passed (0 errors) |
| Frontend TypeScript + Vite | `npm --prefix frontend run build` (`tsc -b && vite build`) | Passed (2038 modules, route-split chunks) |
| Firebase Cloud Functions | `npm --prefix functions run build` (`tsc`) | Passed (0 errors) |

## 2. Automated API & Security Test Suite (`tests/api.test.mjs`)
All **8 / 8** automated tests passed (`0 failed`, `0 skipped`):

1. **01. Health check & private admin route blocks unauthenticated requests** — Passed (`GET /api/health` -> 200, unauthenticated `GET /api/admin/dashboard` -> 401).
2. **02. First-time owner setup (no hardcoded password) & authenticated session** — Passed (`rohtjan4@gmail.com` setup via `/api/auth/setup-owner`, HttpOnly session cookie verified via `/api/auth/me`).
3. **03. Product management & live storefront sync without rebuild** — Passed (created product immediately visible on `/api/public/store`).
4. **04. Global Buy Now button update triggers price-mismatch warning then applies on confirm** — Passed (409 warning returned on multi-price scope, confirmed apply updated >= 4 buttons).
5. **05. Payment Gateway Div 02 redirect & Div 01 strict verification (no fake success)** — Passed (`Save & Apply URL` updates `activeMode` to `redirect`; invalid Razorpay prefix returns `verified: false` / `Invalid Credentials`; `/api/public/store` exposes zero secret fields).
6. **06. Website Builder draft, publish & version restore** — Passed (draft sections published with version snapshot ID).
7. **07. Sample Theme ZIP download & Theme switching preserves business data** — Passed (`/api/admin/themes/sample-zip` returns valid ZIP; activating `shopkart` updates active theme while preserving products).
8. **08. Coupon validation, protected download rejection & secret-free backups** — Passed (`SAVE20` calculates server discount; unknown download token returns 404; forged Razorpay webhook signature returns 401; backup excludes `paymentSecrets`).

## 3. External Configuration Pending (Cannot Run Live Without Owner Accounts)
- Live Razorpay / Cashfree credential verification against external provider APIs requires the owner's real Test/Live API keys inside `Admin Panel > Payments`.
- Live SMTP email delivery and Private Google Drive file sharing require optional `.env` credentials (`SMTP_*` / `GOOGLE_DRIVE_*`).
- Firebase production deploy (`firebase deploy`) requires logging into the owner's Firebase account.
