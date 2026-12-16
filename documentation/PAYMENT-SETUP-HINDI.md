# Payment Gateway Setup Guide (हिंदी में)

**Admin Panel > 06. Payments** में जाकर आप दोनों मोड आसानी से चला सकते हैं:

## तरीका A — Div 02: Buy Now Redirect Mode (बिना API Keys के सबसे आसान)
1. **02 — Buy Now Redirect** कार्ड में **Redirect Mode** रेडियो बटन चुनें।
2. **Destination Type** चुनें:
   - Razorpay Payment Page / Link (जैसे `https://rzp.io/rzp/oXtrwnC`)
   - Cashfree Payment Form / Link
   - SuperProfile Hosted Checkout
   - Google Form (केवल ग्राहक जानकारी/एनक्वायरी लेने के लिए)
   - Custom URL
3. **REDIRECT URL** में अपना लिंक पेस्ट करें (Paste बटन से भी पेस्ट कर सकते हैं)।
4. **Apply to all buy buttons** ऑन रखें और **SAVE & APPLY URL** दबाएं।
5. तुरंत सभी Buy Now बटन नए लिंक पर काम करने लगेंगे।

> **ध्यान दें:** Google Form केवल जानकारी इकट्ठा करने के लिए है। इससे ऑटोमैटिक पेमेंट वेरिफिकेशन या पेड फाइल अनलॉक नहीं होती।

## तरीका B — Div 01: API Keys (.env) Mode (Automatic Verification + Instant Delivery)
1. **01 — API Keys (.env)** कार्ड में **Razorpay** या **Cashfree** टैब चुनें।
2. टेस्टिंग के लिए **Test Mode** चुनें (असली पैसे कटने से बचाने के लिए)। लाइव सेल के लिए **Live Mode** चुनें।
3. अपने Razorpay/Cashfree डैशबोर्ड से **Key ID (App ID)**, **Key Secret**, और **Webhook Secret** कॉपी करके यहाँ पेस्ट करें।
4. पहले **Verify Credentials** पर क्लिक करें — सर्वर असली गेटवे API से चाबियाँ जांचकर सही स्टेटस दिखाएगा।
5. वेरिफाई होने के बाद **Save & Activate** दबाएं। आपकी चाबियाँ सर्वर पर AES-256-GCM एन्क्रिप्शन से सुरक्षित हो जाएंगी।
6. **Webhook Setup:** कार्ड में दिख रहा **Webhook URL** कॉपी करके अपने Razorpay/Cashfree Dashboard > Webhooks में पेस्ट कर दें (`payment.captured` / `PAYMENT_SUCCESS_WEBHOOK`)।
7. **Mode Switching:** जब भी आप API Mode और Redirect Mode के बीच स्विच करते हैं, तो दोनों कार्ड की पुरानी सेटिंग्स सुरक्षित रहती हैं।
