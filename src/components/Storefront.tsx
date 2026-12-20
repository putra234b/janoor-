import React, { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Instagram,
  Mail,
  MapPin,
  Menu as MenuIcon,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  CafeTableDoc,
  CartEntry,
  CategoryDoc,
  GalleryItemDoc,
  MenuItemDoc,
  SiteSettingsDoc,
} from '../types';
import { JANNOR_ASSETS } from '../lib/constants';
import { formatIDR } from '../lib/format';
import { BrandMark } from './BrandMark';
import { SafeImage } from './SafeImage';
import { ProductDetailModal } from './ProductDetailModal';
import { CartDrawer } from './CartDrawer';
import { OrderTrackerModal } from './OrderTrackerModal';

interface StorefrontProps {
  settings: SiteSettingsDoc;
  categories: CategoryDoc[];
  menuItems: MenuItemDoc[];
  tables: CafeTableDoc[];
  gallery: GalleryItemDoc[];
  detectedTableCode: string;
  isPreviewCatalog: boolean;
  onOpenAdmin: () => void;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export const Storefront: React.FC<StorefrontProps> = ({
  settings,
  categories,
  menuItems,
  tables,
  gallery,
  detectedTableCode,
  isPreviewCatalog,
  onOpenAdmin,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItemDoc | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(() =>
    localStorage.getItem('jannor_last_order_id')
  );
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [justOrdered, setJustOrdered] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);

  const totalCartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const signatureItems = useMemo(() => {
    const flagged = menuItems.filter((item) => item.isSignature);
    return flagged.length > 0 ? flagged.slice(0, 6) : menuItems.slice(0, 6);
  }, [menuItems]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      const matchCat =
        activeCategoryId === 'all' || item.categoryId === activeCategoryId;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [menuItems, activeCategoryId, searchQuery]);

  const detectedTableLabel = useMemo(() => {
    if (!detectedTableCode) return '';
    const match = tables.find(
      (t) => t.code.toLowerCase() === detectedTableCode.toLowerCase()
    );
    return match ? `${match.label} (${match.code})` : `Meja ${detectedTableCode}`;
  }, [detectedTableCode, tables]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2200);
  };

  const handleAddToCart = (item: MenuItemDoc, quantity = 1, note = '') => {
    const key = `${item.id}::${note}`;
    setCart((prev) => {
      const existing = prev.find((e) => e.key === key);
      if (existing) {
        return prev.map((e) =>
          e.key === key ? { ...e, quantity: Math.min(99, e.quantity + quantity) } : e
        );
      }
      return [...prev, { key, menuItem: item, quantity, note }];
    });
    showToast(`${item.name} ditambahkan ke pesanan`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) => (e.key === key ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((e) => e.key !== key));
  };

  const hasContactDetails =
    settings.address ||
    settings.phone ||
    settings.whatsapp ||
    settings.email ||
    settings.instagram ||
    settings.openingHours;

