import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, X } from 'lucide-react';
import { MenuItemDoc } from '../types';
import { formatIDR } from '../lib/format';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  item: MenuItemDoc | null;
  onClose: () => void;
  onAddToCart: (item: MenuItemDoc, quantity: number, note: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  item,
  onClose,
  onAddToCart,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (item) {
      setQuantity(1);
      setNote('');
    }
  }, [item]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (item) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#2B211D]/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl bg-[#FFFCF7] border border-[#E6DAC9] grid grid-cols-1 md:grid-cols-2 overflow-hidden max-h-[90vh]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail menu"
              className="absolute top-4 right-4 z-20 w-9 h-9 bg-[#FFFCF7]/90 border border-[#E6DAC9] flex items-center justify-center text-[#2B211D] hover:bg-[#2B211D] hover:text-[#FFFCF7] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-[#EFE5D7] overflow-hidden">
              <SafeImage
                src={item.imageUrl}
                alt={item.name}
                fallbackLabel={item.name}
                fallbackSubtitle={item.categoryName}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#6E5A4D] tracking-wide mb-3">
                  <span>{item.categoryName}</span>
                  {item.isSignature && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#634431] font-medium">Signature</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{item.available ? 'Tersedia' : 'Habis'}</span>
                </div>

                <h2 className="font-editorial text-3xl sm:text-4xl text-[#2B211D] leading-tight mb-2">
                  {item.name}
                </h2>
                <p className="font-mono text-lg text-[#634431] tabular-nums mb-5">
                  {formatIDR(item.price)}
                </p>

                <p className="text-sm text-[#57453A] leading-relaxed mb-6">
                  {item.description || 'Deskripsi belum dilengkapi oleh pengelola.'}
                </p>

                <div className="mb-6">
                  <label
                    htmlFor="item-note-input"
                    className="block text-xs font-medium text-[#2B211D] mb-2"
                  >
                    Catatan Pesanan (opsional)
                  </label>
                  <textarea
                    id="item-note-input"
                    rows={2}
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: less sugar, es terpisah, tanpa daun bawang..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F5EBDD]/45 border border-[#DFD2C0] text-[#2B211D] placeholder:text-[#8E7B6D] focus:outline-none focus:border-[#634431] resize-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E6DAC9] flex items-center gap-3">
                <div className="flex items-center border border-[#D9BFA1] bg-[#FFFCF7]">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center text-[#2B211D] hover:bg-[#F5EBDD] transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Tambah jumlah"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    className="w-10 h-11 flex items-center justify-center text-[#2B211D] hover:bg-[#F5EBDD] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!item.available}
                  onClick={() => {
                    onAddToCart(item, quantity, note.trim());
                    onClose();
                  }}
                  className="flex-1 h-11 bg-[#2B211D] text-[#FFFCF7] text-sm font-medium tracking-wide hover:bg-[#634431] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer px-4 whitespace-nowrap"
                >
                  {item.available
                    ? `Tambah · ${formatIDR(item.price * quantity)}`
                    : 'Sedang Tidak Tersedia'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
