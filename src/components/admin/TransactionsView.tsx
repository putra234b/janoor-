import React, { useMemo, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { OrderDoc, StaffRoleType } from '../../types';
import { ORDER_STATUS_COLOR, ORDER_STATUS_LABEL } from '../../lib/constants';
import { formatDateTime, formatIDR } from '../../lib/format';
import { updateOrderStatusAtomic } from '../../lib/firestoreService';

interface TransactionsViewProps {
  orders: OrderDoc[];
  userRole: StaffRoleType;
  staffName: string;
  staffUid: string;
  onPrintReceipt: (order: OrderDoc) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  orders,
  userRole,
  staffName,
  staffUid,
  onPrintReceipt,
}) => {
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const canVoid = userRole === 'owner' || userRole === 'admin';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter(
      (o) =>
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.paymentMethod.toLowerCase().includes(q)
    );
  }, [orders, search]);

  const handleVoid = async (order: OrderDoc) => {
    if (!canVoid) return;
    setBusyId(order.id);
    try {
      await updateOrderStatusAtomic({
        order,
        status: 'cancelled',
        paymentStatus: order.paymentStatus === 'paid' ? 'refunded' : 'unpaid',
        cancelReason: `Transaksi dibatalkan oleh ${staffName}`,
        cashierName: staffName,
        cashierUid: staffUid,
        releaseTable: true,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#6E5A4D]">
          Riwayat transaksi permanen. Pembatalan transaksi berstatus lunas memerlukan otorisasi Admin/Owner.
        </p>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#8E7B6D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor atau metode..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FFFCF7] border border-[#DFD2C0]"
          />
        </div>
      </div>

      <div className="border border-[#E6DAC9] bg-[#FFFCF7] overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#EFE5D7] text-left text-xs text-[#6E5A4D]">
              <th className="py-3 px-4 font-medium">No. Transaksi</th>
              <th className="py-3 px-3 font-medium">Tanggal</th>
              <th className="py-3 px-3 font-medium">Pelanggan</th>
              <th className="py-3 px-3 font-medium">Metode</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-3 font-medium text-right">Total</th>
              <th className="py-3 px-4 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE5D7]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-xs text-[#6E5A4D]">
                  Belum ada riwayat transaksi.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#F5EBDD]/30">
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#2B211D]">
                    {o.orderNumber}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#6E5A4D]">
                    {formatDateTime(o.createdAt)}
                  </td>
                  <td className="py-3 px-3 text-xs text-[#2B211D]">{o.customerName}</td>
                  <td className="py-3 px-3 text-xs text-[#57453A]">
                    {o.paymentMethod} ·{' '}
                    {o.paymentStatus === 'paid'
                      ? 'Lunas'
                      : o.paymentStatus === 'refunded'
                      ? 'Refund'
                      : 'Unpaid'}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 text-[11px] font-medium ${ORDER_STATUS_COLOR[o.status]}`}>
                      {ORDER_STATUS_LABEL[o.status]}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono text-xs font-medium text-right tabular-nums">
                    {formatIDR(o.total)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => onPrintReceipt(o)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#DFD2C0] text-xs hover:bg-[#F5EBDD] cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      Struk
                    </button>
                    {canVoid && o.status !== 'cancelled' && (
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => handleVoid(o)}
                        className="text-xs text-[#8E2A2A] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        Void
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
