import type {
  ButtonConfig,
  GatewayPublicConfig,
  OfferCoupon,
  PageSection,
  ProductItem,
  ReviewItem,
  SalesPopupConfig,
  ThemeDefinition
} from './types.js';

export const DEFAULT_OWNER_EMAIL = 'rohtjan4@gmail.com';
export const DEFAULT_REDIRECT_URL = 'https://rzp.io/rzp/oXtrwnC';

export const DEFAULT_THEMES: ThemeDefinition[] = [
  {
    id: 'creator-academy',
    name: 'Framekit Academy',
    tagline: 'Original Creator Academy Dark Theme',
    purpose: 'High-converting Hindi/Hinglish single-product & digital course landing page',
    active: true,
    isDefault: true,
    isCustom: false,
    version: '2.0.0',
    author: 'Framekit Studio',
    previewBadge: 'Active',
    palette: {
      bg: '#080B16',
      surface: '#111827',
      primary: '#7C3AED',
      accent: '#FACC15',
      text: '#FFFFFF',
      muted: '#CBD5E1'
    },
    fontHeading: 'Plus Jakarta Sans',
    fontBody: 'Plus Jakarta Sans'
  },
  {
    id: 'shopkart',
    name: 'ShopKart',
    tagline: 'White & Blue Multi-Product E-Commerce',
    purpose: 'General e-commerce store with search, categories, cart & guest checkout',
    active: false,
    isDefault: false,
    isCustom: false,
    version: '2.0.0',
    author: 'Framekit Themes',
    previewBadge: 'E-Commerce',
    palette: {
      bg: '#FFFFFF',
      surface: '#F1F5F9',
      primary: '#2563EB',
      accent: '#0EA5E9',
      text: '#0F172A',
      muted: '#64748B'
    },
    fontHeading: 'Poppins',
    fontBody: 'Poppins'
  },
  {
    id: 'digistore',
    name: 'DigiStore',
    tagline: 'Purple & White Digital Marketplace',
    purpose: 'E-books, Notion/Canva templates, AI prompts & digital bundles',
    active: false,
    isDefault: false,
    isCustom: false,
    version: '2.0.0',
    author: 'Framekit Themes',
    previewBadge: 'Digital',
    palette: {
      bg: '#FEFEFE',
      surface: '#F5F3FF',
      primary: '#7C3AED',
      accent: '#22C55E',
      text: '#0F1028',
      muted: '#64748B'
    },
    fontHeading: 'Inter',
    fontBody: 'Inter'
  },
  {
    id: 'sellpro',
    name: 'SellPro',
    tagline: 'Orange & Cream Sales Funnel',
    purpose: 'Single-product high-conversion funnel with countdown, bonuses & sticky bar',
    active: false,
    isDefault: false,
    isCustom: false,
    version: '2.0.0',
    author: 'Framekit Themes',
    previewBadge: 'Funnel',
    palette: {
      bg: '#FFFBF5',
      surface: '#FFF3E0',
      primary: '#EA580C',
      accent: '#16A34A',
      text: '#1C1917',
      muted: '#78716C'
    },
    fontHeading: 'Montserrat',
    fontBody: 'Montserrat'
  },
  {
    id: 'gamingx',
    name: 'GamingX',
    tagline: 'Black & Neon Green Tech Store',
    purpose: 'Gaming products, digital electronics, accessories & spec sheets',
    active: false,
    isDefault: false,
    isCustom: false,
    version: '2.0.0',
    author: 'Framekit Themes',
    previewBadge: 'Gaming',
    palette: {
      bg: '#050807',
      surface: '#0F1613',
      primary: '#22C55E',
      accent: '#39FF14',
      text: '#F8FAFC',
      muted: '#94A3B8'
    },
    fontHeading: 'Orbitron',
    fontBody: 'Inter'
  },
  {
    id: 'elite-academy',
    name: 'Elite Academy',
    tagline: 'Navy Blue & Gold Coaching Hub',
    purpose: 'Online courses, coaching cohorts, curriculum & premium e-books',
    active: false,
    isDefault: false,
    isCustom: false,
    version: '2.0.0',
    author: 'Framekit Themes',
    previewBadge: 'Academy',
    palette: {
      bg: '#0A1628',
      surface: '#13223B',
      primary: '#D4AF37',
      accent: '#F59E0B',
      text: '#F8FAFC',
      muted: '#CBD5E1'
    },
    fontHeading: 'Playfair Display',
    fontBody: 'Inter'
  }
];

