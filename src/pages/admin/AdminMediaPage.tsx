import React, { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { readFileAsDataUrl, type MediaAssetItem } from '../../components/admin/MediaPickerField';

export function AdminMediaPage() {
  const { locale } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-media'],
    queryFn: () => apiFetch<{ media: MediaAssetItem[] }>('/api/upload'),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        const dataUrl = await readFileAsDataUrl(file);
        await apiFetch('/api/upload', {
          method: 'POST',
          body: JSON.stringify({
            dataUrl,
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        });
      }
      showToast(locale === 'ar' ? 'تم رفع الصور بنجاح' : 'Media uploaded successfully', 'success');
      qc.invalidateQueries({ queryKey: ['admin-media'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDelete = async (id: number) => {
    if (id <= 0) return;
    try {
      await apiFetch(`/api/upload?id=${id}`, { method: 'DELETE' });
      showToast(locale === 'ar' ? 'تم حذف الصورة' : 'Media deleted', 'success');
      qc.invalidateQueries({ queryKey: ['admin-media'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
            {locale === 'ar' ? 'مكتبة الوسائط (Media)' : 'Media Library'}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            {locale === 'ar'
              ? 'جميع الصور المرفوعة تحفظ هنا ويمكن اختيارها مباشرة للمنتجات والأقسام والبانرات.'
              : 'All uploaded images are stored here and available to pick across Products, Categories, and Banners.'}
          </p>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-bold hover:bg-[#091338] cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#D99B26]" />
            <span>{uploading ? '...' : locale === 'ar' ? 'رفع صور جديدة' : 'Upload Images'}</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="aspect-square rounded-2xl bg-white animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {(data?.media || []).map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#C8B79E]/35 overflow-hidden shadow-sm flex flex-col"
            >
              <div className="aspect-square bg-[#F8F5EF] relative group">
                <img src={item.url} alt={item.fileName} className="w-full h-full object-cover" />
                {item.id > 0 && (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="absolute top-2 end-2 p-1.5 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100 shadow"
                    aria-label="Delete image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="p-2.5">
                <p className="text-xs font-bold text-[#0D1B4C] truncate">{item.fileName}</p>
                <p className="text-[10px] text-neutral-400">{item.folder}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
