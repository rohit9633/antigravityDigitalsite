export type PaymentStatus =
  | 'Not Configured'
  | 'Credentials Entered'
  | 'Verifying'
  | 'Invalid Credentials'
  | 'Verification Successful'
  | 'Connected'
  | 'Webhook Pending'
  | 'Sandbox Active'
  | 'Live Active'
  | 'Merchant Approval Required'
  | 'Configuration Error'
  | 'Disabled';

export type CheckoutMode = 'api' | 'redirect';
export type ApiGatewayProvider = 'razorpay' | 'cashfree';
export type PaymentEnvironment = 'test' | 'live';
export type RedirectDestinationType =
  | 'razorpay_link'
  | 'cashfree_form'
  | 'superprofile'
  | 'google_form'
  | 'custom_url';

export type ThemeId =
  | 'creator-academy'
  | 'shopkart'
  | 'digistore'
  | 'sellpro'
  | 'gamingx'
  | 'elite-academy'
  | string;

export interface SectionContent {
  badge?: string;
  heading?: string;
  subheading?: string;
  description?: string;
  buttonText?: string;
  buttonAction?: 'checkout' | 'redirect' | 'scroll' | 'link';
  redirectUrl?: string;
  productId?: string;
  imageUrl?: string;
  videoUrl?: string;
  items?: Array<{
    title: string;
    description?: string;
    icon?: string;
    price?: string;
    badge?: string;
    imageUrl?: string;
    duration?: string;
  }>;
  alignment?: 'left' | 'center' | 'right';
}

export interface SectionStyle {
  textColor?: string;
  backgroundColor?: string;
  gradient?: string;
  backgroundImage?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  letterSpacing?: string;
  lineHeight?: string;
  width?: string;
  height?: string;
  padding?: string;
  margin?: string;
  gap?: string;
  border?: string;
  borderRadius?: string;
  shadow?: string;
  opacity?: string;
  hoverEffect?: string;
  buttonBg?: string;
  buttonTextColor?: string;
  buttonRadius?: string;
}

export interface SectionAdvanced {
  elementId?: string;
  cssClasses?: string;
  animation?: 'none' | 'fade' | 'slide-up' | 'zoom';
  animationDuration?: string;
  sticky?: boolean;
  hideOnMobile?: boolean;
  hideOnDesktop?: boolean;
  zIndex?: number;
  customCss?: string;
}

export type PageSectionType =
  | 'announcement'
  | 'header'
  | 'hero'
  | 'buy-now'
  | 'highlights'
  | 'problem-solution'
  | 'benefits'
  | 'curriculum'
  | 'gallery'
  | 'video-preview'
  | 'bonuses'
  | 'pricing'
  | 'reviews'
  | 'how-to-purchase'
  | 'faq'
  | 'final-cta'
  | 'social-sharing'
  | 'footer';

export interface PageSection {
  id: string;
  type: PageSectionType;
  label: string;
  visible: boolean;
  mobileVisible: boolean;
  desktopVisible: boolean;
  content: SectionContent;
  style: SectionStyle;
  advanced: SectionAdvanced;
}

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: string;
  subcategory: string;
  type:
    | 'video_course'
    | 'ebook'
    | 'pdf'
    | 'zip'
    | 'software'
    | 'template'
    | 'gaming'
    | 'electronics'
    | 'bundle'
    | 'physical';
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl: string;
  gallery: string[];
  demoVideoUrl: string;
  originalPrice: number;
  sellingPrice: number;
  currency: 'INR' | 'USD';
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  themeId: ThemeId;
  landingPageSlug: string;
  paymentModeOverride?: 'inherit' | 'api' | 'redirect';
  paymentUrl?: string;
  deliveryMethod: 'protected_file' | 'google_drive' | 'course_access' | 'email_only';
  deliveryFileId?: string;
  deliveryFileName?: string;
  googleDriveFileId?: string;
  downloadLimit: number;
  downloadExpiryHours: number;
  bonuses: string[];
  relatedProductIds: string[];
  variants?: Array<{ id: string; name: string; price: number; stock?: number }>;
  inventory?: number;
  seoTitle: string;
  metaDescription: string;
  createdAt: string;
  updatedAt: string;
}