export const DEFAULT_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-youtube-mastery',
    name: 'YouTube Creator Mastery Course',
    slug: 'youtube-creator-mastery',
    sku: 'FK-YT-099',
    category: 'Online Courses',
    subcategory: 'Content Creation',
    type: 'video_course',
    shortDescription:
      '0 से 100K Subscribers और YouTube Monetization तक की पूरी step-by-step Hindi + Hinglish ट्रेनिंग।',
    fullDescription:
      'YouTube Creator Mastery Course आपको सिखाता है Viral Niche Selection, High-CTR Thumbnail Psychology, Script Writing, Algorithm Mastery, Editing Workflow, और Brand Sponsorships से कमाई करने के प्रैक्टिकल तरीके। साथ में 5 बोनस Digital Toolkits बिल्कुल मुफ्त।',
    thumbnailUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=900&q=80'
    ],
    demoVideoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    originalPrice: 1999,
    sellingPrice: 99,
    currency: 'INR',
    status: 'published',
    featured: true,
    themeId: 'creator-academy',
    landingPageSlug: 'home',
    paymentModeOverride: 'inherit',
    paymentUrl: DEFAULT_REDIRECT_URL,
    deliveryMethod: 'protected_file',
    deliveryFileName: 'YouTube-Creator-Mastery-Bundle.pdf',
    googleDriveFileId: '',
    downloadLimit: 5,
    downloadExpiryHours: 168,
    bonuses: [
      '50+ Viral Thumbnail Canva Templates',
      'YouTube Script & Hook Prompt Pack',
      'Sponsorship Email Pitch Templates'
    ],
    relatedProductIds: ['prod-digital-playbook', 'prod-ai-prompts'],
    seoTitle: 'YouTube Creator Mastery Course — सिर्फ ₹99 में | Creator Academy',
    metaDescription:
      'Hindi और Hinglish में YouTube ग्रोथ, मोनेटाइजेशन और वायरल थंबनेल मास्टर करें। तुरंत डिजिटल एक्सेस।',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'prod-digital-playbook',
    name: 'The Digital Product Playbook (E-Book)',
    slug: 'digital-product-playbook',
    sku: 'FK-EB-199',
    category: 'E-Books',
    subcategory: 'Digital Business',
    type: 'ebook',
    shortDescription: 'अपना पहला Digital Product लॉन्च करके ₹1 Lakh/Month सिस्टम बनाने की प्रैक्टिकल गाइड।',
    fullDescription:
      '120+ पेजों की action-oriented e-book जिसमें product ideation, pricing psychology, landing page copywriting और Razorpay/Cashfree automation शामिल है।',
    thumbnailUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'
    ],
    demoVideoUrl: '',
    originalPrice: 999,
    sellingPrice: 199,
    currency: 'INR',
    status: 'published',
    featured: true,
    themeId: 'digistore',
    landingPageSlug: 'home',
    paymentModeOverride: 'inherit',
    paymentUrl: DEFAULT_REDIRECT_URL,
    deliveryMethod: 'protected_file',
    deliveryFileName: 'Digital-Product-Playbook.pdf',
    downloadLimit: 5,
    downloadExpiryHours: 168,
    bonuses: ['Launch Checklist PDF', 'Pricing Calculator Sheet'],
    relatedProductIds: ['prod-youtube-mastery'],
    seoTitle: 'The Digital Product Playbook — Creator Academy',
    metaDescription: 'डिजिटल प्रोडक्ट लॉन्च और ऑटोमेटेड सेल्स सिस्टम सीखें।',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'prod-ai-prompts',
    name: '500+ Creator AI Prompts & Canva Kit',
    slug: 'creator-ai-prompts-kit',
    sku: 'FK-AI-149',
    category: 'Templates & Prompts',
    subcategory: 'AI Tools',
    type: 'template',
    shortDescription: 'Reels, Shorts, Ads और Thumbnails के लिए 500+ रेडी-टू-यूज़ AI Prompts और Canva Templates.',
    fullDescription:
      'रोज़ाना कंटेंट बनाने में लगने वाला समय 80% कम करें। 500+ tested ChatGPT/Gemini prompts और 100 editable Canva templates के साथ।',
    thumbnailUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80'
    ],
    demoVideoUrl: '',
    originalPrice: 799,
    sellingPrice: 149,
    currency: 'INR',
    status: 'published',
    featured: false,
    themeId: 'digistore',
    landingPageSlug: 'home',
    paymentModeOverride: 'inherit',
    paymentUrl: DEFAULT_REDIRECT_URL,
    deliveryMethod: 'protected_file',
    deliveryFileName: 'Creator-AI-Prompts-Kit.zip',
    downloadLimit: 5,
    downloadExpiryHours: 168,
    bonuses: ['Reels Hook Vault'],
    relatedProductIds: ['prod-youtube-mastery'],
    seoTitle: '500+ Creator AI Prompts & Canva Kit',
    metaDescription: 'कंटेंट क्रिएटर्स के लिए AI प्रॉम्प्ट्स और Canva किट।',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'prod-gaming-pro-pack',
    name: 'Pro Streamer OBS Overlay & SFX Pack',
    slug: 'pro-streamer-obs-pack',
    sku: 'FK-GM-299',
    category: 'Gaming Products',
    subcategory: 'Streaming Assets',
    type: 'gaming',
    shortDescription: 'Animated 4K OBS Overlays, Alerts, Transitions और 200+ Gaming Sound Effects.',
    fullDescription:
      'अपनी YouTube/Twitch स्ट्रीम को प्रो-लेवल लुक दें। वन-क्लिक OBS Scene Collection और copyright-free gaming SFX शामिल।',
    thumbnailUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80'
    ],
    demoVideoUrl: '',
    originalPrice: 1499,
    sellingPrice: 299,
    currency: 'INR',
    status: 'published',
    featured: true,
    themeId: 'gamingx',
    landingPageSlug: 'home',
    paymentModeOverride: 'inherit',
    paymentUrl: DEFAULT_REDIRECT_URL,
    deliveryMethod: 'protected_file',
    deliveryFileName: 'Pro-Streamer-OBS-Pack.zip',
    downloadLimit: 5,
    downloadExpiryHours: 168,
    bonuses: ['Stream Setup Guide PDF'],
    relatedProductIds: ['prod-youtube-mastery'],
    seoTitle: 'Pro Streamer OBS Overlay & SFX Pack',
    metaDescription: 'गेमिंग क्रिएटर्स के लिए एनिमेटेड OBS ओवरले और साउंड पैक।',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  }
];

