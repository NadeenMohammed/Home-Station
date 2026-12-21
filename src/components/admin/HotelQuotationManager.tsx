import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CopyPlus,
  Download,
  ExternalLink,
  FileCheck2,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { HotelManufacturingRequest, HotelQuotation } from '../../types';
import { useToast } from '../../contexts/ToastContext';

interface LineItemDraft {
  name: string;
  description: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  notes: string;
}

const STATUS_BADGES: Record<string, string> = {
  DRAFT: 'bg-neutral-100 text-neutral-700',
  READY_TO_SEND: 'bg-amber-100 text-amber-800',
  SENT: 'bg-sky-100 text-sky-800',
  VIEWED: 'bg-indigo-100 text-indigo-800',
  ACCEPTED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  EXPIRED: 'bg-neutral-200 text-neutral-600',
};

function parseProducts(raw: string): string[] {
  try {
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p.map(String) : [];
  } catch {
    return [];
  }
}

export function HotelQuotationManager({ inquiry }: { inquiry: HotelManufacturingRequest }) {
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-hotel-quotations', inquiry.id],
    queryFn: () =>
      apiFetch<{ quotations: HotelQuotation[] }>(`/api/hotel-quotations?requestId=${inquiry.id}`),
  });

  const { data: cmsData } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiFetch<{ settings?: Record<string, string> }>('/api/cms'),
  });
  const smtpReady = cmsData?.settings?.smtp_ready === 'true';

  const quotations = data?.quotations || [];

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState<HotelQuotation | null>(null);
  const [saving, setSaving] = useState(false);

  const [docStatus, setDocStatus] = useState<'DRAFT' | 'READY_TO_SEND'>('DRAFT');
  const [quotationDate, setQuotationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState('');
  const [currency, setCurrency] = useState('EGP');

  const [hotelName, setHotelName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [website, setWebsite] = useState('');

  const [items, setItems] = useState<LineItemDraft[]>([]);
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [taxRate, setTaxRate] = useState('0');

  const [paymentTerms, setPaymentTerms] = useState('');
  const [deliveryTerms, setDeliveryTerms] = useState('');
  const [estimatedProductionTime, setEstimatedProductionTime] = useState('');
  const [quotationValidity, setQuotationValidity] = useState('14 days from quotation date');
  const [specialConditions, setSpecialConditions] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  // Email modal state
  const [emailTarget, setEmailTarget] = useState<HotelQuotation | null>(null);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  // WhatsApp modal state
  const [waTarget, setWaTarget] = useState<HotelQuotation | null>(null);
  const [waPhone, setWaPhone] = useState('');
  const [waMessage, setWaMessage] = useState('');
  const [openingWa, setOpeningWa] = useState(false);

  const requestedProducts = useMemo(
    () => parseProducts(inquiry.selectedProducts),
    [inquiry.selectedProducts]
  );

  const openNewQuotation = () => {
    setEditingQuotation(null);
    setDocStatus('DRAFT');
    setQuotationDate(new Date().toISOString().slice(0, 10));
    setValidUntil('');
    setCurrency('EGP');
    setHotelName(inquiry.hotelName);
    setContactPerson(inquiry.contactPerson);
    setEmail(inquiry.email);
    setPhone(inquiry.phone);
    setCountry(inquiry.country);
    setWebsite(inquiry.website || '');
    setItems(
      requestedProducts.length > 0
        ? requestedProducts.flatMap((p) => {
            const [rawName, dims] = p.split(' — Dimensions: ');
            const qtyTagMatch = rawName.match(/\s*\((?:Total\s+)?(?:Count|Qty):\s*(\d+)\)$/);
            const itemName = qtyTagMatch ? rawName.replace(qtyTagMatch[0], '') : rawName;
            const fallbackQty = qtyTagMatch ? qtyTagMatch[1] : '1';

            if (dims && dims.includes(' | ')) {
              return dims.split(' | ').map((part) => {
                const partQtyMatch = part.match(/\s*\(Qty:\s*(\d+)\)$/);
                const cleanSize = partQtyMatch ? part.replace(partQtyMatch[0], '').trim() : part.trim();
                const partQty = partQtyMatch ? partQtyMatch[1] : '1';
                return {
                  name: itemName,
                  description: cleanSize ? `Dimensions: ${cleanSize}` : '',
                  quantity: partQty,
                  unitPrice: '0',
                  discount: '0',
                  notes: '',
                };
              });
            }

            const singleQtyMatch = dims?.match(/\s*\(Qty:\s*(\d+)\)$/);
            const cleanSingleSize = singleQtyMatch && dims ? dims.replace(singleQtyMatch[0], '').trim() : dims?.trim();
            return [
              {
                name: itemName,
                description: cleanSingleSize ? `Dimensions: ${cleanSingleSize}` : '',
                quantity: singleQtyMatch ? singleQtyMatch[1] : fallbackQty,
                unitPrice: '0',
                discount: '0',
                notes: '',
              },
            ];
          })
        : [{ name: '', description: '', quantity: '1', unitPrice: '0', discount: '0', notes: '' }]
    );
    setAdditionalCharges('0');
    setTaxRate('0');
    setPaymentTerms('');
    setDeliveryTerms('');
    setEstimatedProductionTime('');
    setQuotationValidity('14 days from quotation date');
    setSpecialConditions('');
    setAdditionalNotes('');
    setEditorOpen(true);
  };

  const openEditQuotation = (q: HotelQuotation) => {
    setEditingQuotation(q);
    setDocStatus(q.status === 'READY_TO_SEND' ? 'READY_TO_SEND' : 'DRAFT');
    setQuotationDate(q.quotationDate ? new Date(q.quotationDate).toISOString().slice(0, 10) : '');
    setValidUntil(q.validUntil ? new Date(q.validUntil).toISOString().slice(0, 10) : '');
    setCurrency(q.currency || 'EGP');
    setHotelName(q.hotelName);
    setContactPerson(q.contactPerson);
    setEmail(q.email);
    setPhone(q.phone);
    setCountry(q.country);
    setWebsite(q.website || '');
    setItems(
      q.items.map((it) => ({
        name: it.name,
        description: it.description || '',
        quantity: String(it.quantity),
        unitPrice: String(Number(it.unitPrice)),
        discount: String(Number(it.discount || 0)),
        notes: it.notes || '',
      }))
    );
    setAdditionalCharges(String(Number(q.additionalCharges || 0)));
    setTaxRate(String(Number(q.taxRate || 0)));
    setPaymentTerms(q.paymentTerms || '');
    setDeliveryTerms(q.deliveryTerms || '');
    setEstimatedProductionTime(q.estimatedProductionTime || '');
    setQuotationValidity(q.quotationValidity || '');
    setSpecialConditions(q.specialConditions || '');
    setAdditionalNotes(q.additionalNotes || '');
    setEditorOpen(true);
  };

  const liveTotals = useMemo(() => {
    let subtotal = 0;
    let discountTotal = 0;
    for (const it of items) {
      const qty = Math.max(0, Number(it.quantity || 0));
      const price = Math.max(0, Number(it.unitPrice || 0));
      const gross = qty * price;
      const disc = Math.min(gross, Math.max(0, Number(it.discount || 0)));
      subtotal += gross;
      discountTotal += disc;
    }
    const extra = Math.max(0, Number(additionalCharges || 0));
    const taxable = Math.max(0, subtotal - discountTotal + extra);
    const rate = Math.max(0, Number(taxRate || 0));
    const taxAmount = (taxable * rate) / 100;
    const grandTotal = taxable + taxAmount;
    return { subtotal, discountTotal, extra, rate, taxAmount, grandTotal };
  }, [items, additionalCharges, taxRate]);

  const handleSaveQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.name.trim());
    if (validItems.length === 0) {
      showToast('Please add at least one quotation item', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        requestId: inquiry.id,
        status: docStatus,
        quotationDate: quotationDate || null,
        validUntil: validUntil || null,
        currency,
        hotelName,
        contactPerson,
        email,
        phone,
        country,
        website: website.trim() || null,
        additionalCharges: Number(additionalCharges || 0),
        taxRate: Number(taxRate || 0),
        paymentTerms: paymentTerms.trim() || null,
        deliveryTerms: deliveryTerms.trim() || null,
        estimatedProductionTime: estimatedProductionTime.trim() || null,
        quotationValidity: quotationValidity.trim() || null,
        specialConditions: specialConditions.trim() || null,
        additionalNotes: additionalNotes.trim() || null,
        items: validItems.map((it) => ({
          name: it.name.trim(),
          description: it.description.trim() || null,
          quantity: Math.max(1, Math.floor(Number(it.quantity || 1))),
          unitPrice: Math.max(0, Number(it.unitPrice || 0)),
          discount: Math.max(0, Number(it.discount || 0)),
          notes: it.notes.trim() || null,
        })),
      };

      if (editingQuotation) {
        await apiFetch(`/api/hotel-quotations/${editingQuotation.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(`Quotation ${editingQuotation.quotationNumber} updated`, 'success');
      } else {
        await apiFetch('/api/hotel-quotations', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Quotation created and saved', 'success');
      }
      setEditorOpen(false);
      setEditingQuotation(null);
      qc.invalidateQueries({ queryKey: ['admin-hotel-quotations', inquiry.id] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save quotation', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRevise = async (q: HotelQuotation) => {
    try {
      const res = await apiFetch<{ quotation: HotelQuotation }>(
        `/api/hotel-quotations/${q.id}/revise`,
        { method: 'POST' }
      );
      showToast(`Created revision ${res.quotation.quotationNumber}`, 'success');
      qc.invalidateQueries({ queryKey: ['admin-hotel-quotations', inquiry.id] });
      openEditQuotation(res.quotation);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create revision', 'error');
    }
  };

  const handleStatusChange = async (q: HotelQuotation, nextStatus: string) => {
    try {
      await apiFetch(`/api/hotel-quotations/${q.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Quotation marked ${nextStatus.replace(/_/g, ' ')}`, 'success');
      qc.invalidateQueries({ queryKey: ['admin-hotel-quotations', inquiry.id] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const openEmailModal = (q: HotelQuotation) => {
    setEmailTarget(q);
    setEmailTo(q.email);
    setEmailSubject(`Home Station – Your Hotel Manufacturing Quotation #${q.quotationNumber}`);
    setEmailMessage(
      `Dear ${q.contactPerson},\n\nThank you for contacting Home Station.\n\nFollowing our review of your hotel textile manufacturing requirements, please find attached our quotation for your requested products and specifications.\n\nPlease review the attached quotation and contact us if you have any questions or would like to proceed.\n\nWe look forward to working with you.\n\nBest regards,\nHome Station Team`
    );
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTarget) return;
    setSendingEmail(true);
    try {
      await apiFetch(`/api/hotel-quotations/${emailTarget.id}/send-email`, {
        method: 'POST',
        body: JSON.stringify({
          to: emailTo.trim(),
          subject: emailSubject.trim(),
          message: emailMessage.trim(),
        }),
      });
      showToast('Quotation PDF sent by email successfully', 'success');
      setEmailTarget(null);
      qc.invalidateQueries({ queryKey: ['admin-hotel-quotations', inquiry.id] });
      qc.invalidateQueries({ queryKey: ['admin-hotel-requests'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Email sending failed', 'error');
      qc.invalidateQueries({ queryKey: ['admin-hotel-quotations', inquiry.id] });
    } finally {
      setSendingEmail(false);
    }
  };

  const openWhatsappModal = (q: HotelQuotation) => {
    setWaTarget(q);
    setWaPhone(q.phone);
    setWaMessage(
      `Hello ${q.contactPerson},\n\nThank you for your interest in Home Station.\n\nWe have prepared your hotel manufacturing quotation #${q.quotationNumber}.\n\nPlease find your quotation here:\n\n[Secure PDF Link]\n\nFor any questions or further details, please contact our team.\n\nBest regards,\nHome Station`
    );
  };

  const handleOpenWhatsapp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waTarget) return;
    setOpeningWa(true);
    try {
      const res = await apiFetch<{ waUrl: string; formattedPhone: string }>(
        `/api/hotel-quotations/${waTarget.id}/whatsapp-log`,
        {
          method: 'POST',
          body: JSON.stringify({
            phone: waPhone.trim(),
            message: waMessage.trim(),
          }),
        }
      );
      window.open(res.waUrl, '_blank', 'noopener,noreferrer');
      showToast(
        `Opened WhatsApp chat for ${res.formattedPhone}. Please send the message and attach PDF manually if needed.`,
        'info'
      );
      setWaTarget(null);
      qc.invalidateQueries({ queryKey: ['admin-hotel-quotations', inquiry.id] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to prepare WhatsApp link', 'error');
    } finally {
      setOpeningWa(false);
    }
  };

  return (
    <div className="space-y-5 pt-4 border-t border-[#EEE6D9]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#0D1B4C]">
            Quotations & Price Quotes ({quotations.length})
          </h3>
          <p className="text-xs text-neutral-500">
            Create price quotations, generate PDF documents, track revisions, and send via Email or WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewQuotation}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D99B26] text-[#0D1B4C] font-extrabold text-xs hover:bg-[#e5aa38] cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Create Quotation</span>
        </button>
      </div>

      {/* Quotation Editor Form (Opens directly below header) */}
      {editorOpen && (
        <form
          onSubmit={handleSaveQuotation}
          className="p-5 sm:p-6 rounded-3xl bg-[#F8F5EF] border-2 border-[#0D1B4C]/25 space-y-6"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#C8B79E]/50 pb-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#D99B26]" />
              <h4 className="text-base font-extrabold text-[#0D1B4C]">
                {editingQuotation
                  ? `Edit Quotation ${editingQuotation.quotationNumber} (Rev. ${editingQuotation.revisionNumber})`
                  : `New Price Quotation — ${inquiry.requestNumber}`}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white text-neutral-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Document Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Quotation Date</label>
              <input
                type="date"
                value={quotationDate}
                onChange={(e) => setQuotationDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Valid Until</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E] font-bold"
              >
                <option value="EGP">EGP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="SAR">SAR</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Status</label>
              <select
                value={docStatus}
                onChange={(e) => setDocStatus(e.target.value as 'DRAFT' | 'READY_TO_SEND')}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E] font-bold"
              >
                <option value="DRAFT">Draft</option>
                <option value="READY_TO_SEND">Ready to Send</option>
              </select>
            </div>
          </div>

          {/* Customer / Hotel Snapshot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Hotel Name *</label>
              <input
                required
                value={hotelName}
                onChange={(e) => setHotelName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Contact Person *</label>
              <input
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Phone / WhatsApp *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Country *</label>
              <input
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Website</label>
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h5 className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B4C]">
                Quotation Items (Manual Pricing)
              </h5>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    { name: '', description: '', quantity: '1', unitPrice: '0', discount: '0', notes: '' },
                    ...prev,
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0D1B4C] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#D99B26]" />
                <span>Add Item / Service</span>
              </button>
            </div>

            <div className="space-y-3">
              {items.map((it, idx) => {
                const lineGross = Math.max(0, Number(it.quantity || 0)) * Math.max(0, Number(it.unitPrice || 0));
                const lineNet = Math.max(0, lineGross - Math.max(0, Number(it.discount || 0)));
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-white border border-[#C8B79E]/60 space-y-3 text-xs"
                  >
                    {/* Row 1: Product Name + Line Total + Delete */}
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[200px]">
                        <label className="block font-bold text-neutral-500 mb-1">Product / Service *</label>
                        <input
                          required
                          value={it.name}
                          onChange={(e) =>
                            setItems((p) => p.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))
                          }
                          placeholder="Product or manufacturing service"
                          className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]"
                        />
                      </div>
                      <div className="flex items-center gap-2 pb-1">
                        <span className="px-3 py-1.5 rounded-lg bg-[#F8F5EF] border border-[#E9E1D4] font-extrabold text-[#0D1B4C] whitespace-nowrap">
                          {lineNet.toLocaleString(undefined, { minimumFractionDigits: 2 })} {currency}
                        </span>
                        <button
                          type="button"
                          onClick={() => setItems((p) => p.filter((_, i) => i !== idx))}
                          disabled={items.length <= 1}
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Row 2: Qty, Unit Price, Discount */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-neutral-500 mb-1">Qty *</label>
                        <input
                          required
                          type="number"
                          min="1"
                          value={it.quantity}
                          onChange={(e) =>
                            setItems((p) => p.map((r, i) => (i === idx ? { ...r, quantity: e.target.value } : r)))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-neutral-500 mb-1 whitespace-nowrap">Unit Price ({currency}) *</label>
                        <input
                          required
                          type="number"
                          min="0"
                          step="0.01"
                          value={it.unitPrice}
                          onChange={(e) =>
                            setItems((p) => p.map((r, i) => (i === idx ? { ...r, unitPrice: e.target.value } : r)))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-neutral-500 mb-1">Discount ({currency})</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={it.discount}
                          onChange={(e) =>
                            setItems((p) => p.map((r, i) => (i === idx ? { ...r, discount: e.target.value } : r)))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]"
                        />
                      </div>
                    </div>

                    {/* Row 3: Description & Notes */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        value={it.description}
                        onChange={(e) =>
                          setItems((p) => p.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)))
                        }
                        placeholder="Description / specifications (optional)"
                        className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]"
                      />
                      <input
                        value={it.notes}
                        onChange={(e) =>
                          setItems((p) => p.map((r, i) => (i === idx ? { ...r, notes: e.target.value } : r)))
                        }
                        placeholder="Item notes (optional)"
                        className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pricing Adjustments & Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-neutral-500 mb-1">Additional Charges ({currency})</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={additionalCharges}
                  onChange={(e) => setAdditionalCharges(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-500 mb-1">Tax Rate (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#C8B79E]/60 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-neutral-500">Subtotal</span>
                <span className="font-bold">{liveTotals.subtotal.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Item Discounts</span>
                <span className="font-bold">- {liveTotals.discountTotal.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Additional Charges</span>
                <span className="font-bold">{liveTotals.extra.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Tax ({liveTotals.rate}%)</span>
                <span className="font-bold">{liveTotals.taxAmount.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#0D1B4C] border-t border-[#EEE6D9] pt-2">
                <span>Grand Total</span>
                <span>{liveTotals.grandTotal.toLocaleString()} {currency}</span>
              </div>
            </div>
          </div>

          {/* Terms & Conditions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Payment Terms</label>
              <textarea
                rows={2}
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                placeholder="e.g. 50% advance deposit, 50% upon delivery"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Delivery Terms</label>
              <textarea
                rows={2}
                value={deliveryTerms}
                onChange={(e) => setDeliveryTerms(e.target.value)}
                placeholder="e.g. Delivery to hotel warehouse"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Estimated Production Time</label>
              <input
                value={estimatedProductionTime}
                onChange={(e) => setEstimatedProductionTime(e.target.value)}
                placeholder="e.g. 15–21 business days"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Quotation Validity</label>
              <input
                value={quotationValidity}
                onChange={(e) => setQuotationValidity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Special Conditions</label>
              <textarea
                rows={2}
                value={specialConditions}
                onChange={(e) => setSpecialConditions(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block font-bold text-neutral-500 mb-1">Additional Notes</label>
              <textarea
                rows={2}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-5 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingQuotation ? 'Save Changes' : 'Save Quotation'}
            </button>
          </div>
        </form>
      )}

      {/* Quotation History List */}
      {isLoading ? (
        <p className="text-xs text-neutral-500">Loading quotations...</p>
      ) : quotations.length === 0 && !editorOpen ? (
        <div className="p-5 rounded-2xl bg-[#F8F5EF] border border-dashed border-[#C8B79E] text-xs text-neutral-600 text-center">
          No quotations created for {inquiry.requestNumber} yet. Click <strong>Create Quotation</strong> to prepare a price quotation.
        </div>
      ) : (
        <div className="space-y-3">
          {quotations.map((q) => {
            const isLocked = ['SENT', 'VIEWED', 'ACCEPTED'].includes(q.status);
            return (
              <div
                key={q.id}
                className="p-4 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/50 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#0D1B4C]">
                        {q.quotationNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#C8B79E]/50 text-[10px] font-bold text-[#0D1B4C]">
                        Rev. {q.revisionNumber}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          STATUS_BADGES[q.status] || 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        {q.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">
                      {q.items.length} item(s) • Total:{' '}
                      <strong className="text-[#0D1B4C]">
                        {Number(q.grandTotal).toLocaleString()} {q.currency}
                      </strong>{' '}
                      • Created {new Date(q.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <select
                    value={q.status}
                    onChange={(e) => handleStatusChange(q, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#C8B79E] text-[11px] font-bold text-[#0D1B4C]"
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="READY_TO_SEND">Ready to Send</option>
                    <option value="SENT">Sent</option>
                    <option value="VIEWED">Viewed</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="EXPIRED">Expired</option>
                  </select>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!isLocked ? (
                    <button
                      type="button"
                      onClick={() => openEditQuotation(q)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] hover:bg-[#EEE6D9] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRevise(q)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] hover:bg-[#EEE6D9] cursor-pointer"
                    >
                      <CopyPlus className="w-3.5 h-3.5 text-[#D99B26]" />
                      <span>Create Revision</span>
                    </button>
                  )}

                  <a
                    href={`/api/hotel-quotations/${q.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] hover:bg-[#EEE6D9]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Preview / Print PDF</span>
                  </a>

                  <a
                    href={`/api/hotel-quotations/${q.id}/pdf?download=1`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] hover:bg-[#EEE6D9]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => openEmailModal(q)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#D99B26]" />
                    <span>Send by Email</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openWhatsappModal(q)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Send by WhatsApp</span>
                  </button>
                </div>

                {/* Delivery History */}
                {q.deliveryLogs && q.deliveryLogs.length > 0 && (
                  <div className="pt-2 border-t border-[#C8B79E]/40 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      Delivery History
                    </p>
                    {q.deliveryLogs.map((log) => (
                      <p key={log.id} className="text-[11px] text-neutral-600">
                        <span className="font-bold text-[#0D1B4C]">{log.channel}</span> →{' '}
                        {log.recipient} •{' '}
                        <span
                          className={`font-bold ${
                            log.status === 'SENT'
                              ? 'text-emerald-700'
                              : log.status === 'FAILED'
                                ? 'text-rose-600'
                                : 'text-amber-700'
                          }`}
                        >
                          {log.status}
                        </span>{' '}
                        ({new Date(log.createdAt).toLocaleString()})
                        {log.errorMessage ? ` — ${log.errorMessage}` : ''}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Send by Email Modal */}
      {emailTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSendEmail}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#C8B79E]"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-[#0D1B4C]">
                Send Quotation by Email — {emailTarget.quotationNumber}
              </h4>
              <button type="button" onClick={() => setEmailTarget(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-500 mb-1">Recipient Email *</label>
                <input
                  required
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-500 mb-1">Subject *</label>
                <input
                  required
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-500 mb-1">Message *</label>
                <textarea
                  required
                  rows={8}
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
                />
              </div>
              <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                PDF Attachment: <strong>{emailTarget.quotationNumber}.pdf</strong> will be generated and attached automatically.
              </p>
              {!smtpReady && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1.5">
                  <p className="font-bold">SMTP Email Service Not Configured</p>
                  <p>
                    Configure your SMTP credentials (e.g. Gmail App Password) in{' '}
                    <Link to="/admin/settings" className="underline font-bold text-[#0D1B4C]">
                      Admin Settings → Email Delivery
                    </Link>
                    , or download the PDF and open your email app below.
                  </p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <a
                  href={`/api/hotel-quotations/${emailTarget.id}/pdf?download=1`}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-xs font-bold text-[#0D1B4C]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </a>
                <a
                  href={`mailto:${encodeURIComponent(emailTo)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailMessage)}`}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-xs font-bold text-[#0D1B4C]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Email App</span>
                </a>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEmailTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[#C8B79E] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingEmail || !smtpReady}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5 text-[#D99B26]" />
                  <span>{sendingEmail ? 'Sending...' : 'Send Email with PDF'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Send by WhatsApp Modal */}
      {waTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleOpenWhatsapp}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#C8B79E]"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-[#0D1B4C]">
                Send Quotation by WhatsApp — {waTarget.quotationNumber}
              </h4>
              <button type="button" onClick={() => setWaTarget(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-500 mb-1">
                  WhatsApp Number (with country code) *
                </label>
                <input
                  required
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="+2010..."
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-500 mb-1">WhatsApp Message *</label>
                <textarea
                  required
                  rows={8}
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
                />
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
                <p className="font-bold">WhatsApp Web / App Notice</p>
                <p>
                  Opening WhatsApp pre-fills the message with your secure quotation PDF link, but does not automatically send the message or attach a file. You can also download the PDF below to attach it manually.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href={`/api/hotel-quotations/${waTarget.id}/pdf?download=1`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-xs font-bold text-[#0D1B4C]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </a>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWaTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[#C8B79E] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={openingWa}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{openingWa ? 'Preparing...' : 'Open WhatsApp Chat'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
