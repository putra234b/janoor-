import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, Receipt, ShoppingBag } from 'lucide-react';
import { MenuItemDoc, OrderDoc } from '../../types';
import { ORDER_STATUS_COLOR, ORDER_STATUS_LABEL } from '../../lib/constants';
import { formatDateTime, formatIDR, isSameDay, timestampToDate } from '../../lib/format';

interface OverviewViewProps {
  orders: OrderDoc[];
  menuItems: MenuItemDoc[];
  isEmptyDb: boolean;
  canSeed: boolean;
  seeding: boolean;
  onSeed: () => void;
  onNavigate: (tab: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  orders,
  isEmptyDb,
  canSeed,
  seeding,
  onSeed,
  onNavigate,
}) => {
  const stats = useMemo(() => {
    const today = new Date();
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const todayOrders = activeOrders.filter((o) =>
      isSameDay(timestampToDate(o.createdAt), today)
    );
    const todayPaidSales = todayOrders
      .filter((o) => o.paymentStatus === 'paid' || o.status === 'completed')
      .reduce((sum, o) => sum + o.total, 0);

    const incoming = orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length;
    const processing = orders.filter((o) => o.status === 'preparing' || o.status === 'ready').length;
    const completed = orders.filter((o) => o.status === 'completed').length;

    // Last 7 days revenue series
    const chartMap = new Map<string, { label: string; revenue: number; count: number }>();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      const label = new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
      }).format(d);
      chartMap.set(key, { label, revenue: 0, count: 0 });
    }

    activeOrders.forEach((o) => {
      const d = timestampToDate(o.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      const bucket = chartMap.get(key);
      if (bucket && (o.paymentStatus === 'paid' || o.status === 'completed')) {
        bucket.revenue += o.total;
        bucket.count += 1;
      }
    });

    // Top-selling menu items from real orders
    const itemTotals = new Map<string, { name: string; qty: number; revenue: number }>();
    activeOrders.forEach((o) => {
      o.items.forEach((it) => {
        const cur = itemTotals.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
        cur.qty += it.quantity;
        cur.revenue += it.price * it.quantity;
        itemTotals.set(it.name, cur);
      });
    });

    const topItems = Array.from(itemTotals.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return {
      todayPaidSales,
      todayTxCount: todayOrders.length,
      incoming,
      processing,
      completed,
      chartData: Array.from(chartMap.values()),
      topItems,
    };
  }, [orders]);

  const recentOrders = orders.slice(0, 6);

  return (
    <div className="space-y-6">
      {isEmptyDb && canSeed && (
        <div className="border border-[#D9BFA1] bg-[#F5EBDD]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#634431] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-[#2B211D]">
                Database Katalog Masih Kosong
              </h3>
              <p className="text-xs text-[#57453A] mt-0.5">
                Muat 7 kategori JANNOR, 6 menu unggulan awal, 6 meja, galeri, dan pengaturan dasar ke Firestore dalam satu klik.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeed}
            className="px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {seeding ? 'Memuat...' : 'Muat Katalog Awal'}
          </button>
        </div>
      )}

      {/* Primary KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Penjualan Hari Ini</p>
          <p className="font-mono text-xl font-semibold text-[#2B211D] tabular-nums mt-2">
            {formatIDR(stats.todayPaidSales)}
          </p>
        </div>
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Transaksi Hari Ini</p>
          <p className="font-mono text-xl font-semibold text-[#2B211D] tabular-nums mt-2">
            {stats.todayTxCount}
          </p>
        </div>
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Pesanan Masuk</p>
          <p className="font-mono text-xl font-semibold text-[#8C5B1A] tabular-nums mt-2">
            {stats.incoming}
          </p>
        </div>
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Sedang Diproses</p>
          <p className="font-mono text-xl font-semibold text-[#634431] tabular-nums mt-2">
            {stats.processing}
          </p>
        </div>
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <p className="text-xs text-[#6E5A4D]">Pesanan Selesai</p>
          <p className="font-mono text-xl font-semibold text-[#1E6040] tabular-nums mt-2">
            {stats.completed}
          </p>
        </div>
      </div>

      {/* Revenue Chart + Top Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 border border-[#E6DAC9] bg-[#FFFCF7] p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-[#2B211D]">
                Grafik Penjualan 7 Hari Terakhir
              </h3>
              <p className="text-xs text-[#6E5A4D] mt-0.5">
                Dihitung langsung dari transaksi lunas dan selesai.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs text-[#634431] hover:text-[#2B211D] cursor-pointer"
            >
              Lihat Laporan
            </button>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="jannorRevFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#634431" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#634431" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE5D7" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6E5A4D', fontSize: 11 }}
                  axisLine={{ stroke: '#E6DAC9' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6E5A4D', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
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
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#634431"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#jannorRevFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 border border-[#E6DAC9] bg-[#FFFCF7] p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#2B211D]">Produk Terlaris</h3>
            <p className="text-xs text-[#6E5A4D] mt-0.5">Berdasarkan kuantitas terjual.</p>
          </div>

          {stats.topItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <ShoppingBag className="w-6 h-6 text-[#C8B29A] mb-2" />
              <p className="text-xs text-[#6E5A4D]">Belum ada transaksi tercatat.</p>
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="mt-3 px-3.5 py-1.5 bg-[#2B211D] text-[#FFFCF7] text-xs cursor-pointer"
              >
                Buka Kasir / POS
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE5D7]">
              {stats.topItems.map((item, idx) => (
                <div key={item.name} className="py-3 first:pt-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-[#2B211D] truncate">
                      <span className="font-mono text-xs text-[#8E7B6D] mr-2 tabular-nums">
                        {idx + 1}.
                      </span>
                      {item.name}
                    </p>
                    <p className="text-xs text-[#6E5A4D] font-mono tabular-nums mt-0.5">
                      {formatIDR(item.revenue)}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-medium text-[#634431] tabular-nums shrink-0">
                    {item.qty} terjual
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="border border-[#E6DAC9] bg-[#FFFCF7]">
        <div className="px-5 py-4 border-b border-[#E6DAC9] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#2B211D]">Aktivitas Terbaru</h3>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="text-xs text-[#634431] hover:text-[#2B211D] cursor-pointer"
          >
            Kelola Pesanan
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt className="w-6 h-6 text-[#C8B29A] mx-auto mb-2" />
            <p className="text-sm text-[#6E5A4D]">Belum ada pesanan masuk maupun transaksi kasir.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EFE5D7] text-left text-xs text-[#6E5A4D]">
                  <th className="py-2.5 px-5 font-medium">No. Order</th>
                  <th className="py-2.5 px-3 font-medium">Pelanggan</th>
                  <th className="py-2.5 px-3 font-medium">Sumber</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium">Waktu</th>
                  <th className="py-2.5 px-5 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE5D7]">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F5EBDD]/30">
                    <td className="py-3 px-5 font-mono text-xs tabular-nums text-[#2B211D]">
                      {o.orderNumber}
                    </td>
                    <td className="py-3 px-3 text-[#2B211D]">
                      {o.customerName}
                      {o.tableLabel ? ` · ${o.tableLabel}` : ''}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#6E5A4D] uppercase tracking-wide">
                      {o.source}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-medium ${ORDER_STATUS_COLOR[o.status]}`}
                      >
                        {ORDER_STATUS_LABEL[o.status]}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#6E5A4D] font-mono tabular-nums">
                      {formatDateTime(o.createdAt)}
                    </td>
                    <td className="py-3 px-5 font-mono text-xs font-medium text-right tabular-nums text-[#2B211D]">
                      {formatIDR(o.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
