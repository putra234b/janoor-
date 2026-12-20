import {
  CafeTableDoc,
  CategoryDoc,
  GalleryItemDoc,
  MenuItemDoc,
  OrderStatus,
  OrderType,
  SiteSettingsDoc,
} from '../types';

export const JANNOR_ASSETS = {
  hero: '/src/assets/images/jannor_hero_cafe_1797653570674.jpg',
  story: '/src/assets/images/jannor_brand_story_1797653571517.jpg',
  kopiSusu: '/src/assets/images/sig_kopi_susu_1797653571012.jpg',
  chocostraw: '/src/assets/images/sig_chocostraw_fantasy_1797653572357.jpg',
  cheesecake: '/src/assets/images/sig_cheesecake_brulee_1797653572150.jpg',
  roastedChicken: '/src/assets/images/sig_roasted_chicken_1797653572722.jpg',
};

export const DEFAULT_SITE_SETTINGS: SiteSettingsDoc = {
  brandName: 'JANNOR',
  tagline: 'Specialty coffee, signature beverages, dan hidangan kasual modern dalam ruang yang tenang.',
  logoUrl: '',
  heroImageUrl: JANNOR_ASSETS.hero,
  storyTitle: 'Ruang untuk menikmati jeda.',
  storySubtitle: 'Cerita JANNOR',
  storyBody:
    'JANNOR dirancang sebagai titik temu antara kopi spesialti, sajian dapur yang jujur, dan suasana urban yang hangat. Datang untuk bekerja dalam tenang, berbincang tanpa tergesa, atau sekadar merayakan sore bersama orang terdekat.',
  address: '',
  phone: '',
  whatsapp: '',
  email: '',
  instagram: '',
  openingHours: '',
  deliveryEnabled: false,
  deliveryFee: 0,
  taxPercent: 0,
  discountEnabled: true,
  enabledPayments: ['Cash', 'QRIS'],
  receiptFooter: 'Terima kasih telah berkunjung ke JANNOR.',
};

export const DEFAULT_CATEGORIES: CategoryDoc[] = [
  { id: 'cat-coffee', name: 'Coffee', slug: 'coffee', sortOrder: 1, active: true },
  { id: 'cat-non-coffee', name: 'Non-Coffee', slug: 'non-coffee', sortOrder: 2, active: true },
  { id: 'cat-signature', name: 'Signature', slug: 'signature', sortOrder: 3, active: true },
  { id: 'cat-main-course', name: 'Main Course', slug: 'main-course', sortOrder: 4, active: true },
  { id: 'cat-appetizer', name: 'Appetizer', slug: 'appetizer', sortOrder: 5, active: true },
  { id: 'cat-dessert', name: 'Dessert', slug: 'dessert', sortOrder: 6, active: true },
  { id: 'cat-additional', name: 'Additional', slug: 'additional', sortOrder: 7, active: true },
];

// Starter items based strictly on the reference menu names requested by the user.
// Prices and descriptions are editable through Menu Management in the Admin Dashboard.
export const DEFAULT_MENU_ITEMS: MenuItemDoc[] = [
  {
    id: 'item-kopi-susu',
    name: 'Kopi Susu',
    categoryId: 'cat-coffee',
    categoryName: 'Coffee',
    price: 25000,
    description: 'Signature espresso susu dingin khas JANNOR. Harga dan deskripsi dapat disesuaikan melalui dashboard admin.',
    imageUrl: JANNOR_ASSETS.kopiSusu,
    available: true,
    isSignature: true,
    sortOrder: 1,
  },
  {
    id: 'item-chocostraw-fantasy',
    name: 'Chocostraw Fantasy',
    categoryId: 'cat-signature',
    categoryName: 'Signature',
    price: 34000,
    description: 'Perpaduan cokelat lembut dan stroberi segar berlapis krim. Harga dan deskripsi dapat disesuaikan di admin.',
    imageUrl: JANNOR_ASSETS.chocostraw,
    available: true,
    isSignature: true,
    sortOrder: 2,
  },
  {
    id: 'item-berry-punch-coffee',
    name: 'Berry Punch Coffee',
    categoryId: 'cat-signature',
    categoryName: 'Signature',
    price: 35000,
    description: 'Kreasi kopi dingin berkarakter buah beri segar. Tambahkan foto dan perbarui detail melalui admin.',
    imageUrl: '',
    available: true,
    isSignature: true,
    sortOrder: 3,
  },
  {
    id: 'item-cheesecake-brulee',
    name: 'Cheesecake Brulee Ice Cream',
    categoryId: 'cat-dessert',
    categoryName: 'Dessert',
    price: 42000,
    description: 'Cheesecake panggang berlapis karamel brulee dengan es krim vanila. Dapat disesuaikan melalui admin.',
    imageUrl: JANNOR_ASSETS.cheesecake,
    available: true,
    isSignature: true,
    sortOrder: 4,
  },
  {
    id: 'item-roasted-chicken',
    name: 'Roasted Chicken',
    categoryId: 'cat-main-course',
    categoryName: 'Main Course',
    price: 62000,
    description: 'Hidangan utama ayam panggang rempah hangat. Harga dan detail sajian dapat diubah melalui admin.',
    imageUrl: JANNOR_ASSETS.roastedChicken,
    available: true,
    isSignature: true,
    sortOrder: 5,
  },
  {
    id: 'item-cereal-chicken-pop',
    name: 'Cereal Chicken Pop',
    categoryId: 'cat-appetizer',
    categoryName: 'Appetizer',
    price: 36000,
    description: 'Potongan ayam renyah berbalut sereal gurih untuk dinikmati bersama. Tambahkan foto asli di admin.',
    imageUrl: '',
    available: true,
    isSignature: true,
    sortOrder: 6,
  },
];