export const DEFAULT_SECTIONS: PageSection[] = [
  {
    id: 'sec-announcement',
    type: 'announcement',
    label: 'Announcement Bar',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      badge: 'LIMITED OFFER',
      heading: 'आज का स्पेशल ऑफर: YouTube Creator Mastery Course सिर्फ ₹99 में (95% OFF) — तुरंत एक्सेस!',
      buttonText: 'Get Now',
      buttonAction: 'checkout'
    },
    style: { backgroundColor: '#7C3AED', textColor: '#FFFFFF', padding: '10px 16px' },
    advanced: { animation: 'fade', sticky: false }
  },
  {
    id: 'sec-header',
    type: 'header',
    label: 'Header',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'Creator Academy',
      buttonText: 'Buy Now – ₹99',
      buttonAction: 'checkout',
      items: [
        { title: 'Curriculum', description: '#curriculum' },
        { title: 'Bonuses', description: '#bonuses' },
        { title: 'Reviews', description: '#reviews' },
        { title: 'FAQ', description: '#faq' }
      ]
    },
    style: { backgroundColor: '#080B16', textColor: '#FFFFFF' },
    advanced: { sticky: true }
  },
  {
    id: 'sec-hero',
    type: 'hero',
    label: 'Hero Section',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      badge: '12,500+ Indian Creators Trusted Course',
      heading: '0 से 100K Subscribers और ₹50,000+/Month YouTube Mastery — सिर्फ ₹99 में',
      subheading: 'Hindi + Hinglish में Step-by-Step Practical Blueprint',
      description:
        'बिना महंगे कैमरे या लाखों के एड्स के अपना YouTube चैनल ग्रो करें। Viral Hooks, CTR Thumbnails, Editing, और Monetization का पूरा सिस्टम एक ही जगह।',
      buttonText: 'Buy Now – ₹99',
      buttonAction: 'checkout',
      productId: 'prod-youtube-mastery',
      imageUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=900&q=80',
      alignment: 'left'
    },
    style: {
      backgroundColor: '#080B16',
      textColor: '#FFFFFF',
      buttonBg: '#22C55E',
      buttonTextColor: '#FFFFFF',
      borderRadius: '16px'
    },
    advanced: { animation: 'slide-up' }
  },
  {
    id: 'sec-highlights',
    type: 'highlights',
    label: 'Product Highlights',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'इस कोर्स में आपको क्या मिलेगा?',
      items: [
        { title: '25+ HD Video Modules', description: 'आसान Hindi और Hinglish भाषा में', icon: 'Video' },
        { title: 'Instant Digital Access', description: 'पेमेंट के तुरंत बाद डाउनलोड और एक्सेस', icon: 'Zap' },
        { title: '5 Free Bonus Kits', description: 'Canva Thumbnails + AI Prompts + Pitch Scripts', icon: 'Gift' },
        { title: 'Lifetime Updates', description: 'नए YouTube Algorithm बदलाव मुफ्त जुड़ते हैं', icon: 'ShieldCheck' }
      ]
    },
    style: { backgroundColor: '#111827', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-problem-solution',
    type: 'problem-solution',
    label: 'Problem & Solution',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'ज़्यादातर नए YouTubers क्यों फेल होते हैं — और यह सिस्टम इसे कैसे बदलता है',
      items: [
        { title: 'बिना स्ट्रेटेजी के वीडियो डालना', description: 'हम आपको 30-दिन का Data-Backed Content Calendar देते हैं।' },
        { title: 'कम CTR और 100 Views की समस्या', description: 'Proven Thumbnail Psychology और 3-Second Hook फॉर्मूला सीखें।' },
        { title: 'सिर्फ AdSense पर निर्भर रहना', description: 'Affiliate, Digital Products और Sponsorship से 5x कमाई शुरू करें।' }
      ]
    },
    style: { backgroundColor: '#080B16', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-benefits',
    type: 'benefits',
    label: 'Product Benefits',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'Creator Academy क्यों चुनें?',
      items: [
        { title: 'Mobile से भी शुरू करें', description: 'शुरुआत के लिए सिर्फ आपका स्मार्टफोन काफी है।' },
        { title: 'No Fluff, Pure Action', description: 'हर लेसन के साथ Ready-to-Use Checklist और Templates.' },
        { title: 'One-Time ₹99 Investment', description: 'कोई मासिक सब्सक्रिप्शन या छुपा चार्ज नहीं।' }
      ]
    },
    style: { backgroundColor: '#111827', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-curriculum',
    type: 'curriculum',
    label: 'Course Curriculum',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'Complete Course Curriculum',
      description: '6 प्रैक्टिकल मॉड्यूल जो आपको बिल्कुल बेसिक से प्रो लेवल तक ले जाते हैं',
      items: [
        { title: 'Module 01: High-RPM Niche & Channel Foundation', duration: '45 mins', description: 'सही नीश चुनना और चैनल की प्रोफेशनल सेटिंग्स।' },
        { title: 'Module 02: Viral Topic Research & Hook Writing', duration: '60 mins', description: 'पहले 15 सेकंड में दर्शकों को रोकने की तकनीक।' },
        { title: 'Module 03: High-CTR Thumbnail Design Psychology', duration: '55 mins', description: 'Canva और मोबाइल से क्लिक-योग्य थंबनेल बनाना।' },
        { title: 'Module 04: Retention Editing & Audio Clarity', duration: '70 mins', description: 'Free ऐप्स से तेज़ और आकर्षक एडिटिंग।' },
        { title: 'Module 05: YouTube Shorts + Long Form Funnel', duration: '50 mins', description: 'Shorts से तेज़ी से Subscribers और Watch Time बढ़ाना।' },
        { title: 'Module 06: Monetization, Sponsorship & Digital Products', duration: '65 mins', description: 'सिर्फ AdSense से आगे बढ़कर असली कमाई का ढांचा।' }
      ]
    },
    style: { backgroundColor: '#080B16', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-gallery',
    type: 'gallery',
    label: 'Product Gallery',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'Inside the Course & Templates',
      items: [
        {
          title: '50+ Canva Thumbnail Kit',
          imageUrl: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=700&q=80'
        },
        {
          title: 'Script & Analytics Notion Tracker',
          imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=700&q=80'
        },
        {
          title: 'Mobile Editing Presets',
          imageUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=700&q=80'
        }
      ]
    },
    style: { backgroundColor: '#111827', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-video',
    type: 'video-preview',
    label: 'Video Preview',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'कोर्स का फ्री प्रीव्यू देखें',
      description: 'जानिए कैसे 1,000 से ज़्यादा क्रिएटर्स ने इस फ्रेमवर्क का उपयोग करके अपना चैनल ग्रो किया।',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
    },
    style: { backgroundColor: '#080B16', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-bonuses',
    type: 'bonuses',
    label: 'Bonus Products',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'आज एनरोल करने पर ₹3,500 के बोनस बिल्कुल FREE',
      items: [
        { title: 'Bonus 1: 50+ Viral Thumbnail Canva Templates', price: '₹1,499 Value — FREE' },
        { title: 'Bonus 2: 200+ ChatGPT/Gemini Script Prompts', price: '₹999 Value — FREE' },
        { title: 'Bonus 3: Brand Sponsorship Pitch Email Kit', price: '₹999 Value — FREE' }
      ]
    },
    style: { backgroundColor: '#111827', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-pricing',
    type: 'pricing',
    label: 'Pricing Section',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      badge: 'LIMITED TIME LAUNCH PRICE',
      heading: 'सिर्फ ₹99 में पूरा Creator Mastery Bundle पाएं',
      description: 'Original Price ₹1,999 — आज 95% डिस्काउंट पर इंस्टेंट डाउनलोड और लाइफटाइम एक्सेस।',
      buttonText: 'Buy Now – ₹99',
      buttonAction: 'checkout',
      productId: 'prod-youtube-mastery'
    },
    style: { backgroundColor: '#080B16', textColor: '#FFFFFF', buttonBg: '#22C55E', buttonTextColor: '#FFFFFF' },
    advanced: { animation: 'zoom' }
  },
  {
    id: 'sec-reviews',
    type: 'reviews',
    label: 'Customer Reviews',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'हज़ारों संतुष्ट क्रिएटर्स की राय',
      description: 'असली छात्रों के अनुभव और रेटिंग्स'
    },
    style: { backgroundColor: '#111827', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-how-to',
    type: 'how-to-purchase',
    label: 'How to Purchase',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'सिर्फ 3 आसान स्टेप्स में कोर्स पाएं',
      items: [
        { title: '1. Buy Now पर क्लिक करें', description: 'बिना किसी अकाउंट या OTP के सीधे चेकआउट पर जाएं।' },
        { title: '2. UPI / Card से ₹99 पेमेंट करें', description: '100% सुरक्षित Razorpay / Cashfree पेमेंट।' },
        { title: '3. तुरंत डाउनलोड और ईमेल एक्सेस पाएं', description: 'Thank You पेज और आपके ईमेल पर तुरंत लिंक मिल जाएगा।' }
      ]
    },
    style: { backgroundColor: '#080B16', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-faq',
    type: 'faq',
    label: 'FAQ',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'अक्सर पूछे जाने वाले सवाल (FAQ)',
      items: [
        { title: 'क्या पेमेंट के बाद कोर्स तुरंत मिलेगा?', description: 'जी हाँ! वेरिफाइड पेमेंट के तुरंत बाद आपको Thank You पेज पर डाउनलोड बटन और ईमेल मिल जाता है।' },
        { title: 'यह कोर्स किस भाषा में है?', description: 'पूरी ट्रेनिंग सरल हिंदी और Hinglish में है ताकि हर कोई आसानी से समझ सके।' },
        { title: 'क्या मोबाइल से सब कुछ कर सकते हैं?', description: 'हाँ, सभी टूल्स और टेम्पलेट्स Android/iPhone और लैपटॉप दोनों पर काम करते हैं।' },
        { title: 'क्या कोई छुपा हुआ मंथली चार्ज है?', description: 'नहीं, ₹99 केवल एक बार का पेमेंट है।' }
      ]
    },
    style: { backgroundColor: '#111827', textColor: '#FFFFFF' },
    advanced: { animation: 'fade' }
  },
  {
    id: 'sec-final-cta',
    type: 'final-cta',
    label: 'Final CTA',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'अपनी Creator Journey आज ही शुरू करें!',
      description: 'ऑफर खत्म होने से पहले सिर्फ ₹99 में पूरा बंडल सुरक्षित करें।',
      buttonText: 'Buy Now – ₹99',
      buttonAction: 'checkout'
    },
    style: { backgroundColor: '#7C3AED', textColor: '#FFFFFF', buttonBg: '#22C55E', buttonTextColor: '#FFFFFF' },
    advanced: { animation: 'slide-up' }
  },
  {
    id: 'sec-footer',
    type: 'footer',
    label: 'Footer',
    visible: true,
    mobileVisible: true,
    desktopVisible: true,
    content: {
      heading: 'Creator Academy',
      description: '© 2026 Creator Academy • Powered by Framekit. All rights reserved.'
    },
    style: { backgroundColor: '#080B16', textColor: '#CBD5E1' },
    advanced: { animation: 'none' }
  }
];

