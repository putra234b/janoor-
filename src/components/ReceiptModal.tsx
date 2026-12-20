import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { OrderDoc, SiteSettingsDoc } from '../types';
import { formatDateTime, formatIDR } from '../lib/format';
import { ORDER_TYPE_LABEL } from '../lib/constants';

interface ReceiptModalProps {
  order: OrderDoc | null;
  settings: SiteSettingsDoc;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  order,
  settings,
  onClose,
}) => {
  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>('80mm');

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B211D]/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Preview Struk"
    >
      <div className="bg-[#FFFCF7] border border-[#E6DAC9] w-full max-w-md flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-[#E6DAC9] flex items-center justify-between">
          <div>
            <h3 className="font-editorial text-2xl text-[#2B211D]">Struk Transaksi</h3>
            <p className="text-xs text-[#6E5A4D]">Format thermal 58mm &amp; 80mm</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup preview struk"
            className="w-8 h-8 flex items-center justify-center border border-[#E6DAC9] text-[#2B211D] hover:bg-[#F5EBDD] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[#EFE5D7] flex items-center justify-between gap-3 bg-[#F5EBDD]/35">
          <div className="inline-flex border border-[#DFD2C0] bg-[#FFFCF7] p-0.5">
            {(['58mm', '80mm'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPaperWidth(w)}
                className={`px-3 py-1 text-xs font-mono cursor-pointer transition-colors ${
                  paperWidth === w
                    ? 'bg-[#2B211D] text-[#FFFCF7]'
                    : 'text-[#6E5A4D] hover:text-[#2B211D]'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Struk
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-[#EFE5D7]/60 flex justify-center">
          <div
            id="jannor-receipt-print"
            className={`bg-white text-black font-mono border border-[#DFD2C0] shadow-sm p-5 ${
              paperWidth === '58mm' ? 'receipt-58mm w-[240px] text-[10px]' : 'receipt-80mm w-[310px] text-[12px]'
            }`}
          >
            <div className="text-center border-b border-dashed border-neutral-400 pb-3 mb-3">
              <p className="font-editorial text-2xl font-semibold tracking-[0.18em] uppercase text-black">
                {settings.brandName || 'JANNOR'}
              </p>
              {settings.address && (
                <p className="text-[10px] mt-1 leading-snug text-neutral-700">{settings.address}</p>
              )}
              {settings.phone && (
                <p className="text-[10px] text-neutral-700">{settings.phone}</p>
              )}
            </div>

            <div className="space-y-0.5 text-[10px] border-b border-dashed border-neutral-400 pb-3 mb-3">
              <div className="flex justify-between">
                <span>No.</span>
                <span className="font-medium tabular-nums">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Waktu</span>
                <span className="tabular-nums">{formatDateTime(order.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tipe</span>
                <span>
                  {ORDER_TYPE_LABEL[order.orderType]}
                  {order.tableLabel ? ` (${order.tableLabel})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Pelanggan</span>
                <span className="truncate max-w-[140px]">{order.customerName}</span>
              </div>
              {order.cashierName && (
                <div className="flex justify-between">
                  <span>Kasir</span>
                  <span className="truncate max-w-[140px]">{order.cashierName}</span>
                </div>
              )}
            </div>

            <div className="space-y-2 border-b border-dashed border-neutral-400 pb-3 mb-3">
              {order.items.map((item, idx) => (
                <div key={`${item.menuItemId}-${idx}`}>
                  <div className="flex justify-between gap-2 font-medium">
                    <span className="flex-1">{item.name}</span>
                    <span className="tabular-nums">{formatIDR(item.price * item.quantity)}</span>
                  </div>
                  <div className="text-[10px] text-neutral-600 tabular-nums">
                    {item.quantity} x {formatIDR(item.price)}
                    {item.note ? ` · ${item.note}` : ''}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-b border-dashed border-neutral-400 pb-3 mb-3 tabular-nums">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatIDR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span>-{formatIDR(order.discount)}</span>
                </div>
              )}
              {order.tax > 0 && (
                <div className="flex justify-between">
                  <span>Pajak</span>
                  <span>{formatIDR(order.tax)}</span>
                </div>
              )}
              {order.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span>Ongkir</span>
                  <span>{formatIDR(order.deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-neutral-300">
                <span>TOTAL</span>
                <span>{formatIDR(order.total)}</span>
              </div>
              <div className="flex justify-between text-[10px] pt-1">
                <span>Metode</span>
                <span>{order.paymentMethod}</span>
              </div>
              {order.amountPaid > 0 && (
                <>
                  <div className="flex justify-between text-[10px]">
                    <span>Bayar</span>
                    <span>{formatIDR(order.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span>Kembali</span>
                    <span>{formatIDR(order.changeAmount)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="text-center text-[10px] text-neutral-700 leading-relaxed">
              <p>{settings.receiptFooter || 'Terima kasih telah berkunjung ke JANNOR.'}</p>
              {settings.instagram && <p className="mt-1">{settings.instagram}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
