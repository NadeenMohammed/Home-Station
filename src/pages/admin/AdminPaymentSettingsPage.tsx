import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Building2, CreditCard, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

export function AdminPaymentSettingsPage() {
  const { locale } = useLanguage();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [settings, setSettings] = useState<Record<string, string>>({});
  const [savingCod, setSavingCod] = useState(false);
  const [savingBank, setSavingBank] = useState(false);
  const [savingPaymob, setSavingPaymob] = useState(false);
  const [testingPaymob, setTestingPaymob] = useState(false);
  const [paymobTestStatus, setPaymobTestStatus] = useState<string | null>(null);
  const [paymobApiKeyInput, setPaymobApiKeyInput] = useState('');
  const [paymobSecretKeyInput, setPaymobSecretKeyInput] = useState('');
  const [paymobHmacInput, setPaymobHmacInput] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiFetch<{ settings: Record<string, string> }>('/api/cms'),
  });

  useEffect(() => {
    if (data?.settings) setSettings(data.settings);
  }, [data]);

  const codEnabled = settings.cod_enabled !== 'false';
  const bankEnabled = settings.bank_transfer_enabled !== 'false';
  const paymobReady = settings.paymob_ready === 'true';

  const invalidatePaymentQueries = () => {
    qc.invalidateQueries({ queryKey: ['admin-settings'] });
    qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    qc.invalidateQueries({ queryKey: ['cms-home'] });
  };

  const handleSaveCod = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCod(true);
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({
          type: 'settings',
          settings: {
            cod_enabled: codEnabled ? 'true' : 'false',
            cod_note_en: settings.cod_note_en || '',
            cod_note_ar: settings.cod_note_ar || '',
          },
        }),
      });
      showToast(
        isAr ? 'تم حفظ إعدادات الدفع عند الاستلام' : 'Cash on Delivery settings saved',
        'success'
      );
      invalidatePaymentQueries();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save COD settings', 'error');
    } finally {
      setSavingCod(false);
    }
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBank(true);
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({
          type: 'settings',
          settings: {
            bank_transfer_enabled: bankEnabled ? 'true' : 'false',
            bank_name: settings.bank_name || '',
            bank_account_name: settings.bank_account_name || '',
            bank_account_number: settings.bank_account_number || '',
            bank_iban: settings.bank_iban || '',
            bank_instapay: settings.bank_instapay || '',
            bank_instructions_en: settings.bank_instructions_en || '',
            bank_instructions_ar: settings.bank_instructions_ar || '',
          },
        }),
      });
      showToast(
        isAr ? 'تم حفظ إعدادات التحويل البنكي' : 'Bank Transfer settings saved',
        'success'
      );
      invalidatePaymentQueries();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save Bank Transfer settings', 'error');
    } finally {
      setSavingBank(false);
    }
  };

  const handleSavePaymob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPaymob(true);
    try {
      const payload: Record<string, string> = {
        paymob_enabled: settings.paymob_enabled === 'true' ? 'true' : 'false',
        paymob_environment: settings.paymob_environment || settings.paymob_mode || 'test',
        paymob_card_integration_id: settings.paymob_card_integration_id || '',
        paymob_wallet_integration_id: settings.paymob_wallet_integration_id || '',
        paymob_public_key: settings.paymob_public_key || '',
      };
      if (paymobApiKeyInput.trim()) payload.paymob_api_key = paymobApiKeyInput.trim();
      if (paymobSecretKeyInput.trim()) payload.paymob_secret_key = paymobSecretKeyInput.trim();
      if (paymobHmacInput.trim()) payload.paymob_hmac_secret = paymobHmacInput.trim();

      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({ type: 'settings', settings: payload }),
      });
      showToast(
        isAr ? 'تم حفظ إعدادات بوابة Paymob' : 'Paymob settings saved',
        'success'
      );
      setPaymobApiKeyInput('');
      setPaymobSecretKeyInput('');
      setPaymobHmacInput('');
      invalidatePaymentQueries();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save Paymob failed', 'error');
    } finally {
      setSavingPaymob(false);
    }
  };

  const handleTestPaymob = async () => {
    setTestingPaymob(true);
    setPaymobTestStatus(null);
    try {
      const res = await apiFetch<{
        ready: boolean;
        environment: string;
        apiMessage: string;
        missingFields: string[];
      }>('/api/payments/paymob/test', { method: 'POST' });
      const msg = res.missingFields.length
        ? `${res.apiMessage} — Missing: ${res.missingFields.join(', ')}`
        : `${res.apiMessage} (${res.environment.toUpperCase()})`;
      setPaymobTestStatus(msg);
      showToast(res.ready ? 'Paymob configuration ready' : msg, res.ready ? 'success' : 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection test failed';
      setPaymobTestStatus(msg);
      showToast(msg, 'error');
    } finally {
      setTestingPaymob(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
            {isAr ? 'إعدادات طرق الدفع' : 'Payment Settings'}
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            {isAr
              ? 'إدارة جميع طرق الدفع المتاحة في صفحة إتمام الطلب وبيانات البوابات الإلكترونية.'
              : 'Configure all checkout payment methods, bank transfer details, and online gateway credentials.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span
            className={`px-3 py-1.5 rounded-full ${
              codEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
            }`}
          >
            {isAr ? 'الدفع عند الاستلام:' : 'COD:'} {codEnabled ? (isAr ? 'مفعل' : 'Enabled') : isAr ? 'معطل' : 'Disabled'}
          </span>
          <span
            className={`px-3 py-1.5 rounded-full ${
              bankEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
            }`}
          >
            {isAr ? 'التحويل البنكي:' : 'Bank Transfer:'}{' '}
            {bankEnabled ? (isAr ? 'مفعل' : 'Enabled') : isAr ? 'معطل' : 'Disabled'}
          </span>
          <span
            className={`px-3 py-1.5 rounded-full ${
              paymobReady ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            Paymob: {paymobReady ? (isAr ? 'جاهز ومفعل' : 'Active') : isAr ? 'يتطلب إعداد' : 'Setup Required'}
          </span>
        </div>
      </div>

      {/* Cash on Delivery (COD) */}
      <form
        onSubmit={handleSaveCod}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/40 flex items-center justify-center text-[#D99B26]">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0D1B4C]">
                {isAr ? 'الدفع عند الاستلام (Cash on Delivery)' : 'Cash on Delivery (COD)'}
              </h2>
              <p className="text-xs text-neutral-500">
                {isAr
                  ? 'السماح للعملاء بالدفع نقداً عند استلام الطلب.'
                  : 'Allow customers to pay in cash when their order is delivered.'}
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0D1B4C] cursor-pointer bg-[#F8F5EF] px-3.5 py-2 rounded-xl border border-[#C8B79E]/40">
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(e) =>
                setSettings((p) => ({ ...p, cod_enabled: e.target.checked ? 'true' : 'false' }))
              }
              className="rounded accent-[#0D1B4C] w-4 h-4"
            />
            <span>{isAr ? 'تفعيل الدفع عند الاستلام' : 'Enable Cash on Delivery'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'ملاحظة للعميل (EN)' : 'Checkout Description (EN)'}
            </label>
            <input
              value={settings.cod_note_en || ''}
              onChange={(e) => setSettings((p) => ({ ...p, cod_note_en: e.target.value }))}
              placeholder="Pay in cash upon delivery at your doorstep."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'ملاحظة للعميل (AR)' : 'Checkout Description (AR)'}
            </label>
            <input
              dir="rtl"
              value={settings.cod_note_ar || ''}
              onChange={(e) => setSettings((p) => ({ ...p, cod_note_ar: e.target.value }))}
              placeholder="ادفع نقداً عند استلام طلبك أمام باب المنزل."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingCod}
            className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
          >
            {savingCod
              ? isAr
                ? 'جاري الحفظ...'
                : 'Saving...'
              : isAr
                ? 'حفظ إعدادات الدفع عند الاستلام'
                : 'Save COD Settings'}
          </button>
        </div>
      </form>

      {/* Bank Transfer / InstaPay */}
      <form
        onSubmit={handleSaveBank}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/40 flex items-center justify-center text-[#D99B26]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0D1B4C]">
                {isAr ? 'التحويل البنكي / InstaPay' : 'Bank Transfer / InstaPay'}
              </h2>
              <p className="text-xs text-neutral-500">
                {isAr
                  ? 'بيانات الحساب البنكي أو InstaPay التي تظهر للعميل عند اختيار التحويل البنكي.'
                  : 'Account details and transfer instructions shown when customers choose Bank Transfer.'}
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0D1B4C] cursor-pointer bg-[#F8F5EF] px-3.5 py-2 rounded-xl border border-[#C8B79E]/40">
            <input
              type="checkbox"
              checked={bankEnabled}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  bank_transfer_enabled: e.target.checked ? 'true' : 'false',
                }))
              }
              className="rounded accent-[#0D1B4C] w-4 h-4"
            />
            <span>{isAr ? 'تفعيل التحويل البنكي' : 'Enable Bank Transfer'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'اسم البنك' : 'Bank Name'}
            </label>
            <input
              value={settings.bank_name || ''}
              onChange={(e) => setSettings((p) => ({ ...p, bank_name: e.target.value }))}
              placeholder="e.g. CIB / National Bank of Egypt"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'اسم صاحب الحساب' : 'Account Holder Name'}
            </label>
            <input
              value={settings.bank_account_name || ''}
              onChange={(e) => setSettings((p) => ({ ...p, bank_account_name: e.target.value }))}
              placeholder="Home Station"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'رقم الحساب' : 'Account Number'}
            </label>
            <input
              value={settings.bank_account_number || ''}
              onChange={(e) => setSettings((p) => ({ ...p, bank_account_number: e.target.value }))}
              placeholder="Account number"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">IBAN</label>
            <input
              value={settings.bank_iban || ''}
              onChange={(e) => setSettings((p) => ({ ...p, bank_iban: e.target.value }))}
              placeholder="EG..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'حساب InstaPay' : 'InstaPay Handle / Link'}
            </label>
            <input
              value={settings.bank_instapay || ''}
              onChange={(e) => setSettings((p) => ({ ...p, bank_instapay: e.target.value }))}
              placeholder="username@instapay"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'تعليمات التحويل (EN)' : 'Transfer Instructions (EN)'}
            </label>
            <textarea
              rows={2}
              value={settings.bank_instructions_en || ''}
              onChange={(e) => setSettings((p) => ({ ...p, bank_instructions_en: e.target.value }))}
              placeholder="Please include your order number and share the transfer receipt via WhatsApp."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {isAr ? 'تعليمات التحويل (AR)' : 'Transfer Instructions (AR)'}
            </label>
            <textarea
              rows={2}
              dir="rtl"
              value={settings.bank_instructions_ar || ''}
              onChange={(e) => setSettings((p) => ({ ...p, bank_instructions_ar: e.target.value }))}
              placeholder="يرجى كتابة رقم الطلب وإرسال صورة إيصال التحويل عبر واتساب."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingBank}
            className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
          >
            {savingBank
              ? isAr
                ? 'جاري الحفظ...'
                : 'Saving...'
              : isAr
                ? 'حفظ إعدادات التحويل البنكي'
                : 'Save Bank Transfer Settings'}
          </button>
        </div>
      </form>

      {/* Paymob Payment Gateway (Intention API + Unified Checkout) */}
      <form
        onSubmit={handleSavePaymob}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/40 flex items-center justify-center text-[#D99B26] shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0D1B4C]">
                {isAr
                  ? 'بوابة الدفع الإلكتروني — Paymob (Intention API)'
                  : 'Paymob Online Gateway (Intention API & Unified Checkout)'}
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                Merchant ID: <span className="font-bold text-[#0D1B4C]">894385</span> •{' '}
                Webhook URL:{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#F8F5EF] text-[#0D1B4C] text-[11px]">
                  {typeof window !== 'undefined'
                    ? `${window.location.origin}/api/payments/paymob/callback`
                    : '/api/payments/paymob/callback'}
                </code>
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
              paymobReady ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {paymobReady
              ? isAr
                ? 'مفعل وجاهز'
                : 'Active & Ready'
              : isAr
                ? 'معطل — يتطلب بيانات التفعيل'
                : 'Inactive — Credentials Required'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Environment Mode</label>
            <select
              value={settings.paymob_environment || settings.paymob_mode || 'test'}
              onChange={(e) => setSettings((p) => ({ ...p, paymob_environment: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            >
              <option value="test">Test / Sandbox</option>
              <option value="live">Live Production</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Card Integration ID *</label>
            <input
              value={settings.paymob_card_integration_id || ''}
              onChange={(e) =>
                setSettings((p) => ({ ...p, paymob_card_integration_id: e.target.value }))
              }
              placeholder="Online Card Integration ID"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              Wallet Integration ID (Optional)
            </label>
            <input
              value={settings.paymob_wallet_integration_id || ''}
              onChange={(e) =>
                setSettings((p) => ({ ...p, paymob_wallet_integration_id: e.target.value }))
              }
              placeholder="Mobile Wallet Integration ID"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              Public Key *{' '}
              {settings.paymob_has_public_key === 'true' && (
                <span className="text-emerald-700">(Configured)</span>
              )}
            </label>
            <input
              value={settings.paymob_public_key || ''}
              onChange={(e) => setSettings((p) => ({ ...p, paymob_public_key: e.target.value }))}
              placeholder="egy_pk_test_... / egy_pk_live_..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              Secret Key *{' '}
              {settings.paymob_has_secret_key === 'true' && (
                <span className="text-emerald-700">(Configured)</span>
              )}
            </label>
            <input
              type="password"
              value={paymobSecretKeyInput}
              onChange={(e) => setPaymobSecretKeyInput(e.target.value)}
              placeholder={
                settings.paymob_has_secret_key === 'true'
                  ? '•••••••• (Leave blank to keep)'
                  : 'egy_sk_test_... / egy_sk_live_...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              HMAC Secret *{' '}
              {settings.paymob_has_hmac === 'true' && (
                <span className="text-emerald-700">(Configured)</span>
              )}
            </label>
            <input
              type="password"
              value={paymobHmacInput}
              onChange={(e) => setPaymobHmacInput(e.target.value)}
              placeholder={
                settings.paymob_has_hmac === 'true'
                  ? '•••••••• (Leave blank to keep)'
                  : 'Enter Paymob HMAC Secret'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              API Key (Optional for Token Ping){' '}
              {settings.paymob_has_api_key === 'true' && (
                <span className="text-emerald-700">(Configured)</span>
              )}
            </label>
            <input
              type="password"
              value={paymobApiKeyInput}
              onChange={(e) => setPaymobApiKeyInput(e.target.value)}
              placeholder={
                settings.paymob_has_api_key === 'true'
                  ? '•••••••• (Leave blank to keep)'
                  : 'Enter Paymob API Key (Recommended in Vercel Env Vars)'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
        </div>

        {paymobTestStatus && (
          <div className="p-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]/50 text-xs font-semibold text-[#0D1B4C]">
            {paymobTestStatus}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0D1B4C] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.paymob_enabled === 'true'}
              disabled={
                !(settings.paymob_has_secret_key === 'true' || paymobSecretKeyInput.trim()) ||
                !(
                  settings.paymob_has_public_key === 'true' ||
                  Boolean(settings.paymob_public_key?.trim())
                ) ||
                !(settings.paymob_has_hmac === 'true' || paymobHmacInput.trim()) ||
                (!settings.paymob_card_integration_id?.trim() &&
                  !settings.paymob_wallet_integration_id?.trim())
              }
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  paymob_enabled: e.target.checked ? 'true' : 'false',
                }))
              }
              className="rounded accent-[#0D1B4C] w-4 h-4 disabled:opacity-40"
            />
            <span>
              {isAr
                ? 'تفعيل Paymob في صفحة الدفع (يتطلب اكتمال بيانات الاعتماد)'
                : 'Enable Paymob on Checkout (Requires complete credentials)'}
            </span>
          </label>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={testingPaymob}
              onClick={handleTestPaymob}
              className="px-5 py-3 rounded-xl border border-[#C8B79E] bg-white hover:bg-[#F8F5EF] text-[#0D1B4C] font-bold text-xs cursor-pointer"
            >
              {testingPaymob ? 'Testing...' : 'Test Configuration'}
            </button>
            <button
              type="submit"
              disabled={savingPaymob}
              className="px-7 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
            >
              {savingPaymob
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : isAr
                  ? 'حفظ إعدادات Paymob'
                  : 'Save Paymob Settings'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
