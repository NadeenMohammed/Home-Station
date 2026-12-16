import React, { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, FolderOpen, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useLanguage } from '../../contexts/LanguageContext';

export interface MediaAssetItem {
  id: number;
  fileName: string;
  url: string;
  folder: string;
  createdAt: string;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

interface MediaPickerFieldProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
}

export function MediaPickerField({ label, value, onChange }: MediaPickerFieldProps) {
  const { locale } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (!allowedTypes.has(file.type.toLowerCase())) {
      showToast(
        locale === 'ar'
          ? 'يُسمح فقط بصور JPG أو PNG أو WebP'
          : 'Only JPG, JPEG, PNG, or WebP images are allowed',
        'error'
      );
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast(
        locale === 'ar' ? 'الحد الأقصى لحجم الصورة 10 ميجابايت' : 'Image must be 10MB or smaller',
        'error'
      );
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await apiFetch<{ url: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({
          dataUrl,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      });
      onChange(res.url);
      qc.invalidateQueries({ queryKey: ['admin-media'] });
      showToast(locale === 'ar' ? 'تم رفع الصورة وحفظها في مكتبة الوسائط' : 'Image uploaded & saved to Media', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="block text-xs font-bold text-neutral-600">{label}</label>}
      <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/60">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-[#C8B79E]/40 shrink-0 flex items-center justify-center">
          {value ? (
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className="w-6 h-6 text-neutral-400" />
          )}
        </div>

        <div className="flex flex-wrap gap-2 flex-1">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#D99B26]" />
            <span>{uploading ? '...' : locale === 'ar' ? 'رفع صورة' : 'Upload Image'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#C8B79E] text-[#0D1B4C] text-xs font-bold hover:bg-[#EEE6D9] cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#D99B26]" />
            <span>{locale === 'ar' ? 'اختر من الوسائط' : 'Choose from Media'}</span>
          </button>

          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{locale === 'ar' ? 'إزالة' : 'Remove'}</span>
            </button>
          )}
        </div>
      </div>

      {libraryOpen && (
        <MediaLibraryModal
          selectedUrl={value}
          onSelect={(url) => {
            onChange(url);
            setLibraryOpen(false);
          }}
          onClose={() => setLibraryOpen(false)}
        />
      )}
    </div>
  );
}

interface GalleryPickerFieldProps {
  label?: string;
  urls: string[];
  onChange: (urls: string[]) => void;
}

export function GalleryPickerField({ label, urls, onChange }: GalleryPickerFieldProps) {
  const { locale } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const dataUrl = await readFileAsDataUrl(file);
        const res = await apiFetch<{ url: string }>('/api/upload', {
          method: 'POST',
          body: JSON.stringify({
            dataUrl,
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        });
        uploadedUrls.push(res.url);
      }
      onChange([...urls, ...uploadedUrls]);
      qc.invalidateQueries({ queryKey: ['admin-media'] });
      showToast(locale === 'ar' ? 'تم رفع الصور' : 'Images uploaded to Media', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      {label && <label className="block text-xs font-bold text-neutral-600">{label}</label>}
      <div className="p-3.5 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/60 space-y-3">
        <div className="flex flex-wrap gap-2.5">
          {urls.map((u, idx) => (
            <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#C8B79E] bg-white group">
              <img src={u} alt="" className="w-full h-full object-cover" />
              {idx === 0 && (
                <span className="absolute bottom-1 start-1 px-1.5 py-0.5 rounded bg-[#0D1B4C]/90 text-[9px] font-bold text-[#D99B26]">
                  Main
                </span>
              )}
              <button
                type="button"
                onClick={() => onChange(urls.filter((_, i) => i !== idx))}
                className="absolute top-1 end-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleMultiUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#D99B26]" />
            <span>{uploading ? '...' : locale === 'ar' ? 'رفع صور' : 'Upload Images'}</span>
          </button>
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#C8B79E] text-[#0D1B4C] text-xs font-bold hover:bg-[#EEE6D9] cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#D99B26]" />
            <span>{locale === 'ar' ? 'إضافة من الوسائط' : 'Pick from Media'}</span>
          </button>
        </div>
      </div>

      {libraryOpen && (
        <MediaLibraryModal
          selectedUrl=""
          onSelect={(url) => {
            if (!urls.includes(url)) onChange([...urls, url]);
            setLibraryOpen(false);
          }}
          onClose={() => setLibraryOpen(false)}
        />
      )}
    </div>
  );
}

function MediaLibraryModal({
  selectedUrl,
  onSelect,
  onClose,
}: {
  selectedUrl: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}) {
  const { locale } = useLanguage();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-media'],
    queryFn: () => apiFetch<{ media: MediaAssetItem[] }>('/api/upload'),
  });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EEE6D9]">
          <h3 className="font-extrabold text-base text-[#0D1B4C]">
            {locale === 'ar' ? 'مكتبة الوسائط (Media Library)' : 'Media Library'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#EEE6D9]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {isLoading ? (
            <p className="text-center text-sm text-neutral-500 py-8">Loading media...</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(data?.media || []).map((item) => {
                const isSelected = selectedUrl === item.url;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect(item.url)}
                    className={`group relative rounded-2xl overflow-hidden border-2 text-start transition-all cursor-pointer ${
                      isSelected ? 'border-[#D99B26] ring-2 ring-[#D99B26]/30' : 'border-[#EEE6D9] hover:border-[#0D1B4C]'
                    }`}
                  >
                    <div className="aspect-square bg-[#F8F5EF]">
                      <img src={item.url} alt={item.fileName} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 bg-white">
                      <p className="text-[11px] font-semibold text-[#0D1B4C] truncate">{item.fileName}</p>
                    </div>
                    {isSelected && (
                      <span className="absolute top-2 end-2 w-6 h-6 rounded-full bg-[#D99B26] text-[#0D1B4C] flex items-center justify-center shadow">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