export const DEFAULT_TABLES: CafeTableDoc[] = [
  { id: 'tbl-01', code: 'T01', label: 'Meja 01', area: 'Indoor Window', capacity: 2, status: 'available', activeOrderId: '' },
  { id: 'tbl-02', code: 'T02', label: 'Meja 02', area: 'Indoor Window', capacity: 2, status: 'available', activeOrderId: '' },
  { id: 'tbl-03', code: 'T03', label: 'Meja 03', area: 'Main Bar', capacity: 4, status: 'available', activeOrderId: '' },
  { id: 'tbl-04', code: 'T04', label: 'Meja 04', area: 'Main Bar', capacity: 4, status: 'available', activeOrderId: '' },
  { id: 'tbl-05', code: 'T05', label: 'Meja 05', area: 'Lounge', capacity: 6, status: 'available', activeOrderId: '' },
  { id: 'tbl-06', code: 'T06', label: 'Meja 06', area: 'Outdoor', capacity: 4, status: 'available', activeOrderId: '' },
];

export const DEFAULT_GALLERY: GalleryItemDoc[] = [
  {
    id: 'gal-01',
    title: 'Ruang Utama',
    caption: 'Cahaya pagi yang jatuh di atas meja walnut dan bar travertine.',
    imageUrl: JANNOR_ASSETS.hero,
    sortOrder: 1,
    active: true,
  },
  {
    id: 'gal-02',
    title: 'Ritual Seduh',
    caption: 'Presisi suhu dan ketenangan dalam setiap cangkir kopi.',
    imageUrl: JANNOR_ASSETS.story,
    sortOrder: 2,
    active: true,
  },
  {
    id: 'gal-03',
    title: 'Meja Makan',
    caption: 'Sajian hangat yang dipersiapkan untuk dinikmati tanpa tergesa.',
    imageUrl: JANNOR_ASSETS.roastedChicken,
    sortOrder: 3,
    active: true,
  },
  {
    id: 'gal-04',
    title: 'Sore di JANNOR',
    caption: 'Manis lembut cheesecake brulee berpadu dinginnya es krim.',
    imageUrl: JANNOR_ASSETS.cheesecake,
    sortOrder: 4,
    active: true,
  },
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Menunggu',
  confirmed: 'Dikonfirmasi',
  preparing: 'Diproses',
  ready: 'Siap Disajikan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
  pending: 'text-[#8C5B1A] bg-[#F7ECDA]',
  confirmed: 'text-[#2D4D6B] bg-[#E8F0F6]',
  preparing: 'text-[#634431] bg-[#EFE5D8]',
  ready: 'text-[#1E6040] bg-[#E5F2EB]',
  completed: 'text-[#2B211D] bg-[#EAE4DC]',
  cancelled: 'text-[#8E2A2A] bg-[#F7E6E6]',
};

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  dine_in: 'Dine In',
  take_away: 'Take Away',
  delivery: 'Delivery',
};
