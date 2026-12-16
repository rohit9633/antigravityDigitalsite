# Deployment Guide (हिंदी में)

## Option 1: Single Node.js Server (VPS / Railway / Render / Cloud Run)
1. `.env.example` को `.env` में कॉपी करें और कम से कम `FRAMEKIT_MASTER_KEY` तथा `FRAMEKIT_SESSION_SECRET` में 32+ random characters डालें।
2. Production build चलाएं:
   ```bash
   npm run install:all
   npm run build
   ```
3. Server शुरू करें:
   ```bash
   npm start
   ```
   यह एक ही Express सर्वर पर आपका `/api/*` बैकएंड और `frontend/dist` पब्लिक/एडमिन वेबसाइट दोनों सर्व करता है।

## Option 2: Firebase Hosting + Cloud Functions
1. `firebase.json`, `firestore.rules`, `storage.rules`, और `functions/` पहले से तैयार हैं।
2. `npm run build` चलाएं और `firebase deploy` चलाएं।

## Google Drive Private Product Delivery Setup
1. Google Cloud Console में एक Service Account बनाएं और Drive API चालू करें।
2. Service Account JSON से `GOOGLE_DRIVE_CLIENT_EMAIL` और `GOOGLE_DRIVE_PRIVATE_KEY` `.env` में डालें।
3. अपनी प्राइवेट Google Drive फाइल को उस Service Account email के साथ **Editor/Viewer** के रूप में शेयर करें।
4. अब **04. Products** में किसी भी प्रोडक्ट के `Google Drive File ID` में फाइल ID डालें। पेमेंट वेरिफाई होते ही ग्राहक के ईमेल को रीडर एक्सेस मिल जाएगा!