export const DEFAULT_BUTTONS: ButtonConfig[] = [
  {
    id: 'btn-header-buy',
    name: 'Header Buy Now',
    role: 'purchase_cta',
    text: 'Buy Now – ₹99',
    productId: 'prod-youtube-mastery',
    pageSlug: 'home',
    action: 'checkout',
    redirectUrl: DEFAULT_REDIRECT_URL,
    displayedPrice: '₹99',
    backgroundColor: '#22C55E',
    textColor: '#FFFFFF',
    fontFamily: 'Inter',
    fontSize: '14px',
    fontWeight: '600',
    borderRadius: '10px',
    icon: 'ShoppingBag',
    animation: 'lift',
    position: 'header',
    sticky: false,
    mobileVisible: true,
    desktopVisible: true,
    openInNewTab: true,
    enabled: true,
    overrideGlobal: false,
    clicks: 412
  },
  {
    id: 'btn-hero-buy',
    name: 'Hero Buy Now',
    role: 'purchase_cta',
    text: 'Buy Now – ₹99',
    productId: 'prod-youtube-mastery',
    pageSlug: 'home',
    action: 'checkout',
    redirectUrl: DEFAULT_REDIRECT_URL,
    displayedPrice: '₹99',
    backgroundColor: '#22C55E',
    textColor: '#FFFFFF',
    fontFamily: 'Inter',
    fontSize: '16px',
    fontWeight: '700',
    borderRadius: '12px',
    icon: 'ShoppingBag',
    animation: 'shine',
    position: 'hero',
    sticky: false,
    mobileVisible: true,
    desktopVisible: true,
    openInNewTab: true,
    enabled: true,
    overrideGlobal: false,
    clicks: 1280
  },
  {
    id: 'btn-pricing-buy',
    name: 'Pricing Section Buy Now',
    role: 'purchase_cta',
    text: 'Buy Now – ₹99',
    productId: 'prod-youtube-mastery',
    pageSlug: 'home',
    action: 'checkout',
    redirectUrl: DEFAULT_REDIRECT_URL,
    displayedPrice: '₹99',
    backgroundColor: '#22C55E',
    textColor: '#FFFFFF',
    fontFamily: 'Inter',
    fontSize: '16px',
    fontWeight: '700',
    borderRadius: '12px',
    icon: 'ShoppingBag',
    animation: 'shine',
    position: 'pricing',
    sticky: false,
    mobileVisible: true,
    desktopVisible: true,
    openInNewTab: true,
    enabled: true,
    overrideGlobal: false,
    clicks: 690
  },
  {
    id: 'btn-final-buy',
    name: 'Final CTA Enroll Now',
    role: 'purchase_cta',
    text: 'Get Now – ₹99',
    productId: 'prod-youtube-mastery',
    pageSlug: 'home',
    action: 'checkout',
    redirectUrl: DEFAULT_REDIRECT_URL,
    displayedPrice: '₹99',
    backgroundColor: '#22C55E',
    textColor: '#FFFFFF',
    fontFamily: 'Inter',
    fontSize: '16px',
    fontWeight: '700',
    borderRadius: '12px',
    icon: 'Zap',
    animation: 'lift',
    position: 'final-cta',
    sticky: false,
    mobileVisible: true,
    desktopVisible: true,
    openInNewTab: true,
    enabled: true,
    overrideGlobal: false,
    clicks: 318
  },
  {
    id: 'btn-sticky-mobile-buy',
    name: 'Sticky Mobile Buy Now',
    role: 'purchase_cta',
    text: 'Buy Now – ₹99',
    productId: 'prod-youtube-mastery',
    pageSlug: 'home',
    action: 'checkout',
    redirectUrl: DEFAULT_REDIRECT_URL,
    displayedPrice: '₹99',
    backgroundColor: '#22C55E',
    textColor: '#FFFFFF',
    fontFamily: 'Inter',
    fontSize: '15px',
    fontWeight: '700',
    borderRadius: '10px',
    icon: 'ShoppingBag',
    animation: 'none',
    position: 'sticky-mobile',
    sticky: true,
    mobileVisible: true,
    desktopVisible: false,
    openInNewTab: true,
    enabled: true,
    overrideGlobal: false,
    clicks: 540
  }
];

