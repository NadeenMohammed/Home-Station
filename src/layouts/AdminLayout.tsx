import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Boxes,
  Building2,
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Package,
  Settings,
  ShoppingCart,
  TicketPercent,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { BrandLogo } from '../components/common/BrandLogo';

export function AdminLayout() {
  const { user, loading, isAdmin, logout } = useAuth();
  const { locale, toggleLocale, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F5EF] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-[#0D1B4C] border-t-[#D99B26] animate-spin" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const navItems = [
    { to: '/admin', label: t.admin.overview, icon: LayoutDashboard, exact: true },
    { to: '/admin/orders', label: t.admin.orders, icon: ShoppingCart },
    { to: '/admin/products', label: t.admin.products, icon: Package },
    { to: '/admin/inventory', label: t.admin.inventory, icon: Boxes },
    { to: '/admin/categories', label: t.admin.categories, icon: FolderTree },
    { to: '/admin/shipping-zones', label: locale === 'ar' ? 'مناطق الشحن' : 'Shipping Zones', icon: Truck },
    { to: '/admin/hotel-partners', label: locale === 'ar' ? 'شركاؤنا من الفنادق' : 'Hotel Partners', icon: Building2 },
    { to: '/admin/hotel-requests', label: locale === 'ar' ? 'طلبات تصنيع الفنادق' : 'Hotel Manufacturing Requests', icon: FileText },
    { to: '/admin/media', label: locale === 'ar' ? 'الوسائط (Media)' : 'Media', icon: ImageIcon },
    { to: '/admin/customers', label: t.admin.customers, icon: Users },
    { to: '/admin/coupons', label: t.admin.coupons, icon: TicketPercent },
    { to: '/admin/content', label: t.admin.content, icon: ImageIcon },
    { to: '/admin/messages', label: locale === 'ar' ? 'الرسائل' : 'Messages', icon: Mail },
    { to: '/admin/reviews', label: t.admin.reviews, icon: MessageSquareText },
    { to: '/admin/payment-settings', label: locale === 'ar' ? 'إعدادات الدفع' : 'Payment Settings', icon: CreditCard },
    { to: '/admin/settings', label: t.admin.settings, icon: Settings },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0D1B4C] text-white">
      <div className="px-4 pt-4 pb-3 border-b border-white/10 shrink-0 flex items-center justify-between gap-2">
        <div className="bg-[#F8F5EF] rounded-xl px-3 py-2 shadow-sm flex-1 flex items-center justify-center">
          <BrandLogo variant="light" size="sm" className="justify-center" />
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 py-3 space-y-1 min-h-0">
        {navItems.map((item) => {
          const active = item.exact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? 'bg-[#D99B26] text-[#0D1B4C] shadow-md'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-3.5 py-3 border-t border-white/15 space-y-1 shrink-0">
        <Link
          to="/"
          className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-white/80 hover:bg-white/10"
        >
          <ExternalLink className="w-4 h-4 text-[#D99B26]" />
          <span>{t.admin.backToStore}</span>
        </Link>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/admin/login', { replace: true });
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-white/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.admin.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F5EF] flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#C8B79E]/35 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-[#EEE6D9] text-[#0D1B4C]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-bold text-[#0D1B4C]">{user.name}</span>
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#EEE6D9] text-[#0D1B4C] text-[11px] font-bold">
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] bg-[#F8F5EF]"
          >
            <Globe className="w-3.5 h-3.5 text-[#D99B26]" />
            <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
          </button>
        </header>

        <main className="p-3 sm:p-6 lg:p-8 flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
