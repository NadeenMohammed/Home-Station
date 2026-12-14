import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, MessageCircle, PackageSearch } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const { t } = useLanguage();
  const stateOrder = (location.state as { order?: Order } | null)?.order;

  const { data } = useQuery({
    queryKey: ['order-confirm', orderNumber],
    queryFn: () => apiFetch<{ order: Order }>(`/api/orders/${orderNumber}`),
    enabled: !stateOrder && Boolean(orderNumber),
  });

  const order = stateOrder || data?.order;

  return (
    <div className="max-w-3xl mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#C8B79E]/40 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">
            {t.orderConfirmation.title}
          </h1>
          <p className="text-sm text-neutral-600">{t.orderConfirmation.subtitle}</p>
        </div>

        <div className="bg-[#F8F5EF] rounded-2xl p-5 border border-[#C8B79E]/30 grid grid-cols-1 sm:grid-cols-3 gap-4 text-start">
          <div>
            <p className="text-xs text-neutral-500">{t.orderConfirmation.orderNumber}</p>
            <p className="font-extrabold text-[#0D1B4C] text-base">{orderNumber}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">{t.orderConfirmation.status}</p>
            <p className="font-bold text-[#D99B26] text-base">{order?.status || 'PENDING'}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">{t.orderConfirmation.paymentMethod}</p>
            <p className="font-bold text-[#0D1B4C] text-base">{order?.paymentMethod || 'COD'}</p>
          </div>
        </div>

        {order && (
          <div className="text-start space-y-3 border-t border-[#EEE6D9] pt-5">
            <p className="text-xs font-bold uppercase text-neutral-500">
              {t.orderConfirmation.deliveryTo}
            </p>
            <p className="text-sm font-medium text-[#282522]">
              {order.customerName} • {order.customerPhone}
              <br />
              {order.detailedAddress}, {order.city}, {order.governorate}
            </p>

            <div className="pt-2 space-y-1.5">
              {order.items?.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.quantity} × {item.productName}</span>
                  <span className="font-bold text-[#0D1B4C]">
                    {Number(item.lineTotal).toLocaleString()} {t.currency}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-base font-extrabold text-[#0D1B4C] border-t border-[#EEE6D9] pt-2">
                <span>{t.cart.total}</span>
                <span>{Number(order.total).toLocaleString()} {t.currency}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <a
            href={`https://wa.me/201098336319?text=${encodeURIComponent(
              `Hello Home Station, I just placed order ${orderNumber}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.orderConfirmation.whatsappBtn}</span>
          </a>
          <Link
            to={`/track-order?order=${orderNumber}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] text-white font-bold text-sm"
          >
            <PackageSearch className="w-4 h-4 text-[#D99B26]" />
            <span>{t.orderConfirmation.trackBtn}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