export const DEFAULT_GATEWAY_CONFIG: GatewayPublicConfig = {
  activeMode: 'redirect',
  allowMethodChooserModal: false,
  apiGateway: {
    activeProvider: 'razorpay',
    razorpay: {
      enabled: false,
      environment: 'test',
      keyIdMasked: '',
      hasKeySecret: false,
      hasWebhookSecret: false,
      status: 'Not Configured',
      lastVerifiedAt: null,
      lastError: null
    },
    cashfree: {
      enabled: false,
      environment: 'test',
      appIdMasked: '',
      hasSecretKey: false,
      hasWebhookSecret: false,
      status: 'Not Configured',
      lastVerifiedAt: null,
      lastError: null
    }
  },
  redirectGateway: {
    active: true,
    destinationType: 'razorpay_link',
    buttonText: 'Buy Now – ₹99',
    redirectUrl: DEFAULT_REDIRECT_URL,
    applyToAllBuyButtons: true,
    openInNewTab: true,
    embedGoogleForm: false,
    googleFormPaymentNote: 'फॉर्म सबमिट करने के बाद पेमेंट लिंक पर जाकर ₹99 पेमेंट पूरा करें।',
    lastUpdatedAt: '2026-01-01T00:00:00.000Z'
  }
};

export const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    productId: 'prod-youtube-mastery',
    customerName: 'Priya Sharma',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    location: 'Delhi, India',
    rating: 5,
    comment: 'Excellent product! Great quality and fast delivery.',
    date: '2026-01-14',
    status: 'published',
    isDemo: false,
    verifiedPurchase: true,
    featured: true
  },
  {
    id: 'rev-2',
    productId: 'prod-youtube-mastery',
    customerName: 'Aarav Mehta',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    location: 'Mumbai, India',
    rating: 4,
    comment: 'Good value for money. Practical tips in Hindi helped my channel.',
    date: '2026-01-18',
    status: 'pending',
    isDemo: false,
    verifiedPurchase: true,
    featured: false
  },
  {
    id: 'rev-3',
    productId: 'prod-youtube-mastery',
    customerName: 'Neha Verma',
    avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80',
    location: 'Jaipur, India',
    rating: 5,
    comment: 'Thumbnail templates और hook scripts से मेरा CTR 4% से 11% पहुँच गया!',
    date: '2026-01-20',
    status: 'published',
    isDemo: true,
    verifiedPurchase: false,
    featured: true
  }
];

