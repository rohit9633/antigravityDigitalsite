# FRAMEKIT V2.0 — Full-Stack No-Code Digital Store & Website Management Platform

**Framekit** एक complete, secure, full-stack **No-Code Website Management Platform, Digital Product Store, E-Commerce & Visual Landing Page Builder** है।

## मुख्य विशेषताएँ (Key Highlights)
- **Private 16-Menu Admin Panel (`/admin/login` & `/#admin`):** Exact Framekit Navy (`#0F1130`) + Purple (`#8543F8` / `#6722DD`) design system।
- **No-Code Control:** प्रोडक्ट जोड़ना, कीमत बदलना, टेक्स्ट/इमेज/वीडियो बदलना, Buy Now लिंक बदलना, थीम बदलना और पेमेंट गेटवे सेट करना — सब कुछ Admin Panel से होता है (बिना कोडिंग के)।
- **3-Column Visual Website Builder:** Drag-and-drop sections, live click-to-edit preview, desktop/tablet/mobile viewports, version history & draft/publish।
- **5+ Ready-Made Themes + Custom ZIP Uploader:**
  - `Framekit Academy` (Original Dark Creator Academy Theme)
  - `ShopKart` (White & Blue E-Commerce + Cart)
  - `DigiStore` (Purple & White Digital Marketplace)
  - `SellPro` (Orange & Cream Single-Product Sales Funnel)
  - `GamingX` (Black & Neon Green Tech/Gaming Store)
  - `Elite Academy` (Navy & Gold Course Hub)
  - **Custom Theme ZIP Upload:** 10-step wizard + security sanitizer + element mapping + downloadable sample ZIP।
- **Two-Card Payment Gateway Manager:**
  - **Div 01 — API Keys (.env):** Razorpay और Cashfree के लिए encrypted server-side credential vault + real API `Verify Credentials` + `Save & Activate` (Test & Live modes)।
  - **Div 02 — Buy Now Redirect:** Razorpay Payment Link, Cashfree Payment Form, SuperProfile, Google Form या Custom URL पर 1-क्लिक redirect और `Apply to all buy buttons`।
- **Automatic Digital Product Delivery:** Payment verification के बाद tokenized secure download (`/download/:token`), download limits, expiry, email delivery, और optional Google Drive API access।
- **Guest Checkout:** कस्टमर बिना लॉगिन, बिना साइनअप और बिना OTP के तुरंत खरीद सकता है।

## Quick Local Start (अपने कंप्यूटर पर कैसे चलाएं)
```bash
# 1. Dependencies install करें (अगर पहले से नहीं हैं)
npm run install:all

# 2. Optional: .env file बनाएं (.env.example से कॉपी करके)
copy .env.example .env

# 3. Development Mode (Backend API :4000 + Frontend :5173)
npm run dev

# 4. Production Build & Test
npm run build
npm test
```

- **Public Storefront:** `http://localhost:5173/`
- **Admin Panel:** `http://localhost:5173/admin/login` (Initial owner email: `rohtjan4@gmail.com`)
- **Initial Setup:** पहली बार `/admin/login` खोलने पर आपसे अपना खुद का मजबूत Owner Password सेट करने को कहा जाएगा (कोई hardcoded password नहीं है)।

## Documentation Index
- [Admin Guide (Hindi/Hinglish)](./documentation/ADMIN-GUIDE-HINDI.md)
- [Firebase Setup Guide (Hindi)](./documentation/FIREBASE-SETUP-HINDI.md)
- [Payment Setup Guide (Hindi)](./documentation/PAYMENT-SETUP-HINDI.md)
- [Theme ZIP Upload Guide (Hindi)](./documentation/THEME-UPLOAD-GUIDE-HINDI.md)
- [Deployment Guide (Hindi)](./documentation/DEPLOYMENT-GUIDE-HINDI.md)
- [Security Guide (Hindi)](./documentation/SECURITY-GUIDE-HINDI.md)
- [Project Requirements](./documentation/PROJECT-REQUIREMENTS.md)
- [Implementation Status](./documentation/IMPLEMENTATION-STATUS.md)
- [Test Report](./documentation/TEST-REPORT.md)
- [Known Limitations](./documentation/KNOWN-LIMITATIONS.md)
