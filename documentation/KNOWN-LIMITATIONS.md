# FRAMEKIT — Known Limitations & External Setup Notes

1. **External Payment Gateways (Razorpay & Cashfree):**
   - Real API credential verification (`Verify Credentials`) and order creation require valid Test/Live Razorpay or Cashfree keys pasted by the owner in `Admin Panel > Payments`, plus outbound internet access to `api.razorpay.com` / `sandbox.cashfree.com`.
   - **Buy Now Redirect Mode** (`https://rzp.io/rzp/oXtrwnC`, Cashfree Form, SuperProfile, Google Form) works immediately with zero API keys.
2. **Hosted Payment Link Confirmations:**
   - Redirecting a customer to an external payment link (`rzp.io` / Google Form) does not automatically confirm payment on Framekit unless Razorpay/Cashfree webhooks or API Mode are configured.
3. **Email & Google Drive Delivery:**
   - When `SMTP_HOST` is not set in `.env`, delivery emails are recorded safely in the server's `email_outbox` table (`Admin Panel > Delivery > Email Delivery Outbox`) rather than dispatched externally.
   - Google Drive automated reader access requires configuring a Google Service Account (`GOOGLE_DRIVE_CLIENT_EMAIL` + `GOOGLE_DRIVE_PRIVATE_KEY`) and sharing the private file with that service account.
4. **Custom Uploaded ZIP Themes:**
   - For Admin Panel security, uploaded `<script>` tags inside third-party ZIP themes are stripped/quarantined and rendered inside a sandboxed `<iframe>`. Complex React/SPA third-party bundles are not automatically converted into editable blocks.
5. **Firebase Cloud Deployment vs Local Runtime:**
   - Out-of-the-box local development runs on Node.js + Express + built-in SQLite (`node:sqlite`) with AES-256-GCM encryption. `firebase.json`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`, and `functions/` are included for Firebase deployment.
