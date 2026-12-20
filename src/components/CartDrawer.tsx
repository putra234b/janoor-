import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  CafeTableDoc,
  CartEntry,
  OrderType,
  SiteSettingsDoc,
} from '../types';
import { formatIDR } from '../lib/format';
import { createOrderAtomic } from '../lib/firestoreService';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartEntry[];
  tables: CafeTableDoc[];
  detectedTableCode: string;
  settings: SiteSettingsDoc;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onOrderCreated: (orderId: string, orderNumber: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  tables,
  detectedTableCode,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [orderType, setOrderType] = useState<OrderType>(
    detectedTableCode ? 'dine_in' : 'dine_in'
  );
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastOrder, setLastOrder] = useState<{ id: string; number: string } | null>(null);

  const detectedTable = useMemo(
    () =>
      tables.find(
        (t) => t.code.toLowerCase() === detectedTableCode.toLowerCase()
      ),
    [tables, detectedTableCode]
  );

  const activeTable = useMemo(() => {
    if (selectedTableId) return tables.find((t) => t.id === selectedTableId);
    return detectedTable;
  }, [selectedTableId, tables, detectedTable]);

  const subtotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.menuItem.price * entry.quantity, 0),
    [cart]
  );
  const deliveryFee =
    orderType === 'delivery' && settings.deliveryEnabled ? settings.deliveryFee : 0;
  const tax = Math.round((subtotal * (settings.taxPercent || 0)) / 100);
  const total = subtotal + deliveryFee + tax;

  const handleClose = () => {
    if (step === 'done') setStep('cart');
    setErrorMsg('');
    onClose();
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) {
      setErrorMsg('Keranjang masih kosong.');
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg('Mohon masukkan nama Anda.');
      return;
    }
    if (orderType === 'delivery' && !customerPhone.trim()) {
      setErrorMsg('Mohon masukkan nomor telepon untuk pengantaran.');
      return;
    }
    if (orderType === 'delivery' && !deliveryAddress.trim()) {
      setErrorMsg('Mohon masukkan alamat pengantaran.');
      return;
    }

    setSubmitting(true);
    try {
      const tableLabel =
        orderType === 'dine_in'
          ? activeTable?.label || (detectedTableCode ? `Meja ${detectedTableCode}` : '')
          : '';
      const tableId = orderType === 'dine_in' ? activeTable?.id || '' : '';

      const res = await createOrderAtomic(
        {
          source: 'online',
          orderType,
          paymentMethod: settings.enabledPayments[0] || 'Cash',
          paymentStatus: 'unpaid',
          status: 'pending',
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : '',
          tableId,
          tableLabel,
          notes: orderNotes.trim(),
          cashierName: '',
          cashierUid: '',
          items: cart.map((entry) => ({
            menuItemId: entry.menuItem.id,
            name: entry.menuItem.name,
            price: entry.menuItem.price,
            quantity: entry.quantity,
            note: entry.note,
          })),
          subtotal,
          discount: 0,
          tax,
          deliveryFee,
          total,
          amountPaid: 0,
          changeAmount: 0,
        },
        false
      );

      setLastOrder({ id: res.orderId, number: res.orderNumber });
      onClearCart();
      setStep('done');
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setOrderNotes('');
      onOrderCreated(res.orderId, res.orderNumber);
    } catch (err) {
      console.error(err);
      setErrorMsg('Gagal mengirim pesanan. Pastikan koneksi internet aktif dan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang Pesanan"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#2B211D]/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#FFFCF7] border-l border-[#E6DAC9] h-full flex flex-col"
          >
            <div className="px-6 py-5 border-b border-[#E6DAC9] flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl text-[#2B211D]">
                  {step === 'cart'
                    ? 'Keranjang Pesanan'
                    : step === 'checkout'
                    ? 'Detail Pemesanan'
                    : 'Pesanan Diterima'}
                </h2>
                {step === 'cart' && (
                  <p className="text-xs text-[#6E5A4D] mt-0.5 tabular-nums">
                    {cart.reduce((s, e) => s + e.quantity, 0)} item dipilih
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup keranjang"
                className="w-9 h-9 flex items-center justify-center border border-[#E6DAC9] text-[#2B211D] hover:bg-[#F5EBDD] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {step === 'done' && lastOrder ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8">
                  <div className="w-12 h-12 rounded-full bg-[#E5F2EB] text-[#1E6040] flex items-center justify-center mb-5">
                    <Check className="w-6 h-6" />
                  </div>
                  <p className="text-xs tracking-wide text-[#6E5A4D] mb-2">
                    Nomor Pesanan Anda
                  </p>
                  <p className="font-mono text-2xl font-medium text-[#2B211D] tabular-nums mb-4">
                    {lastOrder.number}
                  </p>
                  <p className="text-sm text-[#57453A] max-w-xs leading-relaxed mb-8">
                    Pesanan telah masuk ke dapur dan kasir JANNOR. Silakan pantau status penyajian secara langsung.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-3 bg-[#2B211D] text-[#FFFCF7] text-sm font-medium hover:bg-[#634431] transition-colors cursor-pointer"
                  >
                    Lihat Status Pesanan
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <ShoppingBag className="w-8 h-8 text-[#B8A18B] stroke-[1.25] mb-4" />
                  <p className="font-editorial italic text-2xl text-[#2B211D] mb-2">
                    Belum ada pilihan menu
                  </p>
                  <p className="text-sm text-[#6E5A4D] max-w-xs">
                    Pilih specialty coffee, signature beverages, atau sajian dapur kami dari katalog menu.
                  </p>
                </div>
              ) : step === 'cart' ? (
                <div className="divide-y divide-[#EFE5D7]">
                  {cart.map((entry) => (
                    <div key={entry.key} className="py-4 first:pt-0 flex gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium text-[#2B211D]">
                            {entry.menuItem.name}
                          </h3>
                          <button
                            type="button"
                            aria-label={`Hapus ${entry.menuItem.name}`}
                            onClick={() => onRemoveItem(entry.key)}
                            className="text-[#8E7B6D] hover:text-[#8E2A2A] transition-colors cursor-pointer p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="font-mono text-xs text-[#634431] mt-1 tabular-nums">
                          {formatIDR(entry.menuItem.price)}
                        </p>
                        {entry.note && (
                          <p className="text-xs text-[#6E5A4D] italic mt-1">
                            Catatan: {entry.note}
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center border border-[#DFD2C0]">
                            <button
                              type="button"
                              aria-label="Kurangi"
                              onClick={() => onUpdateQty(entry.key, -1)}
                              className="w-7 h-7 flex items-center justify-center text-[#2B211D] hover:bg-[#F5EBDD] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs tabular-nums">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Tambah"
                              onClick={() => onUpdateQty(entry.key, 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#2B211D] hover:bg-[#F5EBDD] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-medium text-[#2B211D] tabular-nums">
                            {formatIDR(entry.menuItem.price * entry.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-5">
                  <div>
                    <label className="block text-xs font-medium text-[#2B211D] mb-2">
                      Metode Pemesanan
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'dine_in', label: 'Dine In', enabled: true },
                          { id: 'take_away', label: 'Take Away', enabled: true },
                          {
                            id: 'delivery',
                            label: 'Delivery',
                            enabled: settings.deliveryEnabled,
                          },
                        ] as { id: OrderType; label: string; enabled: boolean }[]
                      )
                        .filter((opt) => opt.enabled)
                        .map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOrderType(opt.id)}
                            className={`py-2.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                              orderType === opt.id
                                ? 'bg-[#2B211D] text-[#FFFCF7] border-[#2B211D]'
                                : 'bg-[#FFFCF7] text-[#2B211D] border-[#DFD2C0] hover:bg-[#F5EBDD]/60'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                    </div>
                    {!settings.deliveryEnabled && (
                      <p className="text-[11px] text-[#6E5A4D] mt-1.5">
                        Layanan Delivery saat ini belum diaktifkan.
                      </p>
                    )}
                  </div>

                  {orderType === 'dine_in' && tables.length > 0 && (
                    <div>
                      <label
                        htmlFor="table-select"
                        className="block text-xs font-medium text-[#2B211D] mb-1.5"
                      >
                        Nomor Meja
                      </label>
                      <select
                        id="table-select"
                        value={selectedTableId || detectedTable?.id || ''}
                        onChange={(e) => setSelectedTableId(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431]"
                      >
                        <option value="">Pilih meja (opsional)</option>
                        {tables.map((tbl) => (
                          <option key={tbl.id} value={tbl.id}>
                            {tbl.label} ({tbl.code}) · {tbl.area || 'Umum'}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="cust-name"
                      className="block text-xs font-medium text-[#2B211D] mb-1.5"
                    >
                      Nama Lengkap <span className="text-[#8E2A2A]">*</span>
                    </label>
                    <input
                      id="cust-name"
                      type="text"
                      required
                      maxLength={100}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Masukkan nama pemesan"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cust-phone"
                      className="block text-xs font-medium text-[#2B211D] mb-1.5"
                    >
                      Nomor WhatsApp / Telepon{' '}
                      {orderType === 'delivery' && <span className="text-[#8E2A2A]">*</span>}
                    </label>
                    <input
                      id="cust-phone"
                      type="tel"
                      maxLength={32}
                      required={orderType === 'delivery'}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Contoh: 08xxxxxxxxxx"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431]"
                    />
                  </div>

                  {orderType === 'delivery' && (
                    <div>
                      <label
                        htmlFor="cust-address"
                        className="block text-xs font-medium text-[#2B211D] mb-1.5"
                      >
                        Alamat Pengantaran <span className="text-[#8E2A2A]">*</span>
                      </label>
                      <textarea
                        id="cust-address"
                        rows={2}
                        required
                        maxLength={300}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Tuliskan alamat lengkap dan patokan"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431] resize-none"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="order-notes"
                      className="block text-xs font-medium text-[#2B211D] mb-1.5"
                    >
                      Catatan Tambahan (opsional)
                    </label>
                    <textarea
                      id="order-notes"
                      rows={2}
                      maxLength={400}
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Catatan khusus untuk pesanan Anda..."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0] text-[#2B211D] focus:outline-none focus:border-[#634431] resize-none"
                    />
                  </div>

                  <p className="text-xs text-[#6E5A4D] bg-[#F5EBDD]/50 border border-[#E6DAC9] px-3.5 py-2.5">
                    Pembayaran diselesaikan di kasir atau sesuai instruksi setelah pesanan dikonfirmasi. Tidak perlu membuat akun.
                  </p>

                  {errorMsg && (
                    <p className="text-xs text-[#8E2A2A] bg-[#F7E6E6] px-3.5 py-2.5">
                      {errorMsg}
                    </p>
                  )}
                </form>
              )}
            </div>

            {step !== 'done' && cart.length > 0 && (
              <div className="px-6 py-5 border-t border-[#E6DAC9] bg-[#F5EBDD]/30 space-y-3">
                <div className="space-y-1.5 text-xs text-[#57453A]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatIDR(subtotal)}</span>
                  </div>
                  {tax > 0 && (
                    <div className="flex justify-between">
                      <span>Pajak ({settings.taxPercent}%)</span>
                      <span className="font-mono tabular-nums">{formatIDR(tax)}</span>
                    </div>
                  )}
                  {deliveryFee > 0 && (
                    <div className="flex justify-between">
                      <span>Ongkos Kirim</span>
                      <span className="font-mono tabular-nums">{formatIDR(deliveryFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-[#DFD2C0] text-sm font-semibold text-[#2B211D]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">{formatIDR(total)}</span>
                  </div>
                </div>

                {step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full py-3 bg-[#2B211D] text-[#FFFCF7] text-sm font-medium tracking-wide hover:bg-[#634431] transition-colors cursor-pointer"
                  >
                    Lanjut ke Checkout
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStep('cart')}
                      className="px-4 py-3 border border-[#DFD2C0] text-sm text-[#2B211D] hover:bg-[#F5EBDD] transition-colors cursor-pointer"
                    >
                      Kembali
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={submitting}
                      className="flex-1 py-3 bg-[#2B211D] text-[#FFFCF7] text-sm font-medium tracking-wide hover:bg-[#634431] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {submitting ? 'Mengirim Pesanan...' : 'Konfirmasi Pesanan'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
