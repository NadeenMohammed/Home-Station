import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Mail, MessageCircle, Trash2 } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

interface ContactMessageRow {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  orderNumber: string | null;
  subject: string;
  message: string;
  status: 'NEW' | 'READ' | 'REPLIED';
  createdAt: string;
}

export function AdminMessagesPage() {
  const { locale } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-messages'],
    queryFn: () => apiFetch<{ messages: ContactMessageRow[] }>('/api/contact'),
  });

  const updateStatus = async (id: number, status: 'READ' | 'REPLIED') => {
    try {
      await apiFetch('/api/contact', {
        method: 'PATCH',
        body: JSON.stringify({ id, status }),
      });
      showToast(`Marked as ${status}`, 'success');
      qc.invalidateQueries({ queryKey: ['admin-messages'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this message?')) return;
    try {
      await apiFetch(`/api/contact?id=${id}`, { method: 'DELETE' });
      showToast('Message deleted', 'success');
      qc.invalidateQueries({ queryKey: ['admin-messages'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
        {locale === 'ar' ? 'رسائل العملاء' : 'Customer Messages'}
      </h1>

      {isLoading ? (
        <div className="p-8 text-center text-sm text-neutral-500">Loading messages...</div>
      ) : (data?.messages || []).length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-[#C8B79E]/35 text-sm text-neutral-500">
          {locale === 'ar' ? 'لا توجد رسائل بعد.' : 'No contact form submissions yet.'}
        </div>
      ) : (
        <div className="space-y-4">
          {(data?.messages || []).map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-extrabold text-base text-[#0D1B4C]">{m.subject}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        m.status === 'NEW'
                          ? 'bg-[#D99B26] text-[#0D1B4C]'
                          : m.status === 'REPLIED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-[#EEE6D9] text-[#0D1B4C]'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">
                    <strong>{m.fullName}</strong> • {m.email}
                    {m.phone ? ` • ${m.phone}` : ''}
                    {m.orderNumber ? ` • Order: ${m.orderNumber}` : ''}
                    {' • '}
                    {new Date(m.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                    onClick={() => updateStatus(m.id, 'REPLIED')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#D99B26]" />
                    <span>Email</span>
                  </a>
                  {m.phone && (
                    <a
                      href={`https://wa.me/2${m.phone.replace(/^0/, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => updateStatus(m.id, 'REPLIED')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {m.status === 'NEW' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'READ')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EEE6D9] text-[#0D1B4C] text-xs font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(m.id)}
                    className="p-1.5 rounded-xl hover:bg-rose-50 text-rose-600"
                    aria-label="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#282522]/85 bg-[#F8F5EF] p-4 rounded-xl border border-[#EEE6D9] whitespace-pre-line">
                {m.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
