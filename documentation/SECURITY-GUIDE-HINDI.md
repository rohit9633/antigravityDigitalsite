# Security Guide (हिंदी में)

Framekit में सुरक्षा को सबसे ऊपर रखा गया है:

1. **No Hardcoded Admin Password:** `rohtjan4@gmail.com` के लिए कोई डिफ़ॉल्ट पासवर्ड कोड में नहीं है। पहली बार `/admin/login` खोलकर खुद नया पासवर्ड बनाना होता है।
2. **Encrypted API Keys Vault:** Razorpay/Cashfree Secret Keys और Webhook Secrets सर्वर पर **AES-256-GCM** से एन्क्रिप्ट होकर स्टोर होते हैं। ब्राउज़र को कभी असली Secret वापस नहीं भेजा जाता (सिर्फ masked ID जैसे `rzp_test••••1234` दिखती है)।
3. **Recent Auth Check:** पेमेंट API Keys बदलने या हटाने के लिए हाल का पासवर्ड वेरिफिकेशन ज़रूरी है।
4. **Two-Factor Authentication (2FA) & Session Revocation:** `Settings > Security` से 6-अंकों का TOTP 2FA चालू करें और ज़रूरत पड़ने पर **Logout All Devices** करें।
5. **Server-Side Payment Verification:** ग्राहक की ब्राउज़र कीमत पर कभी भरोसा नहीं किया जाता। ऑर्डर राशि हमेशा सर्वर डेटाबेस से ली जाती है और HMAC-SHA256 सिग्नेचर / Gateway API वेरिफिकेशन के बाद ही डिजिटल प्रोडक्ट अनलॉक होता है।
6. **Public vs Private Storage Separation:** पब्लिक इमेज `/media` में रहती हैं, जबकि पेड डिजिटल प्रोडक्ट `private-products` में सुरक्षित रहते हैं और सिर्फ वैध टोकन (`/api/public/download/:token`) + expiry + download limit चेक के बाद डाउनलोड होते हैं।
7. **ZIP Security Sanitizer:** Custom Theme ZIP अपलोड करने पर path-traversal, `.php`/`.exe` फाइलें ब्लॉक की जाती हैं और `<script>` टैग सुरक्षित रूप से हटाकर iframe sandbox में प्रीव्यू दिखाया जाता है।
8. **Safe Backups:** बैकअप फाइलों में पेमेंट के गुप्त Secrets शामिल नहीं किए जाते।
