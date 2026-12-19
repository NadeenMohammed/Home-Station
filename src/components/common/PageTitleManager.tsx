import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';

interface RouteTitle {
  en: string;
  ar: string;
}

const PUBLIC_TITLES: Record<string, RouteTitle> = {
  '/': { en: 'Home | Home Station', ar: 'الرئيسية | هوم ستيشن' },
  '/about': { en: 'About Us | Home Station', ar: 'من نحن | هوم ستيشن' },
  '/contact': { en: 'Contact Us | Home Station', ar: 'تواصل معنا | هوم ستيشن' },
  '/shop': { en: 'Shop | Home Station', ar: 'المتجر | هوم ستيشن' },
  '/categories': { en: 'Categories | Home Station', ar: 'الأقسام | هوم ستيشن' },
  '/wishlist': { en: 'My Wishlist | Home Station', ar: 'المفضلة | هوم ستيشن' },
  '/cart': { en: 'Shopping Cart | Home Station', ar: 'سلة التسوق | هوم ستيشن' },
  '/checkout': { en: 'Checkout | Home Station', ar: 'إتمام الطلب | هوم ستيشن' },
  '/track-order': { en: 'Track Order | Home Station', ar: 'تتبع الطلب | هوم ستيشن' },
  '/hotel-partners': { en: 'Our Hotel Partners | Home Station', ar: 'شركاؤنا من الفنادق | هوم ستيشن' },
  '/hotel-solutions': { en: 'Hotel Linen & Custom Manufacturing | Home Station', ar: 'مفروشات الفنادق والتصنيع المخصص | هوم ستيشن' },
  '/login': { en: 'Sign In | Home Station', ar: 'تسجيل الدخول | هوم ستيشن' },
  '/register': { en: 'Create Account | Home Station', ar: 'إنشاء حساب | هوم ستيشن' },
  '/faq': { en: 'FAQ | Home Station', ar: 'الأسئلة الشائعة | هوم ستيشن' },
  '/shipping-policy': { en: 'Shipping Policy | Home Station', ar: 'سياسة الشحن | هوم ستيشن' },
  '/return-policy': { en: 'Return Policy | Home Station', ar: 'سياسة الاسترجاع والاستبدال | هوم ستيشن' },
  '/privacy-policy': { en: 'Privacy Policy | Home Station', ar: 'سياسة الخصوصية | هوم ستيشن' },
  '/terms': { en: 'Terms & Conditions | Home Station', ar: 'الشروط والأحكام | هوم ستيشن' },
};

const ADMIN_SECTION_TITLES: Record<string, RouteTitle> = {
  '/admin/orders': { en: 'Orders', ar: 'الطلبات' },
  '/admin/products': { en: 'Products', ar: 'المنتجات' },
  '/admin/products/new': { en: 'New Product', ar: 'منتج جديد' },
  '/admin/inventory': { en: 'Inventory', ar: 'المخزون' },
  '/admin/categories': { en: 'Categories', ar: 'الأقسام' },
  '/admin/media': { en: 'Media Library', ar: 'مكتبة الوسائط' },
  '/admin/customers': { en: 'Customers', ar: 'العملاء' },
  '/admin/coupons': { en: 'Coupons', ar: 'الكوبونات' },
  '/admin/content': { en: 'CMS & Banners', ar: 'إدارة المحتوى' },
  '/admin/messages': { en: 'Messages', ar: 'الرسائل' },
  '/admin/reviews': { en: 'Reviews', ar: 'التقييمات' },
  '/admin/shipping-zones': { en: 'Shipping Zones', ar: 'مناطق الشحن' },
  '/admin/hotel-partners': { en: 'Hotel Partners', ar: 'شركاؤنا من الفنادق' },
  '/admin/hotel-requests': { en: 'Hotel Manufacturing Requests', ar: 'طلبات تصنيع الفنادق' },
  '/admin/payment-settings': { en: 'Payment Settings', ar: 'إعدادات الدفع' },
  '/admin/settings': { en: 'Settings', ar: 'الإعدادات' },
};

/**
 * Centralized browser tab title manager that reacts to route, language,
 * and authenticated user changes across all public and admin routes.
 * Dynamic product detail pages (/product/:slug) refine the title with the
 * fetched product name once loaded.
 */
export function PageTitleManager() {
  const { pathname } = useLocation();
  const { locale } = useLanguage();
  const { user } = useAuth();

  useEffect(() => {
    const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    const isAr = locale === 'ar';
    const accountName = user?.name?.trim();

    // 1. Admin Portal & Dashboard routes
    if (cleanPath === '/admin/login') {
      document.title = isAr
        ? 'تسجيل دخول الإدارة | هوم ستيشن'
        : 'Admin Sign In | Home Station';
      return;
    }

    if (cleanPath === '/admin') {
      if (accountName) {
        document.title = isAr
          ? `${accountName} | لوحة التحكم - هوم ستيشن`
          : `${accountName} | Admin Dashboard - Home Station`;
      } else {
        document.title = isAr
          ? 'لوحة التحكم | هوم ستيشن'
          : 'Admin Dashboard | Home Station';
      }
      return;
    }

    if (cleanPath.startsWith('/admin/')) {
      if (/^\/admin\/products\/\d+$/.test(cleanPath)) {
        document.title = isAr
          ? 'تعديل منتج | لوحة التحكم - هوم ستيشن'
          : 'Edit Product | Admin Dashboard - Home Station';
        return;
      }
      const section = ADMIN_SECTION_TITLES[cleanPath];
      if (section) {
        document.title = isAr
          ? `${section.ar} | لوحة التحكم - هوم ستيشن`
          : `${section.en} | Admin Dashboard - Home Station`;
        return;
      }
      document.title = isAr
        ? 'لوحة التحكم | هوم ستيشن'
        : 'Admin Dashboard | Home Station';
      return;
    }

    // 2. Account page
    if (cleanPath === '/account') {
      if (accountName) {
        document.title = isAr
          ? `${accountName} | حسابي - هوم ستيشن`
          : `${accountName} | My Account - Home Station`;
      } else {
        document.title = isAr ? 'حسابي | هوم ستيشن' : 'My Account | Home Station';
      }
      return;
    }

    // 3. Order Confirmation dynamic route
    if (cleanPath.startsWith('/order-confirmation/')) {
      const orderNo = decodeURIComponent(cleanPath.replace('/order-confirmation/', '')).trim();
      document.title = orderNo
        ? isAr
          ? `تأكيد الطلب ${orderNo} | هوم ستيشن`
          : `Order ${orderNo} | Home Station`
        : isAr
          ? 'تأكيد الطلب | هوم ستيشن'
          : 'Order Confirmation | Home Station';
      return;
    }

    // 4. Product Details initial fallback (ProductDetailPage overrides with DB product name)
    if (cleanPath.startsWith('/product/')) {
      document.title = isAr ? 'تفاصيل المنتج | هوم ستيشن' : 'Product Details | Home Station';
      return;
    }

    // 5. Static public pages
    const matched = PUBLIC_TITLES[cleanPath];
    if (matched) {
      document.title = isAr ? matched.ar : matched.en;
      return;
    }

    // 6. Global fallback
    document.title = isAr ? 'هوم ستيشن' : 'Home Station';
  }, [pathname, locale, user?.name]);

  return null;
}
