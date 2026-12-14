import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LanguageProvider } from './contexts/LanguageContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { WishlistProvider } from './contexts/WishlistContext';
import { StoreLayout } from './layouts/StoreLayout';
import { AdminLayout } from './layouts/AdminLayout';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const CategoriesPage = lazy(() =>
  import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage }))
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.ContactPage }))
);
const PolicyPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.PolicyPage }))
);

// Admin Pages
const AdminOverviewPage = lazy(() =>
  import('./pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminProductEditorPage = lazy(() =>
  import('./pages/admin/AdminProductEditorPage').then((m) => ({
    default: m.AdminProductEditorPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminInventoryPage = lazy(() =>
  import('./pages/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminCustomersPage = lazy(() =>
  import('./pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminCouponsPage = lazy(() =>
  import('./pages/admin/AdminCouponsPage').then((m) => ({ default: m.AdminCouponsPage }))
);
const AdminContentPage = lazy(() =>
  import('./pages/admin/AdminCmsReviewsSettingsPage').then((m) => ({
    default: m.AdminContentPage,
  }))
);
const AdminReviewsPage = lazy(() =>
  import('./pages/admin/AdminCmsReviewsSettingsPage').then((m) => ({
    default: m.AdminReviewsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminCmsReviewsSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const AdminMediaPage = lazy(() =>
  import('./pages/admin/AdminMediaPage').then((m) => ({
    default: m.AdminMediaPage,
  }))
);
const AdminMessagesPage = lazy(() =>
  import('./pages/admin/AdminMessagesPage').then((m) => ({
    default: m.AdminMessagesPage,
  }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="w-10 h-10 rounded-full border-4 border-[#0D1B4C] border-t-[#D99B26] animate-spin" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <BrowserRouter>
                  <ScrollToTop />
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      {/* Customer Storefront */}
                      <Route element={<StoreLayout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/categories" element={<CategoriesPage />} />
                        <Route path="/shop" element={<ShopPage />} />
                        <Route path="/product/:slug" element={<ProductDetailPage />} />
                        <Route path="/cart" element={<CartPage />} />
                        <Route path="/checkout" element={<CheckoutPage />} />
                        <Route
                          path="/order-confirmation/:orderNumber"
                          element={<OrderConfirmationPage />}
                        />
                        <Route path="/track-order" element={<TrackOrderPage />} />
                        <Route path="/wishlist" element={<WishlistPage />} />
                        <Route path="/account" element={<AccountPage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route
                          path="/faq"
                          element={
                            <PolicyPage
                              titleEn="Frequently Asked Questions"
                              titleAr="الأسئلة الشائعة"
                              bodyEn={[
                                'Q: Are your bed sheets 100% Egyptian cotton? Yes, our luxury collections are woven from long-staple Egyptian cotton.',
                                'Q: How long does delivery take? 1-2 business days in Cairo & Giza, and 2-5 business days across other governorates.',
                                'Q: Can I pay on delivery? Yes, Cash on Delivery (COD) and Bank Transfer are available.',
                              ]}
                              bodyAr={[
                                'س: هل الملايات قطن مصري 100%؟ نعم، مجموعاتنا الفاخرة منسوجة من القطن المصري طويل التيلة.',
                                'س: كم تستغرق مدة التوصيل؟ من 1-2 يوم عمل في القاهرة والجيزة، و2-5 أيام لباقي المحافظات.',
                                'س: هل يتوفر الدفع عند الاستلام؟ نعم، يتوفر الدفع عند الاستلام والتحويل البنكي.',
                              ]}
                            />
                          }
                        />
                        <Route
                          path="/shipping-policy"
                          element={
                            <PolicyPage
                              titleEn="Shipping Policy"
                              titleAr="سياسة الشحن والتوصيل"
                              bodyEn={[
                                'Orders are processed within 24 hours. Cairo & Giza deliveries arrive in 1-2 business days (65 EGP). Free shipping applies on orders above 3,000 EGP.',
                              ]}
                              bodyAr={[
                                'يتم تجهيز الطلبات خلال 24 ساعة. التوصيل داخل القاهرة والجيزة خلال 1-2 يوم عمل (65 ج.م)، والشحن مجاني للطلبات فوق 3,000 ج.م.',
                              ]}
                            />
                          }
                        />
                        <Route
                          path="/return-policy"
                          element={
                            <PolicyPage
                              titleEn="Return & Refund Policy"
                              titleAr="سياسة الاسترجاع والاستبدال"
                              bodyEn={[
                                'You may exchange or return unused items in original packaging within 14 days of delivery. Contact us on WhatsApp at 01098336319.',
                              ]}
                              bodyAr={[
                                'يمكنك استبدال أو استرجاع المنتجات غير المستخدمة بحالتها وتغليفها الأصلي خلال 14 يوماً من الاستلام عبر واتساب 01098336319.',
                              ]}
                            />
                          }
                        />
                        <Route
                          path="/privacy-policy"
                          element={
                            <PolicyPage
                              titleEn="Privacy Policy"
                              titleAr="سياسة الخصوصية"
                              bodyEn={[
                                'Home Station respects your privacy and uses your contact and delivery details solely to fulfill your orders and improve your shopping experience.',
                              ]}
                              bodyAr={[
                                'تحترم هوم ستيشن خصوصيتك وتستخدم بيانات الاتصال والتوصيل فقط لتنفيذ طلباتك وتحسين تجربتك.',
                              ]}
                            />
                          }
                        />
                        <Route
                          path="/terms"
                          element={
                            <PolicyPage
                              titleEn="Terms & Conditions"
                              titleAr="الشروط والأحكام"
                              bodyEn={[
                                'All prices are listed in Egyptian Pounds (EGP). Orders are subject to stock availability and confirmation.',
                              ]}
                              bodyAr={[
                                'جميع الأسعار بالجنيه المصري وتخضع الطلبات لتوافر المخزون والتأكيد.',
                              ]}
                            />
                          }
                        />
                      </Route>

                      {/* Admin Dashboard */}
                      <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminOverviewPage />} />
                        <Route path="orders" element={<AdminOrdersPage />} />
                        <Route path="products" element={<AdminProductsPage />} />
                        <Route path="products/new" element={<AdminProductEditorPage />} />
                        <Route path="products/:id" element={<AdminProductEditorPage />} />
                        <Route path="inventory" element={<AdminInventoryPage />} />
                        <Route path="categories" element={<AdminCategoriesPage />} />
                        <Route path="media" element={<AdminMediaPage />} />
                        <Route path="customers" element={<AdminCustomersPage />} />
                        <Route path="coupons" element={<AdminCouponsPage />} />
                        <Route path="content" element={<AdminContentPage />} />
                        <Route path="messages" element={<AdminMessagesPage />} />
                        <Route path="reviews" element={<AdminReviewsPage />} />
                        <Route path="settings" element={<AdminSettingsPage />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
