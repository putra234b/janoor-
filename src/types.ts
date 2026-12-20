import { Timestamp } from 'firebase/firestore';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export type StaffRoleType = 'owner' | 'admin' | 'cashier';

export type OrderSource = 'online' | 'pos';
export type OrderType = 'dine_in' | 'take_away' | 'delivery';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export interface StaffRoleDoc {
  id?: string;
  uid: string;
  email: string;
  displayName: string;
  role: StaffRoleType;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CategoryDoc {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MenuItemDoc {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  price: number;
  description: string;
  imageUrl: string;
  available: boolean;
  isSignature: boolean;
  sortOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CafeTableDoc {
  id: string;
  code: string;
  label: string;
  area: string;
  capacity: number;
  status: 'available' | 'occupied';
  activeOrderId: string;
  updatedAt?: Timestamp;
}

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  note: string;
}

export interface OrderDoc {
  id: string;
  orderNumber: string;
  source: OrderSource;
  orderType: OrderType;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  tableId: string;
  tableLabel: string;
  notes: string;
  cashierName: string;
  cashierUid: string;
  items: OrderLineItem[];
  subtotal: number;
  discount: number;
  tax: number;
  deliveryFee: number;
  total: number;
  amountPaid: number;
  changeAmount: number;
  cancelReason: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderStatusMirrorDoc {
  id: string;
  orderNumber: string;
  orderType: OrderType;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  tableLabel: string;
  itemCount: number;
  total: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GalleryItemDoc {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  sortOrder: number;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SiteSettingsDoc {
  brandName: string;
  tagline: string;
  logoUrl: string;
  heroImageUrl: string;
  storyTitle: string;
  storySubtitle: string;
  storyBody: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  openingHours: string;
  deliveryEnabled: boolean;
  deliveryFee: number;
  taxPercent: number;
  discountEnabled: boolean;
  enabledPayments: string[];
  receiptFooter: string;
  updatedAt?: Timestamp;
}

export interface CartEntry {
  key: string;
  menuItem: MenuItemDoc;
  quantity: number;
  note: string;
}
