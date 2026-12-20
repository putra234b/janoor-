import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { doc, onSnapshot } from 'firebase/firestore';
import { Check, Clock, X } from 'lucide-react';
import { OrderStatus, OrderStatusMirrorDoc } from '../types';
import { db } from '../lib/firebase';
import { ORDER_STATUS_LABEL, ORDER_TYPE_LABEL } from '../lib/constants';
import { formatDateTime, formatIDR } from '../lib/format';

interface OrderTrackerModalProps {
  orderId: string | null;
  onClose: () => void;
}

const FLOW: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'completed'];

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  orderId,
  onClose,
}) => {
  const [statusDoc, setStatusDoc] = useState<OrderStatusMirrorDoc | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    setLoading(true);
    const unsub = onSnapshot(
      doc(db, 'orderStatus', orderId),
      (snap) => {
        if (snap.exists()) {
          setStatusDoc({ ...(snap.data() as Omit<OrderStatusMirrorDoc, 'id'>), id: snap.id });
        } else {
          setStatusDoc(null);
        }
        setLoading(false);
      },
      (err) => {
        console.warn('Order tracker snapshot error:', err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [orderId]);

  const currentIdx = statusDoc ? FLOW.indexOf(statusDoc.status) : -1;

  return (
    <AnimatePresence>
      {orderId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Status Pesanan"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#2B211D]/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#FFFCF7] border border-[#E6DAC9] p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pelacak pesanan"
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-[#6E5A4D] hover:text-[#2B211D] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-editorial text-3xl text-[#2B211D] mb-1">Status Pesanan</h2>
            {loading ? (
              <p className="text-sm text-[#6E5A4D] py-8">Memuat status pesanan...</p>
            ) : !statusDoc ? (
              <p className="text-sm text-[#6E5A4D] py-8">Data pesanan tidak ditemukan.</p>
            ) : (
              <div className="mt-4 space-y-6">
                <div className="border border-[#E6DAC9] bg-[#F5EBDD]/40 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#6E5A4D]">Nomor Pesanan</span>
                    <span className="font-mono text-sm font-semibold text-[#2B211D] tabular-nums">
                      {statusDoc.orderNumber}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6E5A4D]">
                    <span>Tipe</span>
                    <span className="text-[#2B211D]">
                      {ORDER_TYPE_LABEL[statusDoc.orderType]}
                      {statusDoc.tableLabel ? ` · ${statusDoc.tableLabel}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6E5A4D]">
                    <span>Total ({statusDoc.itemCount} item)</span>
                    <span className="font-mono text-[#2B211D] tabular-nums">
                      {formatIDR(statusDoc.total)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6E5A4D]">
                    <span>Pembayaran</span>
                    <span className="text-[#2B211D]">
                      {statusDoc.paymentStatus === 'paid'
                        ? 'Lunas'
                        : statusDoc.paymentStatus === 'refunded'
                        ? 'Dikembalikan'
                        : 'Belum Dibayar'}
                    </span>
                  </div>
                </div>

                {statusDoc.status === 'cancelled' ? (
                  <div className="bg-[#F7E6E6] text-[#8E2A2A] p-4 text-sm">
                    Pesanan ini telah dibatalkan. Silakan hubungi kasir bila membutuhkan bantuan.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {FLOW.map((step, idx) => {
                      const done = idx <= currentIdx;
                      const active = idx === currentIdx;
                      return (
                        <div key={step} className="flex items-center gap-3">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                              done
                                ? 'bg-[#2B211D] border-[#2B211D] text-[#FFFCF7]'
                                : 'border-[#D9BFA1] text-[#B8A18B]'
                            }`}
                          >
                            {done ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                          </div>
                          <div className="flex-1 flex items-center justify-between">
                            <span
                              className={`text-sm ${
                                active
                                  ? 'font-semibold text-[#2B211D]'
                                  : done
                                  ? 'text-[#57453A]'
                                  : 'text-[#9C8A7C]'
                              }`}
                            >
                              {ORDER_STATUS_LABEL[step]}
                            </span>
                            {active && (
                              <span className="text-[11px] text-[#634431]">Saat ini</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="text-[11px] text-[#6E5A4D] text-center">
                  Terakhir diperbarui {formatDateTime(statusDoc.updatedAt)}
                </p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
