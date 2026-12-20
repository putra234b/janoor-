import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { OrderDoc } from '../../types';
import { formatDateTime, formatIDR, timestampToDate } from '../../lib/format';

interface CustomersViewProps {
  orders: OrderDoc[];
}

export const CustomersView: React.FC<CustomersViewProps> = ({ orders }) => {
  const [search, setSearch] = useState('');

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        phone: string;
        orderCount: number;
        totalSpent: number;
        lastOrder: Date;
      }
    >();

    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) => {
        const key = `${o.customerName.trim().toLowerCase()}::${o.customerPhone.trim()}`;
        const d = timestampToDate(o.createdAt);
        const existing = map.get(key);
        if (existing) {
          existing.orderCount += 1;
          existing.totalSpent += o.total;
          if (d > existing.lastOrder) existing.lastOrder = d;
        } else {
          map.set(key, {
            key,
            name: o.customerName,
            phone: o.customerPhone,
            orderCount: 1,
            totalSpent: o.total,
            lastOrder: d,
          });
        }
      });

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q))
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#6E5A4D]">
          Direktori pelanggan dirangkum otomatis dari transaksi pesanan nyata yang tersimpan di database.
        </p>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#8E7B6D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau nomor..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FFFCF7] border border-[#DFD2C0]"
          />
        </div>
      </div>

      <div className="border border-[#E6DAC9] bg-[#FFFCF7] overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#EFE5D7] text-left text-xs text-[#6E5A4D]">
              <th className="py-3 px-5 font-medium">Pelanggan</th>
              <th className="py-3 px-3 font-medium">Telepon / WhatsApp</th>
              <th className="py-3 px-3 font-medium text-right">Jumlah Pesanan</th>
              <th className="py-3 px-3 font-medium text-right">Total Belanja</th>
              <th className="py-3 px-5 font-medium text-right">Kunjungan Terakhir</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE5D7]">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-xs text-[#6E5A4D]">
                  Belum ada data pelanggan dari pesanan.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.key} className="hover:bg-[#F5EBDD]/30">
                  <td className="py-3 px-5 font-medium text-[#2B211D]">{c.name}</td>
                  <td className="py-3 px-3 font-mono text-xs text-[#57453A]">
                    {c.phone || '—'}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-right tabular-nums">
                    {c.orderCount}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs font-medium text-right tabular-nums text-[#2B211D]">
                    {formatIDR(c.totalSpent)}
                  </td>
                  <td className="py-3 px-5 font-mono text-xs text-right tabular-nums text-[#6E5A4D]">
                    {formatDateTime(c.lastOrder)}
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
