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
import { PageTitleManager } from './components/common/PageTitleManager';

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
const FaqPage = lazy(() =>
  import('./pages/CustomerCarePages').then((m) => ({ default: m.FaqPage }))
);
const ShippingPolicyPage = lazy(() =>
  import('./pages/CustomerCarePages').then((m) => ({ default: m.ShippingPolicyPage }))
);
const ReturnPolicyPage = lazy(() =>
  import('./pages/CustomerCarePages').then((m) => ({ default: m.ReturnPolicyPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/CustomerCarePages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/CustomerCarePages').then((m) => ({ default: m.TermsPage }))
);
const HotelPartnersPage = lazy(() =>
  import('./pages/HotelPartnersPage').then((m) => ({ default: m.HotelPartnersPage }))
);
const HotelSolutionsPage = lazy(() =>
  import('./pages/HotelSolutionsPage').then((m) => ({ default: m.HotelSolutionsPage }))
);

// Admin Pages
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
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
const AdminPaymentSettingsPage = lazy(() =>
  import('./pages/admin/AdminPaymentSettingsPage').then((m) => ({
    default: m.AdminPaymentSettingsPage,
  }))
);
const AdminHotelPartnersPage = lazy(() =>
  import('./pages/admin/AdminHotelPartnersPage').then((m) => ({
    default: m.AdminHotelPartnersPage,
  }))
);
const AdminHotelRequestsPage = lazy(() =>
  import('./pages/admin/AdminHotelRequestsPage').then((m) => ({
    default: m.AdminHotelRequestsPage,
  }))
);
const AdminShippingZonesPage = lazy(() =>
  import('./pages/admin/AdminShippingZonesPage').then((m) => ({
    default: m.AdminShippingZonesPage,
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
                  <PageTitleManager />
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
                        <Route path="/hotel-partners" element={<HotelPartnersPage />} />
                        <Route path="/hotel-partners/:slug" element={<HotelPartnersPage />} />
                        <Route path="/hotel-solutions" element={<HotelSolutionsPage />} />
                        <Route path="/wishlist" element={<WishlistPage />} />
                        <Route path="/account" element={<AccountPage />} />
                        <Route path="/login" element={<AccountPage defaultMode="login" />} />
                        <Route path="/register" element={<AccountPage defaultMode="register" />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="/faq" element={<FaqPage />} />
                        <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
                        <Route path="/return-policy" element={<ReturnPolicyPage />} />
                        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                        <Route path="/terms" element={<TermsPage />} />
                      </Route>

                      {/* Admin Authentication */}
                      <Route path="/admin/login" element={<AdminLoginPage />} />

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
                        <Route path="shipping-zones" element={<AdminShippingZonesPage />} />
                        <Route path="hotel-partners" element={<AdminHotelPartnersPage />} />
                        <Route path="hotel-requests" element={<AdminHotelRequestsPage />} />
                        <Route path="payment-settings" element={<AdminPaymentSettingsPage />} />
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
