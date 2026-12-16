# Custom Theme ZIP Upload Guide (हिंदी में)

आप अपनी खुद की HTML/CSS वेबसाइट थीम **03. Themes > Upload Custom ZIP** से अपलोड कर सकते हैं।

## सही ZIP Structure:
```text
my-theme.zip
 ├── theme.json      (Optional — नाम, वर्ज़न और editable selectors)
 ├── index.html      (ज़रूरी — मुख्य लैंडिंग पेज HTML)
 ├── style.css       (CSS डिज़ाइन)
 └── assets/         (Images, Fonts, Icons)
```

## 10-Step Import Process:
1. शुरुआत करने के लिए पहले **Download Sample Theme ZIP** बटन से उदाहरण ZIP डाउनलोड करके देखें।
2. **Upload Custom ZIP** क्लिक करके अपनी `.zip` फाइल चुनें।
3. Framekit अपने आप सुरक्षा जांच करता है (खतरनाक `.php`, `.exe`, या `<script>` टैग हटा दिए जाते हैं ताकि आपका Admin Panel सुरक्षित रहे)।
4. सिस्टम आपके HTML में से Headings, Descriptions, Prices और Buy Now बटन पहचान लेता है।
5. Step 6–8 में आप अपने टेक्स्ट और Buy Now बटन को मैप कर सकते हैं।
6. Step 9 में **Sandboxed Preview** देखें और Step 10 में **Activate & Publish Theme** दबाएं।
