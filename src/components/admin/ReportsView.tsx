import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { OrderDoc } from '../../types';
import {
  exportToCsv,
  formatDateTime,
  formatIDR,
  formatShortDate,
  timestampToDate,
} from '../../lib/format';
import { ORDER_STATUS_LABEL, ORDER_TYPE_LABEL } from '../../lib/constants';

interface ReportsViewProps {
  orders: OrderDoc[];
}

type RangeMode = 'daily' | 'weekly' | 'monthly';

export const ReportsView: React.FC<ReportsViewProps> = ({ orders }) => {
  const [range, setRange] = useState<RangeMode>('weekly');

  const report = useMemo(() => {
    const now = new Date();
    const start = new Date();
    if (range === 'daily') {
      start.setHours(0, 0, 0, 0);
    } else if (range === 'weekly') {
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setDate(now.getDate() - 29);
      start.setHours(0, 0, 0, 0);
    }

    const filtered = orders.filter((o) => {
      if (o.status === 'cancelled') return false;
      const d = timestampToDate(o.createdAt);
      return d >= start && (o.paymentStatus === 'paid' || o.status === 'completed');
    });

    const totalRevenue = filtered.reduce((s, o) => s + o.total, 0);
    const txCount = filtered.length;
    const avgOrder = txCount > 0 ? totalRevenue / txCount : 0;

    // Group revenue by day label
    const dayMap = new Map<string, number>();
    filtered.forEach((o) => {
      const label = formatShortDate(o.createdAt);
      dayMap.set(label, (dayMap.get(label) || 0) + o.total);
    });
    const chartData = Array.from(dayMap.entries()).map(([label, revenue]) => ({
      label,
      revenue,
    }));

    // Payment method split
    const payMap = new Map<string, { method: string; count: number; total: number }>();
    filtered.forEach((o) => {
      const cur = payMap.get(o.paymentMethod) || {
        method: o.paymentMethod,
        count: 0,
        total: 0,
      };
      cur.count += 1;
      cur.total += o.total;
      payMap.set(o.paymentMethod, cur);
    });

    // Top products
    const prodMap = new Map<string, { name: string; qty: number; total: number }>();
    filtered.forEach((o) => {
      o.items.forEach((it) => {
        const cur = prodMap.get(it.name) || { name: it.name, qty: 0, total: 0 };
        cur.qty += it.quantity;
        cur.total += it.price * it.quantity;
        prodMap.set(it.name, cur);
      });
    });

    return {
      filtered,
      totalRevenue,
      txCount,
      avgOrder,
      chartData,
      payments: Array.from(payMap.values()).sort((a, b) => b.total - a.total),
      topProducts: Array.from(prodMap.values()).sort((a, b) => b.qty - a.qty).slice(0, 10),
    };
  }, [orders, range]);

  const handleExport = () => {
    exportToCsv(
      `jannor-laporan-${range}.csv`,
      ['No. Transaksi', 'Tanggal', 'Pelanggan', 'Tipe', 'Metode Pembayaran', 'Status', 'Subtotal', 'Diskon', 'Pajak', 'Total'],
      report.filtered.map((o) => [
        o.orderNumber,
        formatDateTime(o.createdAt),
        o.customerName,
        ORDER_TYPE_LABEL[o.orderType],
        o.paymentMethod,
        ORDER_STATUS_LABEL[o.status],
        o.subtotal,
        o.discount,
        o.tax,
        o.total,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border border-[#DFD2C0] bg-[#FFFCF7] p-0.5">
          {(
            [
              { id: 'daily', label: 'Harian' },
              { id: 'weekly', label: '7 Hari' },
              { id: 'monthly', label: '30 Hari' },
            ] as { id: RangeMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                range === opt.id ? 'bg-[#2B211D] text-[#FFFCF7]' : 'text-[#57453A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={report.filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] disabled:opacity-40 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Ekspor CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Total Penjualan</p>
          <p className="font-mono text-2xl font-semibold text-[#2B211D] tabular-nums mt-2">
            {formatIDR(report.totalRevenue)}
          </p>
        </div>
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Total Transaksi Lunas</p>
          <p className="font-mono text-2xl font-semibold text-[#2B211D] tabular-nums mt-2">
            {report.txCount}
          </p>
        </div>
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Rata-rata Nilai Transaksi</p>
          <p className="font-mono text-2xl font-semibold text-[#634431] tabular-nums mt-2">
            {formatIDR(report.avgOrder)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <h3 className="text-sm font-semibold text-[#2B211D] mb-4">Pendapatan per Hari</h3>
          {report.chartData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-xs text-[#6E5A4D]">
              Belum ada data transaksi lunas pada rentang waktu ini.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE5D7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#6E5A4D', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: '#6E5A4D', fontSize: 11 }}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatIDR(Number(value)), 'Penjualan']}
                    contentStyle={{
                      backgroundColor: '#2B211D',
                      border: 'none',
                      color: '#FFFCF7',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenue" fill="#634431" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <h3 className="text-sm font-semibold text-[#2B211D] mb-4">Metode Pembayaran</h3>
          {report.payments.length === 0 ? (
            <p className="text-xs text-[#6E5A4D] py-8 text-center">Belum ada transaksi.</p>
          ) : (
            <div className="divide-y divide-[#EFE5D7]">
              {report.payments.map((pm) => (
                <div key={pm.method} className="py-3 first:pt-0 flex justify-between items-center">
                  <div>
                    <p className="text-sm text-[#2B211D]">{pm.method}</p>
                    <p className="text-xs text-[#6E5A4D] tabular-nums">{pm.count} transaksi</p>
                  </div>
                  <span className="font-mono text-xs font-medium text-[#2B211D] tabular-nums">
                    {formatIDR(pm.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border border-[#E6DAC9] bg-[#FFFCF7] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#E6DAC9]">
          <h3 className="text-sm font-semibold text-[#2B211D]">Menu Paling Laris</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#EFE5D7] text-left text-xs text-[#6E5A4D]">
              <th className="py-2.5 px-5 font-medium">Menu</th>
              <th className="py-2.5 px-3 font-medium text-right">Kuantitas</th>
              <th className="py-2.5 px-5 font-medium text-right">Pendapatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE5D7]">
            {report.topProducts.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-xs text-[#6E5A4D]">
                  Belum ada data penjualan produk.
                </td>
              </tr>
            ) : (
              report.topProducts.map((p) => (
                <tr key={p.name}>
                  <td className="py-2.5 px-5 text-[#2B211D]">{p.name}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-right tabular-nums">{p.qty}</td>
                  <td className="py-2.5 px-5 font-mono text-xs font-medium text-right tabular-nums">
                    {formatIDR(p.total)}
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
