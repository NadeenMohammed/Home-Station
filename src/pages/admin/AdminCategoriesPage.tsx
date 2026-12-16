import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { Category } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';
import { useToast } from '../../contexts/ToastContext';
import { MediaPickerField } from '../../components/admin/MediaPickerField';

export function AdminCategoriesPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [imageUrl, setImageUrl] = useState('/images/products/bedsheet-set.jpg');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  const { data } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories?includeInactive=true'),
  });

  const categories = data?.categories || [];

  const openCreate = () => {
    setEditing(null);
    setNameEn('');
    setNameAr('');
    setSlug('');
    setParentId('');
    setImageUrl('/images/products/bedsheet-set.jpg');
    setSortOrder('0');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setNameEn(getLocalizedText(cat.translations, 'en', 'name'));
    setNameAr(getLocalizedText(cat.translations, 'ar', 'name'));
    setSlug(cat.slug);
    setParentId(cat.parentId ? String(cat.parentId) : '');
    setImageUrl(cat.imageUrl || '/images/products/bedsheet-set.jpg');
    setSortOrder(String(cat.sortOrder));
    setIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        slug: slug || nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        parentId: parentId ? Number(parentId) : null,
        imageUrl,
        sortOrder: Number(sortOrder),
        isActive,
        nameEn,
        nameAr,
      };
      if (editing) {
        await apiFetch(`/api/categories/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Category updated', 'success');
      } else {
        await apiFetch('/api/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Category created', 'success');
      }
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this category?')) return;
    try {
      await apiFetch(`/api/categories/${id}`, { method: 'DELETE' });
      showToast('Category deleted', 'success');
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.categories}</h1>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-bold"
        >
          <Plus className="w-4 h-4 text-[#D99B26]" />
          <span>{locale === 'ar' ? 'إضافة قسم' : 'Add Category'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white rounded-2xl p-5 border border-[#C8B79E]/35 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={cat.imageUrl || '/images/products/bedsheet-set.jpg'} alt="" className="w-12 h-12 rounded-xl object-cover" />
                <div>
                  <h3 className="font-bold text-[#0D1B4C]">
                    {getLocalizedText(cat.translations, locale, 'name')}
                  </h3>
                  <p className="text-xs text-neutral-500">/{cat.slug}</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => openEdit(cat)} className="p-1.5 rounded-lg hover:bg-[#EEE6D9] text-[#0D1B4C]">
                  <Edit3 className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => handleDelete(cat.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {cat.children && cat.children.length > 0 && (
              <div className="ps-4 border-s-2 border-[#EEE6D9] space-y-1.5">
                {cat.children.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between text-xs py-1">
                    <span className="font-medium text-[#282522]">
                      {getLocalizedText(sub.translations, locale, 'name')}
                    </span>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => openEdit(sub)} className="text-[#0D1B4C] hover:underline">Edit</button>
                      <button type="button" onClick={() => handleDelete(sub.id)} className="text-rose-600 hover:underline">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {modalOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/45 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EEE6D9] pb-3">
            <h2 className="text-lg font-extrabold text-[#0D1B4C]">
              {editing ? 'Edit Category' : 'New Category'}
            </h2>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="p-1.5 rounded-lg hover:bg-[#EEE6D9] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Name (EN)" className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm" />
            <input required value={nameAr} onChange={(e) => setNameAr(e.target.value)} placeholder="الاسم (AR)" dir="rtl" className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm" />
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="Slug" className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm" />
            <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm">
              <option value="">Main Category (No Parent)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{getLocalizedText(c.translations, locale, 'name')}</option>
              ))}
            </select>
          </div>
          <MediaPickerField
            label={locale === 'ar' ? 'صورة القسم' : 'Category Image'}
            value={imageUrl}
            onChange={setImageUrl}
          />
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs pt-1">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="w-24 px-2.5 py-1.5 rounded-lg border border-[#C8B79E]" placeholder="Sort" />
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-[#C8B79E] text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-xs cursor-pointer">
                Save Category
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
