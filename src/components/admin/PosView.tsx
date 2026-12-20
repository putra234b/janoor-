import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, Trash2 } from 'lucide-react';
import {
  CafeTableDoc,
  CartEntry,
  CategoryDoc,
  MenuItemDoc,
  OrderDoc,
  OrderType,
  SiteSettingsDoc,
} from '../../types';
import { formatIDR } from '../../lib/format';
import { createOrderAtomic } from '../../lib/firestoreService';
import { SafeImage } from '../SafeImage';

interface PosViewProps {
  categories: CategoryDoc[];
  menuItems: MenuItemDoc[];
  tables: CafeTableDoc[];
  settings: SiteSettingsDoc;
  staffName: string;
  staffUid: string;
  onTransactionComplete: (order: OrderDoc) => void;
}

export const PosView: React.FC<PosViewProps> = ({
  categories,
  menuItems,
  tables,
  settings,
  staffName,
  staffUid,
  onTransactionComplete,
}) => {
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [tableId, setTableId] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [discountInput, setDiscountInput] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState(
    settings.enabledPayments[0] || 'Cash'
  );
  const [cashReceived, setCashReceived] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const visibleItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (!item.available) return false;
      const matchCat = catFilter === 'all' || item.categoryId === catFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [menuItems, catFilter, search]);

  const subtotal = useMemo(
    () => cart.reduce((s, e) => s + e.menuItem.price * e.quantity, 0),
    [cart]
  );
  const discount = settings.discountEnabled
    ? Math.min(subtotal, Math.max(0, Number(discountInput) || 0))
    : 0;
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round((taxable * (settings.taxPercent || 0)) / 100);
  const total = taxable + tax;
  const paidNum =
    paymentMethod.toLowerCase() === 'cash' && cashReceived.trim() !== ''
      ? Math.max(0, Number(cashReceived) || 0)
      : total;
  const changeAmount = Math.max(0, paidNum - total);

  const addItem = (item: MenuItemDoc) => {
    setCart((prev) => {
      const existing = prev.find((e) => e.key === item.id);
      if (existing) {
        return prev.map((e) =>
          e.key === item.id ? { ...e, quantity: Math.min(99, e.quantity + 1) } : e
        );
      }
      return [...prev, { key: item.id, menuItem: item, quantity: 1, note: '' }];
    });
    setFeedback(null);
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) => (e.key === key ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setFeedback({ type: 'err', text: 'Pilih minimal satu menu terlebih dahulu.' });
      return;
    }
    if (paymentMethod.toLowerCase() === 'cash' && paidNum < total) {
      setFeedback({ type: 'err', text: 'Nominal uang diterima kurang dari total tagihan.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const selectedTable = tables.find((t) => t.id === tableId);
      const items = cart.map((e) => ({
        menuItemId: e.menuItem.id,
        name: e.menuItem.name,
        price: e.menuItem.price,
        quantity: e.quantity,
        note: e.note,
      }));

      const { orderId, orderNumber } = await createOrderAtomic(
        {
          source: 'pos',
          orderType,
          paymentMethod,
          paymentStatus: 'paid',
          status: orderType === 'dine_in' ? 'confirmed' : 'completed',
          customerName: customerName.trim() || 'Walk-in Customer',
          customerPhone: '',
          deliveryAddress: '',
          tableId: orderType === 'dine_in' ? selectedTable?.id || '' : '',
          tableLabel: orderType === 'dine_in' ? selectedTable?.label || '' : '',
          notes: '',
          cashierName: staffName,
          cashierUid: staffUid,
          items,
          subtotal,
          discount,
          tax,
          deliveryFee: 0,
          total,
          amountPaid: paidNum,
          changeAmount,
        },
        orderType === 'dine_in' && Boolean(selectedTable?.id)
      );

      const createdOrder: OrderDoc = {
        id: orderId,
        orderNumber,
        source: 'pos',
        orderType,
        status: orderType === 'dine_in' ? 'confirmed' : 'completed',
        paymentStatus: 'paid',
        paymentMethod,
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: '',
        deliveryAddress: '',
        tableId: orderType === 'dine_in' ? selectedTable?.id || '' : '',
        tableLabel: orderType === 'dine_in' ? selectedTable?.label || '' : '',
        notes: '',
        cashierName: staffName,
        cashierUid: staffUid,
        items,
        subtotal,
        discount,
        tax,
        deliveryFee: 0,
        total,
        amountPaid: paidNum,
        changeAmount,
        cancelReason: '',
      };

      setCart([]);
      setDiscountInput('0');
      setCashReceived('');
      setTableId('');
      setCustomerName('Walk-in Customer');
      setFeedback({ type: 'ok', text: `Transaksi ${orderNumber} berhasil disimpan.` });
      onTransactionComplete(createdOrder);
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'err', text: 'Gagal menyimpan transaksi. Periksa akses akun kasir.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT: Product Catalog */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E7B6D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk di kasir..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#FFFCF7] border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431]"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border cursor-pointer ${
              catFilter === 'all'
                ? 'bg-[#2B211D] text-[#FFFCF7] border-[#2B211D]'
                : 'bg-[#FFFCF7] text-[#57453A] border-[#E6DAC9] hover:bg-[#F5EBDD]'
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCatFilter(cat.id)}
              className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border cursor-pointer ${
                catFilter === cat.id
                  ? 'bg-[#2B211D] text-[#FFFCF7] border-[#2B211D]'
                  : 'bg-[#FFFCF7] text-[#57453A] border-[#E6DAC9] hover:bg-[#F5EBDD]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {visibleItems.map((item) => {
            const inCart = cart.find((e) => e.key === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => addItem(item)}
                className={`text-left border bg-[#FFFCF7] transition-colors cursor-pointer flex flex-col overflow-hidden ${
                  inCart
                    ? 'border-[#2B211D] bg-[#F5EBDD]/40'
                    : 'border-[#E6DAC9] hover:border-[#634431]'
                }`}
              >
                <div className="aspect-[4/3] w-full bg-[#EFE5D7] overflow-hidden relative">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    fallbackLabel={item.name}
                    className="w-full h-full object-cover"
                  />
                  {inCart && (
                    <span className="absolute top-2 right-2 w-6 h-6 bg-[#2B211D] text-[#FFFCF7] font-mono text-xs flex items-center justify-center tabular-nums">
                      {inCart.quantity}
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-[#6E5A4D] truncate">{item.categoryName}</p>
                  <p className="text-sm font-medium text-[#2B211D] leading-snug line-clamp-1 mt-0.5">
                    {item.name}
                  </p>
                  <p className="font-mono text-xs text-[#634431] tabular-nums mt-1.5">
                    {formatIDR(item.price)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT: Active POS Transaction */}
      <div className="lg:col-span-5 xl:col-span-4 border border-[#E6DAC9] bg-[#FFFCF7] flex flex-col lg:sticky lg:top-20">
        <div className="px-5 py-4 border-b border-[#E6DAC9] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#2B211D]">Keranjang Kasir</h3>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs text-[#8E2A2A] hover:underline cursor-pointer"
            >
              Kosongkan
            </button>
          )}
        </div>

        <div className="p-5 space-y-4 border-b border-[#EFE5D7]">
          <div className="grid grid-cols-2 gap-2">
            {(['dine_in', 'take_away'] as OrderType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setOrderType(t)}
                className={`py-2 text-xs font-medium border cursor-pointer ${
                  orderType === t
                    ? 'bg-[#2B211D] text-[#FFFCF7] border-[#2B211D]'
                    : 'bg-[#FFFCF7] text-[#2B211D] border-[#DFD2C0]'
                }`}
              >
                {t === 'dine_in' ? 'Dine In' : 'Take Away'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama pelanggan"
              maxLength={100}
              className="px-3 py-2 text-xs bg-[#F5EBDD]/40 border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431]"
            />
            {orderType === 'dine_in' && (
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="px-3 py-2 text-xs bg-[#F5EBDD]/40 border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431]"
              >
                <option value="">Pilih Meja</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.status === 'occupied' ? 'Terisi' : 'Kosong'})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="px-5 py-3 max-h-[260px] overflow-y-auto divide-y divide-[#EFE5D7]">
          {cart.length === 0 ? (
            <p className="text-xs text-[#6E5A4D] text-center py-8">
              Klik menu di sebelah kiri untuk menambahkan ke transaksi.
            </p>
          ) : (
            cart.map((entry) => (
              <div key={entry.key} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#2B211D] truncate">
                    {entry.menuItem.name}
                  </p>
                  <p className="font-mono text-[11px] text-[#6E5A4D] tabular-nums">
                    {formatIDR(entry.menuItem.price)}
                  </p>
                </div>
                <div className="flex items-center border border-[#DFD2C0]">
                  <button
                    type="button"
                    onClick={() => updateQty(entry.key, -1)}
                    className="w-6 h-6 flex items-center justify-center hover:bg-[#F5EBDD] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-7 text-center font-mono text-xs tabular-nums">
                    {entry.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(entry.key, 1)}
                    className="w-6 h-6 flex items-center justify-center hover:bg-[#F5EBDD] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Hapus item"
                  onClick={() => setCart((p) => p.filter((e) => e.key !== entry.key))}
                  className="text-[#8E7B6D] hover:text-[#8E2A2A] cursor-pointer p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="p-5 border-t border-[#E6DAC9] bg-[#F5EBDD]/30 space-y-3">
          {settings.discountEnabled && (
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="pos-discount" className="text-xs text-[#57453A]">
                Diskon (Rp)
              </label>
              <input
                id="pos-discount"
                type="number"
                min={0}
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-32 px-2.5 py-1.5 text-right font-mono text-xs bg-[#FFFCF7] border border-[#DFD2C0] tabular-nums focus:outline-none focus:border-[#634431]"
              />
            </div>
          )}

          <div className="space-y-1 text-xs text-[#57453A] tabular-nums">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono">{formatIDR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#8E2A2A]">
                <span>Diskon</span>
                <span className="font-mono">-{formatIDR(discount)}</span>
              </div>
            )}
            {tax > 0 && (
              <div className="flex justify-between">
                <span>Pajak ({settings.taxPercent}%)</span>
                <span className="font-mono">{formatIDR(tax)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold text-[#2B211D] pt-2 border-t border-[#DFD2C0]">
              <span>Total</span>
              <span className="font-mono">{formatIDR(total)}</span>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#2B211D] mb-2">Metode Pembayaran</p>
            <div className="flex flex-wrap gap-1.5">
              {(settings.enabledPayments.length > 0 ? settings.enabledPayments : ['Cash', 'QRIS']).map(
                (pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`px-3 py-1.5 text-xs border cursor-pointer ${
                      paymentMethod === pm
                        ? 'bg-[#634431] text-[#FFFCF7] border-[#634431]'
                        : 'bg-[#FFFCF7] text-[#2B211D] border-[#DFD2C0]'
                    }`}
                  >
                    {pm}
                  </button>
                )
              )}
            </div>
          </div>

          {paymentMethod.toLowerCase() === 'cash' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="pos-cash" className="text-xs text-[#57453A]">
                  Uang Diterima
                </label>
                <input
                  id="pos-cash"
                  type="number"
                  min={0}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={String(total)}
                  className="w-36 px-2.5 py-1.5 text-right font-mono text-xs bg-[#FFFCF7] border border-[#DFD2C0] tabular-nums focus:outline-none focus:border-[#634431]"
                />
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#57453A]">Kembalian</span>
                <span className="font-mono font-medium text-[#1E6040] tabular-nums">
                  {formatIDR(changeAmount)}
                </span>
              </div>
            </div>
          )}

          {feedback && (
            <p
              className={`text-xs px-3 py-2 ${
                feedback.type === 'ok'
                  ? 'bg-[#E5F2EB] text-[#1E6040]'
                  : 'bg-[#F7E6E6] text-[#8E2A2A]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="button"
            disabled={submitting || cart.length === 0}
            onClick={handleCheckout}
            className="w-full py-3 bg-[#2B211D] text-[#FFFCF7] text-sm font-medium tracking-wide hover:bg-[#634431] disabled:opacity-40 transition-colors cursor-pointer"
          >
            {submitting ? 'Memproses...' : `Bayar & Simpan · ${formatIDR(total)}`}
          </button>
        </div>
      </div>
    </div>
  );
};
