# Framekit Admin Panel — सम्पूर्ण गाइड (सरल हिंदी / Hinglish में)

यह गाइड वेबसाइट मालिक (Owner) के लिए बनाई गई है ताकि आप **बिना किसी कोड एडिटर (VS Code आदि) को खोले** अपनी पूरी वेबसाइट, प्रोडक्ट्स, थीम्स और पेमेंट्स मैनेज कर सकें।

---

## 1. Local कंप्यूटर पर प्रोजेक्ट कैसे चलाएं?
1. टर्मिनल (PowerShell / CMD) में `framekit` फोल्डर के अंदर जाएं।
2. कमांड चलाएं: `npm run dev`
3. ब्राउज़र में खोलें:
   - **Customer Website:** `http://localhost:5173/`
   - **Admin Panel:** `http://localhost:5173/admin/login`

## 2. Admin Login और पहला पासवर्ड सेट करना
- पहली बार `/admin/login` खोलने पर **Initial Owner Setup** स्क्रीन दिखेगी।
- यहाँ आपका ईमेल (`rohtjan4@gmail.com`) पहले से लिखा होगा। अपना नया मजबूत पासवर्ड (कम से कम 8 अक्षर) सेट करें और सबमिट करें।
- **Password बदलने के लिए:** `Settings > Security, 2FA & Staff` टैब में जाएं और **Change Admin Password** से नया पासवर्ड सेव करें। यहाँ से आप **2FA (Authenticator App)** भी चालू कर सकते हैं।

## 3. Products जोड़ना और Price बदलना
1. बाएँ साइडबार में **04. Products** पर क्लिक करें।
2. नया प्रोडक्ट जोड़ने के लिए **+ Add Product** दबाएं, या पुराने प्रोडक्ट पर **Edit** क्लिक करें।
3. यहाँ से **Product Name**, **Selling Price (जैसे ₹99)**, **Original Price**, **Thumbnail Image URL**, **Demo Video URL**, और **Delivery File / Google Drive File ID** बदलकर **Save Product** दबाएं।

## 4. Images और Videos अपलोड करना
1. **14. Media Library** में जाएं।
2. ऊपर चुनें कि फाइल **Public Website Assets** (वेबसाइट पर दिखने वाली फोटो/वीडियो) के लिए है या **Private Paid Products** (सिर्फ पैसे देने वाले ग्राहकों को डाउनलोड होने वाली PDF/ZIP फाइल) के लिए।
3. **Upload Files** पर क्लिक करके फाइल चुनें।

## 5. Landing Pages बनाना और Website Customize करना
1. **02. Website Builder** में जाएं।
2. **बायाँ कॉलम (Page Sections):** किसी भी सेक्शन को ऊपर-नीचे drag करें, **Add Section** से नया सेक्शन जोड़ें, या आँख वाले आइकन से Hide/Show करें।
3. **बीच वाला कॉलम (Live Preview):** सीधे हेडिंग या पैराग्राफ पर क्लिक करके टेक्स्ट बदलें, या Desktop/Tablet/Mobile व्यू टेस्ट करें।
4. **दायाँ कॉलम (Element Settings):** `Content`, `Style` (रंग, बटन कलर, पैडिंग), और `Advanced` (Animation, Custom CSS) बदलें।
5. ऊपर **Save Draft** से प्राइवेट ड्राफ्ट सेव होता है, और **Publish** दबाते ही पूरी दुनिया के ग्राहकों को नई वेबसाइट दिखने लगती है!

## 6. Themes बदलना और Custom Theme ZIP अपलोड करना
1. **03. Themes** में जाएं।
2. `Framekit Academy`, `ShopKart`, `DigiStore`, `SellPro`, `GamingX`, या `Elite Academy` में से किसी भी थीम पर **Activate** दबाएं (इससे आपके प्रोडक्ट्स, ऑर्डर और पेमेंट सेटिंग्स सुरक्षित रहती हैं)।
3. अपनी खुद की HTML/CSS थीम डालने के लिए **Upload Custom ZIP** दबाएं और 10-step wizard फॉलो करें। टेस्ट के लिए **Download Sample Theme ZIP** डाउनलोड कर सकते हैं।

## 7. Buy Now बटन का नाम और Payment URL एक साथ बदलना
- **तरीका 1 (सबसे तेज़):** **01. Dashboard** के दाईं तरफ **Edit Buy Now button** पैनल में Button text (जैसे `Buy Now – ₹99`) और Redirect URL (जैसे `https://rzp.io/rzp/oXtrwnC`) डालें, **Apply to all buttons** ऑन करें, और **Save changes** दबाएं।
- **तरीका 2:** **05. Button Manager** में जाकर हर बटन को अलग-अलग या सबको एक साथ एडिट करें।

## 8. Payment Gateway Setup (Razorpay / Cashfree / SuperProfile / Google Form)
1. **06. Payments** में जाएं — यहाँ ठीक **2 कार्ड** दिखेंगे:
   - **Card 01 — API Keys (.env):** Razorpay या Cashfree चुनें, Test/Live चुनें, Key ID और Secret Key पेस्ट करें → पहले **Verify Credentials** दबाएं → सफल होने पर **Save & Activate** दबाएं।
   - **Card 02 — Buy Now Redirect:** यहाँ से Razorpay Payment Link, Cashfree Form, SuperProfile Checkout, Google Form या Custom URL चुनकर पेस्ट करें और **SAVE & APPLY URL** दबाएं।

## 9. Automatic Delivery, Thank You Page, Coupons, Reviews & Popups
- **07. Delivery:** किस ग्राहक ने कितनी बार डाउनलोड किया, लिंक revoke करना, या ईमेल दोबारा भेजना यहाँ से होता है।
- **16. Settings > Thank You Page Builder:** पेमेंट के बाद दिखने वाला बधाई संदेश, डाउनलोड बटन टेक्स्ट और WhatsApp/Telegram ग्रुप लिंक यहाँ से बदलें।
- **12. Offers:** `SAVE20` जैसे कूपन कोड, एक्सपायरी डेट और लाइव काउंटडाउन टाइमर बनाएं।
- **10. Reviews & 11. Sales Popups:** असली ग्राहक रिव्यू Approve/Hide करें, और टेस्टिंग के लिए अलग **Demo Review Mode** / **Demo Preview** चलाएं।
- **13. Marketing:** Meta Pixel ID, Google Analytics (GA4), और Google Tag Manager (GTM) जोड़ें।

## 10. Backup और Restore
- **16. Settings > Backup, Restore & System** में जाकर **Create Backup Now** से अपनी पूरी साइट का बैकअप डाउनलोड करें। किसी भी गलती पर 1 क्लिक में **Restore** करें। (सुरक्षा के लिए पेमेंट के प्राइवेट Secret Keys डाउनलोड होने वाले बैकअप में नहीं डाले जाते।)

---

### क्या One-Time Infrastructure Setup है vs क्या Admin Panel से होता है?
- **One-Time Setup (सिर्फ एक बार):** सर्वर/Firebase Hosting पर कोड deploy करना, Domain जोड़ना, और `.env` में मास्टर एन्क्रिप्शन की या SMTP ईमेल सर्वर डालना।
- **Admin Panel से रोज़ाना काम (No-Code):** प्रोडक्ट्स, कीमतें, ऑफर्स, थीम्स, डिज़ाइन, लैंडिंग पेज, मीडिया, रिव्यू, ऑर्डर, कस्टमर, Razorpay/Cashfree API Keys बदलना, और Buy Now पेमेंट लिंक बदलना।
