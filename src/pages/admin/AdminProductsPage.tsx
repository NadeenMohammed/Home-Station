import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { Product } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';
import { useToast } from '../../contexts/ToastContext';

export function AdminProductsPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { data: prodData, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?includeDrafts=true&limit=50'),
  });

  const handleDuplicate = async (p: Product) => {
    try {
      const rand = Math.floor(100 + Math.random() * 900);
      await apiFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          slug: `${p.slug}-copy-${rand}`,
          sku: `${p.sku}-${rand}`,
          categoryId: p.categoryId,
          regularPrice: Number(p.regularPrice),
          salePrice: p.salePrice ? Number(p.salePrice) : null,
          status: 'DRAFT',
          isFeatured: false,
          isBestSeller: false,
          isNewArrival: false,
          nameEn: `${getLocalizedText(p.translations, 'en', 'name')} (Copy)`,
          nameAr: `${getLocalizedText(p.translations, 'ar', 'name')} (نسخة)`,
          shortDescriptionEn: getLocalizedText(p.translations, 'en', 'shortDescription'),
          shortDescriptionAr: getLocalizedText(p.translations, 'ar', 'shortDescription'),
          images: p.images.map((i) => ({ url: i.url, sortOrder: i.sortOrder, isFeatured: i.isFeatured })),
          variants: [
            {
              sku: `${p.sku}-${rand}-V1`,
              size: p.variants?.[0]?.size || 'Standard',
              colorNameEn: p.variants?.[0]?.colorNameEn || 'Ivory',
              colorNameAr: p.variants?.[0]?.colorNameAr || 'عاجي',
              price: Number(p.regularPrice),
              salePrice: p.salePrice ? Number(p.salePrice) : null,
              stockQuantity: p.variants?.[0]?.stockQuantity ?? 10,
              isDefault: true,
            },
          ],
        }),
      });
      showToast('Product duplicated as DRAFT', 'success');
      qc.invalidateQueries({ queryKey: ['admin-products'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to duplicate', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete or archive this product?')) return;
    try {
      await apiFetch(`/api/products/${id}`, { method: 'DELETE' });
      showToast('Product removed', 'success');
      qc.invalidateQueries({ queryKey: ['admin-products'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.products}</h1>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-bold hover:bg-[#091338]"
        >
          <Plus className="w-4 h-4 text-[#D99B26]" />
          <span>{locale === 'ar' ? 'إضافة منتج' : 'Add Product'}</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#0D1B4C] text-white text-xs uppercase">
            <tr>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'المنتج' : 'Product'}</th>
              <th className="py-3.5 px-4 text-start">SKU</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'السعر' : 'Price'}</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'المخزون' : 'Stock'}</th>
              <th className="py-3.5 px-4 text-start">{t.orderConfirmation.status}</th>
              <th className="py-3.5 px-4 text-end">{locale === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEE6D9]">
            {isLoading ? (
              <tr><td colSpan={6} className="p-8 text-center text-neutral-400">Loading...</td></tr>
            ) : (
              (prodData?.products || []).map((p) => {
                const totalStock = p.variants?.reduce((s, v) => s + v.stockQuantity, 0) ?? 0;
                const featuredImg = p.images?.find((i) => i.isFeatured)?.url || p.images?.[0]?.url || '/images/products/bedsheet-set.jpg';
                return (
                  <tr key={p.id} className="hover:bg-[#F8F5EF]/60">
                    <td className="py-3 px-4 flex items-center gap-3">
                      <img
                        src={featuredImg}
                        alt=""
                        className="w-11 h-11 rounded-lg object-cover bg-[#EEE6D9] shrink-0"
                      />
                      <Link
                        to={`/admin/products/${p.id}`}
                        className="font-bold text-[#0D1B4C] hover:text-[#D99B26] transition-colors"
                      >
                        {getLocalizedText(p.translations, locale, 'name')}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono">{p.sku}</td>
                    <td className="py-3 px-4 font-bold">
                      {Number(p.salePrice ?? p.regularPrice).toLocaleString()} {t.currency}
                    </td>
                    <td className="py-3 px-4">{totalStock}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          p.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-end space-x-1">
                      <Link
                        to={`/admin/products/${p.id}`}
                        className="inline-flex p-1.5 rounded-lg hover:bg-[#EEE6D9] text-[#0D1B4C]"
                        title="Edit Product"
                      >
                        <Edit3 className="w-4 h-4" />
                      </Link>
                      <button type="button" onClick={() => handleDuplicate(p)} className="p-1.5 rounded-lg hover:bg-[#EEE6D9] text-[#D99B26]" title="Duplicate">
                        <Copy className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