export const DEFAULT_POPUPS: SalesPopupConfig[] = [
  {
    id: 'popup-verified-orders',
    name: 'Verified Orders Alert',
    mode: 'verified_orders',
    enabled: true,
    style: 'Modern',
    position: 'bottom-left',
    animation: 'slide',
    productId: 'prod-youtube-mastery',
    customMessage: 'just purchased',
    sampleCustomerName: 'Aarav Mehta',
    sampleLocation: 'Mumbai',
    sampleAmount: 99,
    backgroundColor: '#FFFFFF',
    textColor: '#0F1028',
    displayDurationSec: 5,
    intervalSec: 12,
    firstDelaySec: 4,
    maxPerSession: 4,
    mobileDisplay: true,
    desktopDisplay: true,
    showCloseButton: true
  },
  {
    id: 'popup-demo-preview',
    name: 'Demo Sales Showcase',
    mode: 'demo_labeled',
    enabled: false,
    style: 'Modern',
    position: 'bottom-right',
    animation: 'fade',
    productId: 'prod-youtube-mastery',
    customMessage: 'just placed an order',
    sampleCustomerName: 'Rohan Gupta',
    sampleLocation: 'Pune',
    sampleAmount: 1299,
    backgroundColor: '#FFFFFF',
    textColor: '#0F1028',
    displayDurationSec: 5,
    intervalSec: 15,
    firstDelaySec: 3,
    maxPerSession: 3,
    mobileDisplay: true,
    desktopDisplay: true,
    showCloseButton: true
  }
];

export const DEFAULT_OFFERS: OfferCoupon[] = [
  {
    id: 'offer-save20',
    code: 'SAVE20',
    discountType: 'percentage',
    discountValue: 20,
    minPurchaseAmount: 99,
    maxDiscountAmount: 500,
    expiresOn: '2027-01-31',
    usageLimit: 1000,
    perCustomerLimit: 2,
    usedCount: 42,
    productIds: [],
    active: true,
    bannerText: 'Use code SAVE20 for Flat 20% OFF!',
    countdownEnabled: true,
    countdownTitle: 'Launch Offer Ends In'
  }
];
