import React, { useMemo, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { OrderDoc, OrderStatus, StaffRoleType } from '../../types';
import {
  ORDER_STATUS_COLOR,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
} from '../../lib/constants';
import { formatDateTime, formatIDR } from '../../lib/format';
import { updateOrderStatusAtomic } from '../../lib/firestoreService';

interface OrdersViewProps {
  orders: OrderDoc[];
  userRole: StaffRoleType;
  staffName: string;
  staffUid: string;
  onPrintReceipt: (order: OrderDoc) => void;
}

const STATUS_TABS: { id: 'all' | OrderStatus; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'pending', label: 'Menunggu' },
  { id: 'confirmed', label: 'Dikonfirmasi' },
  { id: 'preparing', label: 'Diproses' },
  { id: 'ready', label: 'Siap' },
  { id: 'completed', label: 'Selesai' },
  { id: 'cancelled', label: 'Dibatalkan' },
];

const NEXT_STATUS: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  pending: { next: 'confirmed', label: 'Konfirmasi' },
  confirmed: { next: 'preparing', label: 'Proses' },
  preparing: { next: 'ready', label: 'Siap Saji' },
  ready: { next: 'completed', label: 'Selesaikan' },
};

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  userRole,
  staffName,
  staffUid,
  onPrintReceipt,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [queryText, setQueryText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const canCancel = userRole === 'owner' || userRole === 'admin';

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const q = queryText.trim().toLowerCase();
      const matchQ =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.tableLabel.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, statusFilter, queryText]);

  const handleAdvanceStatus = async (order: OrderDoc, next: OrderStatus) => {
    setBusyId(order.id);
    setErrorMsg('');
    try {
      await updateOrderStatusAtomic({
        order,
        status: next,
        paymentStatus: next === 'completed' ? 'paid' : order.paymentStatus,
        cashierName: staffName,
        cashierUid: staffUid,
        releaseTable: next === 'completed',
      });
    } catch (err) {
      console.error(err);
      setErrorMsg('Gagal memperbarui status pesanan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkPaid = async (order: OrderDoc) => {
    setBusyId(order.id);
    setErrorMsg('');
    try {
      await updateOrderStatusAtomic({
        order,
        paymentStatus: 'paid',
        amountPaid: order.total,
        changeAmount: 0,
        cashierName: staffName,
        cashierUid: staffUid,
      });
    } catch (err) {
      console.error(err);
      setErrorMsg('Gagal menandai pembayaran lunas.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (order: OrderDoc) => {
    if (!canCancel) return;
    setBusyId(order.id);
    setErrorMsg('');
    try {
      await updateOrderStatusAtomic({
        order,
        status: 'cancelled',
        paymentStatus: order.paymentStatus === 'paid' ? 'refunded' : 'unpaid',
        cancelReason: `Dibatalkan oleh ${staffName}`,
        cashierName: staffName,
        cashierUid: staffUid,
        releaseTable: true,
      });
    } catch (err) {
      console.error(err);
      setErrorMsg('Gagal membatalkan pesanan.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                statusFilter === t.id
                  ? 'bg-[#2B211D] text-[#FFFCF7] border-[#2B211D]'
                  : 'bg-[#FFFCF7] text-[#57453A] border-[#E6DAC9] hover:bg-[#F5EBDD]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-[#8E7B6D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Cari no. order atau nama..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FFFCF7] border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431]"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="bg-[#F7E6E6] text-[#8E2A2A] px-4 py-2.5 text-xs">{errorMsg}</div>
      )}

      {filtered.length === 0 ? (
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] py-16 text-center text-sm text-[#6E5A4D]">
          Tidak ada pesanan pada filter ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((order) => {
            const action = NEXT_STATUS[order.status];
            const isTerminal = order.status === 'completed' || order.status === 'cancelled';

            return (
              <div
                key={order.id}
                className="border border-[#E6DAC9] bg-[#FFFCF7] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EFE5D7]">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-semibold text-[#2B211D] tabular-nums">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-[#6E5A4D]">
                          · {ORDER_TYPE_LABEL[order.orderType]}
                          {order.tableLabel ? ` (${order.tableLabel})` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E5A4D] mt-1">
                        {order.customerName}
                        {order.customerPhone ? ` · ${order.customerPhone}` : ''}
                      </p>
                      <p className="text-[11px] font-mono text-[#8E7B6D] mt-0.5 tabular-nums">
                        {formatDateTime(order.createdAt)} · {order.source.toUpperCase()}
                      </p>
                    </div>

                    <span
                      className={`px-2.5 py-1 text-[11px] font-medium shrink-0 ${ORDER_STATUS_COLOR[order.status]}`}
                    >
                      {ORDER_STATUS_LABEL[order.status]}
                    </span>
                  </div>

                  <div className="py-3 space-y-1.5">
                    {order.items.map((it, idx) => (
                      <div key={`${it.menuItemId}-${idx}`} className="flex justify-between text-xs">
                        <span className="text-[#2B211D]">
                          <span className="font-mono tabular-nums font-medium">{it.quantity}×</span>{' '}
                          {it.name}
                          {it.note && (
                            <span className="block text-[11px] italic text-[#6E5A4D] ml-5">
                              {it.note}
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[#57453A] tabular-nums shrink-0">
                          {formatIDR(it.price * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.notes && (
                    <p className="text-xs text-[#57453A] bg-[#F5EBDD]/50 px-3 py-2 mb-2">
                      Catatan: {order.notes}
                    </p>
                  )}
                  {order.deliveryAddress && (
                    <p className="text-xs text-[#57453A] bg-[#F5EBDD]/50 px-3 py-2 mb-2">
                      Alamat: {order.deliveryAddress}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EFE5D7] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#2B211D] tabular-nums">
                      {formatIDR(order.total)}
                    </p>
                    <p className="text-[11px] text-[#6E5A4D]">
                      {order.paymentMethod} ·{' '}
                      <span
                        className={
                          order.paymentStatus === 'paid'
                            ? 'text-[#1E6040] font-medium'
                            : 'text-[#8C5B1A]'
                        }
                      >
                        {order.paymentStatus === 'paid'
                          ? 'Lunas'
                          : order.paymentStatus === 'refunded'
                          ? 'Dikembalikan'
                          : 'Belum Dibayar'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPrintReceipt(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#DFD2C0] text-xs text-[#2B211D] hover:bg-[#F5EBDD] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Struk
                    </button>

                    {!isTerminal && order.paymentStatus !== 'paid' && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleMarkPaid(order)}
                        className="px-3 py-1.5 border border-[#1E6040] text-xs text-[#1E6040] hover:bg-[#E5F2EB] cursor-pointer disabled:opacity-50"
                      >
                        Tandai Lunas
                      </button>
                    )}

                    {action && !isTerminal && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleAdvanceStatus(order, action.next)}
                        className="px-3.5 py-1.5 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] cursor-pointer disabled:opacity-50"
                      >
                        {action.label}
                      </button>
                    )}

                    {canCancel && !isTerminal && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleCancel(order)}
                        className="px-3 py-1.5 text-xs text-[#8E2A2A] hover:bg-[#F7E6E6] cursor-pointer disabled:opacity-50"
                      >
                        Batalkan
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