export interface ButtonConfig {
  id: string;
  name: string;
  role: 'purchase_cta' | 'support' | 'navigation' | 'download';
  text: string;
  productId: string;
  pageSlug: string;
  action: 'checkout' | 'redirect' | 'google_form' | 'superprofile';
  redirectUrl: string;
  displayedPrice: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  borderRadius: string;
  icon: string;
  animation: 'none' | 'shine' | 'pulse' | 'lift';
  position: string;
  sticky: boolean;
  mobileVisible: boolean;
  desktopVisible: boolean;
  openInNewTab: boolean;
  enabled: boolean;
  overrideGlobal: boolean;
  clicks: number;
  scheduledAt?: string;
  expiresAt?: string;
  updatedAt?: string;
}

export interface GatewayPublicConfig {
  activeMode: CheckoutMode;
  allowMethodChooserModal: boolean;
  apiGateway: {
    activeProvider: ApiGatewayProvider;
    razorpay: {
      enabled: boolean;
      environment: PaymentEnvironment;
      keyIdMasked: string;
      hasKeySecret: boolean;
      hasWebhookSecret: boolean;
      status: PaymentStatus;
      lastVerifiedAt: string | null;
      lastError: string | null;
    };
    cashfree: {
      enabled: boolean;
      environment: PaymentEnvironment;
      appIdMasked: string;
      hasSecretKey: boolean;
      hasWebhookSecret: boolean;
      status: PaymentStatus;
      lastVerifiedAt: string | null;
      lastError: string | null;
    };
  };
  redirectGateway: {
    active: boolean;
    destinationType: RedirectDestinationType;
    buttonText: string;
    redirectUrl: string;
    applyToAllBuyButtons: boolean;
    openInNewTab: boolean;
    embedGoogleForm: boolean;
    googleFormPaymentNote: string;
    lastUpdatedAt: string | null;
  };
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  purpose: string;
  active: boolean;
  liveEnabled?: boolean;
  customSlug?: string;
  pinned?: boolean;
  isDefault: boolean;
  isCustom: boolean;
  version: string;
  author: string;
  previewBadge: string;
  palette: {
    bg: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
    muted: string;
  };
  fontHeading: string;
  fontBody: string;
  customZipFiles?: {
    htmlPath?: string;
    cssPath?: string;
    mappings?: Record<string, string>;
    compatibilityWarnings?: string[];
  };
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  productId: string;
  productName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  discountAmount: number;
  couponCode?: string;
  currency: 'INR' | 'USD';
  gateway: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  environment: PaymentEnvironment | 'hosted_redirect';
  status: 'paid' | 'pending' | 'failed' | 'cancelled' | 'refunded';
  deliveryStatus: 'delivered' | 'pending' | 'failed' | 'revoked';
  downloadToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewItem {
  id: string;
  productId: string;
  customerName: string;
  avatarUrl: string;
  location: string;
  state?: string;
  rating: number;
  comment: string;
  date: string;
  status: 'published' | 'pending' | 'hidden' | 'rejected';
  isDemo: boolean;
  verifiedPurchase: boolean;
  featured: boolean;
}

export interface SalesPopupConfig {
  id: string;
  name: string;
  mode: 'verified_orders' | 'demo_labeled' | 'announcement';
  enabled: boolean;
  style: 'Modern' | 'Minimal' | 'Dark Glass';
  position: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'bottom-center';
  animation: 'slide' | 'fade' | 'zoom' | 'bounce';
  productId: string;
  customProductName?: string;
  customMessage: string;
  sampleCustomerName: string;
  sampleLocation: string;
  sampleAmount: number;
  backgroundColor: string;
  textColor: string;
  displayDurationSec: number;
  intervalSec: number;
  firstDelaySec: number;
  maxPerSession: number;
  mobileDisplay: boolean;
  desktopDisplay: boolean;
  showCloseButton: boolean;
}

export interface OfferCoupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed' | 'bogo';
  discountValue: number;
  minPurchaseAmount: number;
  maxDiscountAmount: number;
  expiresOn: string;
  usageLimit: number;
  perCustomerLimit: number;
  usedCount: number;
  productIds: string[];
  active: boolean;
  bannerText: string;
  countdownEnabled: boolean;
  countdownTitle: string;
}