  return (
    <div className="min-h-screen bg-[#FFFCF7] text-[#2B211D]">
      {/* Slim QR table detection indicator when customer scans a table QR */}
      {detectedTableCode && (
        <div className="bg-[#2B211D] text-[#F5EBDD] text-xs py-2 px-4 text-center tracking-wide">
          Pemesanan Dine In terdeteksi untuk <span className="font-medium text-[#FFFCF7]">{detectedTableLabel}</span>
        </div>
      )}

      {/* Top Bar — Strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-[#FFFCF7]/95 backdrop-blur-sm border-b border-[#E6DAC9]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#hero"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#634431]"
          >
            <BrandMark
              brandName={settings.brandName}
              logoUrl={settings.logoUrl}
              className="text-2xl"
            />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#57453A]">
            <a href="#story" className="hover:text-[#2B211D] transition-colors whitespace-nowrap shrink-0">
              Cerita
            </a>
            <a href="#signature" className="hover:text-[#2B211D] transition-colors whitespace-nowrap shrink-0">
              Signature
            </a>
            <a href="#menu" className="hover:text-[#2B211D] transition-colors whitespace-nowrap shrink-0">
              Menu
            </a>
            <a href="#gallery" className="hover:text-[#2B211D] transition-colors whitespace-nowrap shrink-0">
              Galeri
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#2B211D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium tracking-wide hover:bg-[#634431] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Pesanan{totalCartCount > 0 ? ` (${totalCartCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              aria-label="Menu navigasi"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-9 h-9 flex items-center justify-center border border-[#E6DAC9] text-[#2B211D] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#E6DAC9] bg-[#FFFCF7] px-5 py-4 flex flex-col gap-3 text-sm text-[#2B211D]">
            <a href="#story" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
              Cerita
            </a>
            <a href="#signature" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
              Signature
            </a>
            <a href="#menu" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
              Menu
            </a>
            <a href="#gallery" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
              Galeri
            </a>
            {trackedOrderId && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setTrackerOpen(true);
                }}
                className="py-1.5 text-left text-[#634431] cursor-pointer"
              >
                Lacak Pesanan Terakhir
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="py-2 mt-1 border-t border-[#EFE5D7] text-left font-medium cursor-pointer"
            >
              Masuk Dashboard Admin &amp; Kasir
            </button>
          </nav>
        )}
      </header>

      {/* 1. Cinematic Hero Section */}
      <section
        id="hero"
        ref={heroRef}
        className="relative w-full min-h-[82vh] sm:min-h-[86vh] flex items-end overflow-hidden bg-[#2B211D]"
      >
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="absolute inset-0 will-change-transform"
        >
          <SafeImage
            src={settings.heroImageUrl || JANNOR_ASSETS.hero}
            alt="Interior JANNOR specialty café"
            className="w-full h-full object-cover object-center"
            fallbackLabel="JANNOR"
          />
        </motion.div>

        {/* Measured espresso contrast scrim for crisp WCAG AA legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#2B211D]/88 via-[#2B211D]/40 to-[#2B211D]/18" />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pb-14 sm:pb-20 pt-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
            className="max-w-2xl"
          >
            <p className="text-xs sm:text-sm tracking-[0.2em] uppercase text-[#F5EBDD]/90 mb-5">
              Modern Editorial Café · Casual Dining
            </p>
            <h1 className="font-editorial text-[clamp(2.65rem,6vw,5.25rem)] leading-[1.02] text-[#FFFCF7] mb-6">
              Kopi, <span className="italic font-normal">percakapan</span>, dan rasa yang tinggal lebih lama.
            </h1>
            <p className="text-sm sm:text-base text-[#F5EBDD]/90 max-w-lg leading-relaxed mb-9">
              {settings.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#menu"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#FFFCF7] text-[#2B211D] text-sm font-medium tracking-wide hover:bg-[#F5EBDD] transition-colors whitespace-nowrap"
              >
                Explore Our Menu
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#story"
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#FFFCF7]/55 text-[#FFFCF7] text-sm font-medium tracking-wide hover:bg-[#FFFCF7]/10 transition-colors whitespace-nowrap"
              >
                Discover Jannor
              </a>
              {trackedOrderId && (
                <button
                  type="button"
                  onClick={() => setTrackerOpen(true)}
                  className="text-sm text-[#F5EBDD] underline underline-offset-4 hover:text-[#FFFCF7] transition-colors cursor-pointer px-2"
                >
                  Lacak Pesanan
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Brand Story — Editorial Asymmetric Spread */}
      <section id="story" className="py-20 sm:py-28 bg-[#F5EBDD]/55 grain-surface border-b border-[#E6DAC9]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: EASE_EDITORIAL }}
            className="lg:col-span-5 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-[#634431] tracking-[0.18em] uppercase mb-5">
                {settings.storySubtitle || 'Cerita JANNOR'}
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-[#2B211D] leading-[1.08] mb-7">
                {settings.storyTitle || 'Ruang untuk menikmati jeda.'}
              </h2>
              <p className="text-[15px] text-[#57453A] leading-[1.75] max-w-md">
                {settings.storyBody}
              </p>
            </div>

            <div className="mt-12 pt-8 border-t border-[#D9BFA1]/70 grid grid-cols-3 gap-6">
              <div>
                <p className="font-editorial italic text-2xl sm:text-3xl text-[#2B211D]">01</p>
                <p className="text-xs text-[#6E5A4D] mt-1">Specialty Coffee</p>
              </div>
              <div>
                <p className="font-editorial italic text-2xl sm:text-3xl text-[#2B211D]">02</p>
                <p className="text-xs text-[#6E5A4D] mt-1">Signature Bar</p>
              </div>
              <div>
                <p className="font-editorial italic text-2xl sm:text-3xl text-[#2B211D]">03</p>
                <p className="text-xs text-[#6E5A4D] mt-1">All-Day Dining</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, clipPath: 'inset(6% 0% 0% 0%)' }}
            whileInView={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
            className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5 items-end"
          >
            <div className="sm:col-span-7 aspect-[3/4] overflow-hidden bg-[#EFE5D7]">
              <SafeImage
                src={JANNOR_ASSETS.story}
                alt="Proses penyeduhan kopi di JANNOR"
                className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700"
                fallbackLabel="Ritual Seduh"
              />
            </div>
            <div className="sm:col-span-5 space-y-5">
              <div className="aspect-[4/3] overflow-hidden bg-[#EFE5D7]">
                <SafeImage
                  src={JANNOR_ASSETS.kopiSusu}
                  alt="Kopi Susu JANNOR"
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700"
                  fallbackLabel="Kopi Susu"
                />
              </div>
              <p className="font-editorial italic text-xl text-[#2B211D] leading-snug">
                “Dirancang hangat seperti ruang tamu favorit, dengan ketelitian sebuah specialty bar.”
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Signature Selection */}
      <section id="signature" className="py-20 sm:py-28 bg-[#FFFCF7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 pb-6 border-b border-[#E6DAC9]">
            <div>
              <p className="text-xs text-[#634431] tracking-[0.18em] uppercase mb-3">
                Kurasi Unggulan
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-[#2B211D] leading-tight">
                Signature <span className="italic font-normal">Selection</span>
              </h2>
            </div>
            <a
              href="#menu"
              className="text-sm text-[#634431] hover:text-[#2B211D] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              Lihat seluruh menu
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-11">
            {signatureItems.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: (idx % 3) * 0.06, ease: EASE_EDITORIAL }}
                className="group flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="aspect-[4/3] w-full overflow-hidden bg-[#EFE5D7] mb-4 cursor-pointer text-left"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    fallbackLabel={item.name}
                    fallbackSubtitle={item.categoryName}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700"
                  />
                </button>

                <div className="flex items-center gap-2 text-xs text-[#6E5A4D] mb-1.5">
                  <span>{item.categoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.available ? 'Tersedia' : 'Habis'}</span>
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="font-editorial text-2xl text-[#2B211D] hover:text-[#634431] transition-colors text-left cursor-pointer"
                  >
                    {item.name}
                  </button>
                  <span className="font-mono text-sm text-[#634431] tabular-nums shrink-0">
                    {formatIDR(item.price)}
                  </span>
                </div>

                <p className="text-sm text-[#6E5A4D] mt-2 line-clamp-2 leading-relaxed flex-1">
                  {item.description}
                </p>

                <div className="mt-4 pt-3 border-t border-[#EFE5D7] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="text-xs text-[#57453A] hover:text-[#2B211D] cursor-pointer"
                  >
                    Detail &amp; catatan
                  </button>
                  <button
                    type="button"
                    disabled={!item.available}
                    onClick={() => handleAddToCart(item, 1, '')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2B211D] hover:text-[#634431] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Digital Menu Catalog */}
      <section id="menu" className="py-20 sm:py-28 bg-[#F5EBDD]/35 border-y border-[#E6DAC9]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs text-[#634431] tracking-[0.18em] uppercase mb-3">
                Katalog &amp; Pemesanan
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-[#2B211D] leading-tight">
                Digital <span className="italic font-normal">Menu</span>
              </h2>
              {isPreviewCatalog && (
                <p className="text-xs text-[#6E5A4D] mt-2">
                  Menampilkan katalog referensi awal. Harga dan detail dapat dikelola penuh melalui Dashboard Admin.
                </p>
              )}
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#8E7B6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kopi, makanan, atau dessert..."
                aria-label="Cari menu"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFCF7] border border-[#DFD2C0] text-[#2B211D] placeholder:text-[#8E7B6D] focus:outline-none focus:border-[#634431]"
              />
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-10 border-b border-[#E6DAC9]">
            <button
              type="button"
              onClick={() => setActiveCategoryId('all')}
              className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategoryId === 'all'
                  ? 'bg-[#2B211D] text-[#FFFCF7]'
                  : 'text-[#57453A] hover:bg-[#EFE5D7]'
              }`}
            >
              Semua Menu
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeCategoryId === cat.id
                    ? 'bg-[#2B211D] text-[#FFFCF7]'
                    : 'text-[#57453A] hover:bg-[#EFE5D7]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {filteredMenu.length === 0 ? (
            <div className="py-16 text-center border border-[#E6DAC9] bg-[#FFFCF7]">
              <p className="font-editorial italic text-2xl text-[#2B211D] mb-2">
                Menu belum ditemukan
              </p>
              <p className="text-sm text-[#6E5A4D]">
                Coba pilih kategori lain atau ubah kata kunci pencarian Anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-0 border-t border-[#DFD2C0]">
              {filteredMenu.map((item) => (
                <div
                  key={item.id}
                  className="py-6 border-b border-[#DFD2C0] flex items-start gap-4 sm:gap-5 group"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 overflow-hidden bg-[#EFE5D7] cursor-pointer"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackLabel={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="font-editorial text-xl sm:text-2xl text-[#2B211D] hover:text-[#634431] text-left leading-tight cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <span className="font-mono text-sm text-[#634431] tabular-nums shrink-0 mt-1">
                        {formatIDR(item.price)}
                      </span>
                    </div>

                    <p className="text-xs text-[#6E5A4D] mt-1">
                      {item.categoryName}
                      {!item.available ? ' · Tidak tersedia' : ''}
                    </p>

                    <p className="text-xs sm:text-sm text-[#57453A] mt-2 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="mt-3 flex items-center gap-4">
                      <button
                        type="button"
                        disabled={!item.available}
                        onClick={() => handleAddToCart(item, 1, '')}
                        className="px-3.5 py-1.5 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        + Tambah
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="text-xs text-[#634431] hover:text-[#2B211D] cursor-pointer whitespace-nowrap"
                      >
                        Detail
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Gallery */}
      <section id="gallery" className="py-20 sm:py-28 bg-[#FFFCF7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="mb-12">
            <p className="text-xs text-[#634431] tracking-[0.18em] uppercase mb-3">
              Suasana &amp; Momen
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#2B211D]">
              Inside <span className="italic font-normal">JANNOR</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {gallery.slice(0, 8).map((gal) => (
              <figure key={gal.id} className="group">
                <div className="aspect-[4/5] overflow-hidden bg-[#EFE5D7] mb-3">
                  <SafeImage
                    src={gal.imageUrl}
                    alt={gal.title}
                    fallbackLabel={gal.title}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700"
                  />
                </div>
                <figcaption>
                  <p className="font-editorial text-lg text-[#2B211D]">{gal.title}</p>
                  {gal.caption && (
                    <p className="text-xs text-[#6E5A4D] mt-0.5 leading-relaxed">
                      {gal.caption}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#2B211D] text-[#F5EBDD] py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#F5EBDD]/15">
          <div className="md:col-span-5">
            <BrandMark
              brandName={settings.brandName}
              logoUrl={settings.logoUrl}
              light
              className="text-3xl"
            />
            <p className="text-sm text-[#D9BFA1] mt-4 max-w-sm leading-relaxed">
              {settings.tagline}
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm text-[#D9BFA1]">
            <p className="text-xs tracking-[0.16em] uppercase text-[#FFFCF7] mb-3">
              Informasi Kunjungan
            </p>
            {hasContactDetails ? (
              <>
                {settings.address && (
                  <p className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#D9BFA1]" />
                    <span>{settings.address}</span>
                  </p>
                )}
                {settings.openingHours && (
                  <p className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#D9BFA1]" />
                    <span>{settings.openingHours}</span>
                  </p>
                )}
                {settings.phone && (
                  <p className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 shrink-0 text-[#D9BFA1]" />
                    <span>{settings.phone}</span>
                  </p>
                )}
                {settings.email && (
                  <p className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 shrink-0 text-[#D9BFA1]" />
                    <span>{settings.email}</span>
                  </p>
                )}
                {settings.instagram && (
                  <p className="flex items-center gap-2.5">
                    <Instagram className="w-4 h-4 shrink-0 text-[#D9BFA1]" />
                    <span>{settings.instagram}</span>
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-[#D9BFA1]/80 leading-relaxed">
                Alamat, jam operasional, dan kontak resmi dapat diatur melalui menu Pengaturan Website pada Dashboard Admin.
              </p>
            )}
          </div>

          <div className="md:col-span-3 flex flex-col gap-2.5 text-sm">
            <p className="text-xs tracking-[0.16em] uppercase text-[#FFFCF7] mb-1">
              Navigasi
            </p>
            <a href="#story" className="text-[#D9BFA1] hover:text-[#FFFCF7] transition-colors">
              Cerita JANNOR
            </a>
            <a href="#signature" className="text-[#D9BFA1] hover:text-[#FFFCF7] transition-colors">
              Signature Selection
            </a>
            <a href="#menu" className="text-[#D9BFA1] hover:text-[#FFFCF7] transition-colors">
              Digital Menu
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-left text-[#D9BFA1] hover:text-[#FFFCF7] transition-colors cursor-pointer"
            >
              Portal Admin &amp; Kasir
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#D9BFA1]/70">
          <p>© {new Date().getFullYear()} {settings.brandName || 'JANNOR'}. Seluruh hak dilindungi.</p>
          {trackedOrderId && (
            <button
              type="button"
              onClick={() => setTrackerOpen(true)}
              className="hover:text-[#FFFCF7] transition-colors cursor-pointer"
            >
              Lacak Pesanan Terakhir
            </button>
          )}
        </div>
      </footer>

      {/* Subtle add-to-cart toast */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#2B211D] text-[#FFFCF7] px-5 py-2.5 text-xs tracking-wide shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Modals & Drawers */}
      <ProductDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => {
          setCartOpen(false);
          if (justOrdered && trackedOrderId) {
            setJustOrdered(false);
            setTrackerOpen(true);
          }
        }}
        cart={cart}
        tables={tables}
        detectedTableCode={detectedTableCode}
        settings={settings}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderCreated={(orderId) => {
          setTrackedOrderId(orderId);
          setJustOrdered(true);
          localStorage.setItem('jannor_last_order_id', orderId);
        }}
      />

      <OrderTrackerModal
        orderId={trackerOpen ? trackedOrderId : null}
        onClose={() => setTrackerOpen(false)}
      />
    </div>
  );
};
