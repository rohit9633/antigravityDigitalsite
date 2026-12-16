# Firebase Setup Guide (हिंदी में)

Framekit को production में **Firebase (Hosting + Cloud Functions + Firestore + Storage + Authentication)** पर चलाने के लिए नीचे दिए गए स्टेप्स एक बार फॉलो करें:

1. **Firebase Project बनाएं:**
   - [Firebase Console](https://console.firebase.google.com/) पर जाकर नया प्रोजेक्ट बनाएं।
   - **Authentication** ऑन करें और **Email/Password** provider चालू करें।
   - **Firestore Database** और **Firebase Storage** चालू करें।
2. **Firebase CLI लॉगिन करें:**
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add
   ```
3. **Security Rules Deploy करें:**
   इस प्रोजेक्ट में पहले से `firestore.rules`, `firestore.indexes.json`, और `storage.rules` तैयार हैं:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
   - `firestore.rules` सुनिश्चित करता है कि केवल authorized owner (`role == 'owner'`) ही settings/payments बदल सके और `paymentSecrets` कभी browser को न दिखे।
   - `storage.rules` आपके **public-media** और **private-products** को अलग रखता है।
4. **Cloud Functions & Hosting Deploy करें:**
   ```bash
   npm run build
   firebase deploy
   ```
5. **Local Development (बिना Firebase के भी तुरंत चलाएं):**
   लोकल टेस्टिंग के लिए किसी बाहरी Firebase अकाउंट की ज़रूरत नहीं है — `npm run dev` चलाने पर बिल्ट-इन Node + SQLite + AES-256 Encrypted Vault अपने आप चलता है।
