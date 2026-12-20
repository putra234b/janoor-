import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CafeTableDoc,
  CategoryDoc,
  GalleryItemDoc,
  MenuItemDoc,
  OperationType,
  OrderDoc,
  OrderLineItem,
  OrderSource,
  OrderStatus,
  OrderType,
  PaymentStatus,
  SiteSettingsDoc,
  StaffRoleDoc,
  StaffRoleType,
} from '../types';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_GALLERY,
  DEFAULT_MENU_ITEMS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TABLES,
} from './constants';
import { db, handleFirestoreError } from './firebase';
import { generateOrderNumber, generateSafeId, slugify } from './format';

const clip = (val: string, max: number) => val.trim().slice(0, max);

// -----------------------------------------------------------------------------
// Public Catalog Reads (one-time bounded queries)
// -----------------------------------------------------------------------------
export async function fetchSiteSettings(): Promise<SiteSettingsDoc> {
  const path = 'settings/site';
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as SiteSettingsDoc) };
  } catch (error) {
    console.warn('Settings fallback to default:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchPublicCatalog(includeInactive = false): Promise<{
  categories: CategoryDoc[];
  menuItems: MenuItemDoc[];
  tables: CafeTableDoc[];
  gallery: GalleryItemDoc[];
  isEmptyDb: boolean;
}> {
  try {
    const catQuery = includeInactive
      ? query(collection(db, 'categories'), orderBy('sortOrder'), limit(50))
      : query(collection(db, 'categories'), where('active', '==', true), limit(50));

    const itemQuery = includeInactive
      ? query(collection(db, 'menuItems'), orderBy('sortOrder'), limit(150))
      : query(collection(db, 'menuItems'), where('available', '==', true), limit(150));

    const tableQuery = query(
      collection(db, 'tables'),
      where('status', 'in', ['available', 'occupied']),
      limit(60)
    );

    const galleryQuery = includeInactive
      ? query(collection(db, 'gallery'), orderBy('sortOrder'), limit(40))
      : query(collection(db, 'gallery'), where('active', '==', true), limit(40));

    const [catSnap, itemSnap, tableSnap, galSnap] = await Promise.all([
      getDocs(catQuery),
      getDocs(itemQuery),
      getDocs(tableQuery),
      getDocs(galleryQuery),
    ]);

    const categories = catSnap.docs
      .map((d) => ({ ...(d.data() as Omit<CategoryDoc, 'id'>), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const menuItems = itemSnap.docs
      .map((d) => ({ ...(d.data() as Omit<MenuItemDoc, 'id'>), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const tables = tableSnap.docs
      .map((d) => ({ ...(d.data() as Omit<CafeTableDoc, 'id'>), id: d.id }))
      .sort((a, b) => a.code.localeCompare(b.code));

    const gallery = galSnap.docs
      .map((d) => ({ ...(d.data() as Omit<GalleryItemDoc, 'id'>), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      categories,
      menuItems,
      tables,
      gallery,
      isEmptyDb: categories.length === 0 && menuItems.length === 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'catalog');
  }
}

// -----------------------------------------------------------------------------
// One-time Admin Seeding Action (explicit button click only)
// -----------------------------------------------------------------------------
export async function seedInitialJannorData(): Promise<void> {
  const path = 'seed_batch';
  try {
    const batch = writeBatch(db);
    DEFAULT_CATEGORIES.forEach((cat) => {
      batch.set(doc(db, 'categories', cat.id), {
        name: clip(cat.name, 60),
        slug: slugify(cat.slug) || 'category',
        sortOrder: cat.sortOrder,
        active: cat.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_MENU_ITEMS.forEach((item) => {
      batch.set(doc(db, 'menuItems', item.id), {
        name: clip(item.name, 100),
        categoryId: item.categoryId,
        categoryName: clip(item.categoryName, 60),
        price: Math.max(0, Math.round(item.price)),
        description: clip(item.description, 600),
        imageUrl: clip(item.imageUrl, 500),
        available: item.available,
        isSignature: item.isSignature,
        sortOrder: item.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_TABLES.forEach((table) => {
      batch.set(doc(db, 'tables', table.id), {
        code: clip(table.code.toUpperCase(), 20),
        label: clip(table.label, 60),
        area: clip(table.area, 60),
        capacity: Math.max(1, Math.round(table.capacity)),
        status: 'available',
        activeOrderId: '',
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_GALLERY.forEach((gal) => {
      batch.set(doc(db, 'gallery', gal.id), {
        title: clip(gal.title, 100),
        caption: clip(gal.caption, 240),
        imageUrl: clip(gal.imageUrl, 500),
        sortOrder: gal.sortOrder,
        active: gal.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'settings', 'site'), {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -----------------------------------------------------------------------------
// Orders & Atomic Status Mirror + Table Occupancy
// -----------------------------------------------------------------------------
export interface CreateOrderPayload {
  source: OrderSource;
  orderType: OrderType;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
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
}

export async function createOrderAtomic(
  payload: CreateOrderPayload,
  markTableOccupied = false
): Promise<{ orderId: string; orderNumber: string }> {
  const orderId = generateSafeId('ord');
  const orderNumber = generateOrderNumber();
  const safeItems: OrderLineItem[] = payload.items.slice(0, 30).map((it) => ({
    menuItemId: clip(it.menuItemId || 'item', 128),
    name: clip(it.name || 'Item', 100),
    price: Math.max(0, Math.round(it.price)),
    quantity: Math.min(99, Math.max(1, Math.round(it.quantity))),
    note: clip(it.note || '', 200),
  }));

  const itemCount = safeItems.reduce((sum, i) => sum + i.quantity, 0);

  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);
    const mirrorRef = doc(db, 'orderStatus', orderId);

    batch.set(orderRef, {
      orderNumber,
      source: payload.source,
      orderType: payload.orderType,
      status: payload.status,
      paymentStatus: payload.paymentStatus,
      paymentMethod: clip(payload.paymentMethod || 'Cash', 40),
      customerName: clip(payload.customerName || 'Tamu', 100),
      customerPhone: clip(payload.customerPhone || '', 32),
      deliveryAddress: clip(payload.deliveryAddress || '', 300),
      tableId: clip(payload.tableId || '', 128),
      tableLabel: clip(payload.tableLabel || '', 60),
      notes: clip(payload.notes || '', 400),
      cashierName: clip(payload.cashierName || '', 100),
      cashierUid: clip(payload.cashierUid || '', 128),
      items: safeItems,
      subtotal: Math.max(0, Math.round(payload.subtotal)),
      discount: Math.max(0, Math.round(payload.discount)),
      tax: Math.max(0, Math.round(payload.tax)),
      deliveryFee: Math.max(0, Math.round(payload.deliveryFee)),
      total: Math.max(0, Math.round(payload.total)),
      amountPaid: Math.max(0, Math.round(payload.amountPaid)),
      changeAmount: Math.max(0, Math.round(payload.changeAmount)),
      cancelReason: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(mirrorRef, {
      orderNumber,
      orderType: payload.orderType,
      status: payload.status,
      paymentStatus: payload.paymentStatus,
      tableLabel: clip(payload.tableLabel || '', 60),
      itemCount,
      total: Math.max(0, Math.round(payload.total)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (markTableOccupied && payload.tableId) {
      batch.update(doc(db, 'tables', payload.tableId), {
        status: 'occupied',
        activeOrderId: orderId,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { orderId, orderNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrderStatusAtomic(params: {
  order: OrderDoc;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  amountPaid?: number;
  changeAmount?: number;
  cancelReason?: string;
  cashierName?: string;
  cashierUid?: string;
  releaseTable?: boolean;
}): Promise<void> {
  const { order } = params;
  const nextStatus = params.status ?? order.status;
  const nextPayment = params.paymentStatus ?? order.paymentStatus;

  try {
    const batch = writeBatch(db);
    const orderUpdate: Record<string, unknown> = {
      status: nextStatus,
      paymentStatus: nextPayment,
      updatedAt: serverTimestamp(),
    };
    if (params.paymentMethod !== undefined) orderUpdate.paymentMethod = clip(params.paymentMethod, 40);
    if (params.amountPaid !== undefined) orderUpdate.amountPaid = Math.max(0, Math.round(params.amountPaid));
    if (params.changeAmount !== undefined) orderUpdate.changeAmount = Math.max(0, Math.round(params.changeAmount));
    if (params.cancelReason !== undefined) orderUpdate.cancelReason = clip(params.cancelReason, 240);
    if (params.cashierName !== undefined) orderUpdate.cashierName = clip(params.cashierName, 100);
    if (params.cashierUid !== undefined) orderUpdate.cashierUid = clip(params.cashierUid, 128);

    batch.update(doc(db, 'orders', order.id), orderUpdate);
    batch.update(doc(db, 'orderStatus', order.id), {
      status: nextStatus,
      paymentStatus: nextPayment,
      updatedAt: serverTimestamp(),
    });

    if (
      params.releaseTable &&
      order.tableId &&
      (nextStatus === 'completed' || nextStatus === 'cancelled')
    ) {
      batch.update(doc(db, 'tables', order.tableId), {
        status: 'available',
        activeOrderId: '',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// -----------------------------------------------------------------------------
// Categories CRUD
// -----------------------------------------------------------------------------
export async function saveCategory(cat: Partial<CategoryDoc> & { name: string; sortOrder: number; active: boolean }): Promise<string> {
  const id = cat.id || generateSafeId('cat');
  const payload = {
    name: clip(cat.name, 60),
    slug: slugify(cat.slug || cat.name) || 'kategori',
    sortOrder: Math.max(0, Math.round(cat.sortOrder)),
    active: Boolean(cat.active),
    updatedAt: serverTimestamp(),
  };
  try {
    if (cat.id) {
      await updateDoc(doc(db, 'categories', id), payload);
    } else {
      await setDoc(doc(db, 'categories', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, cat.id ? OperationType.UPDATE : OperationType.CREATE, `categories/${id}`);
  }
}

export async function removeCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

// -----------------------------------------------------------------------------
// Menu Items CRUD
// -----------------------------------------------------------------------------
export async function saveMenuItem(
  item: Partial<MenuItemDoc> & Omit<MenuItemDoc, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = item.id || generateSafeId('item');
  const payload = {
    name: clip(item.name, 100),
    categoryId: clip(item.categoryId, 128),
    categoryName: clip(item.categoryName, 60),
    price: Math.max(0, Math.round(item.price)),
    description: clip(item.description || '', 600),
    imageUrl: clip(item.imageUrl || '', 500),
    available: Boolean(item.available),
    isSignature: Boolean(item.isSignature),
    sortOrder: Math.max(0, Math.round(item.sortOrder || 0)),
    updatedAt: serverTimestamp(),
  };
  try {
    if (item.id) {
      await updateDoc(doc(db, 'menuItems', id), payload);
    } else {
      await setDoc(doc(db, 'menuItems', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, item.id ? OperationType.UPDATE : OperationType.CREATE, `menuItems/${id}`);
  }
}

export async function removeMenuItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'menuItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `menuItems/${id}`);
  }
}

// -----------------------------------------------------------------------------
// Tables CRUD
// -----------------------------------------------------------------------------
export async function saveTable(
  table: Partial<CafeTableDoc> & {
    code: string;
    label: string;
    area: string;
    capacity: number;
    status: 'available' | 'occupied';
    activeOrderId: string;
  }
): Promise<string> {
  const id = table.id || generateSafeId('tbl');
  const payload = {
    code: clip(table.code.toUpperCase().replace(/[^A-Z0-9-]/g, ''), 20) || 'T01',
    label: clip(table.label, 60),
    area: clip(table.area || '', 60),
    capacity: Math.max(1, Math.min(100, Math.round(table.capacity))),
    status: table.status,
    activeOrderId: clip(table.activeOrderId || '', 128),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'tables', id), payload, { merge: true });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tables/${id}`);
  }
}

export async function updateTableOccupancy(
  id: string,
  status: 'available' | 'occupied',
  activeOrderId = ''
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tables', id), {
      status,
      activeOrderId: clip(activeOrderId, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tables/${id}`);
  }
}

export async function removeTable(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tables', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tables/${id}`);
  }
}

// -----------------------------------------------------------------------------
// Gallery CRUD
// -----------------------------------------------------------------------------
export async function saveGalleryItem(
  item: Partial<GalleryItemDoc> & Omit<GalleryItemDoc, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = item.id || generateSafeId('gal');
  const payload = {
    title: clip(item.title, 100),
    caption: clip(item.caption || '', 240),
    imageUrl: clip(item.imageUrl, 500),
    sortOrder: Math.max(0, Math.round(item.sortOrder || 0)),
    active: Boolean(item.active),
    updatedAt: serverTimestamp(),
  };
  try {
    if (item.id) {
      await updateDoc(doc(db, 'gallery', id), payload);
    } else {
      await setDoc(doc(db, 'gallery', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, item.id ? OperationType.UPDATE : OperationType.CREATE, `gallery/${id}`);
  }
}

export async function removeGalleryItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

// -----------------------------------------------------------------------------
// Site Settings
// -----------------------------------------------------------------------------
export async function saveSiteSettings(settings: SiteSettingsDoc): Promise<void> {
  try {
    const cleanPayments = settings.enabledPayments
      .map((p) => clip(p, 40))
      .filter(Boolean)
      .slice(0, 10);
    await setDoc(doc(db, 'settings', 'site'), {
      brandName: clip(settings.brandName || 'JANNOR', 60),
      tagline: clip(settings.tagline || '', 160),
      logoUrl: clip(settings.logoUrl || '', 500),
      heroImageUrl: clip(settings.heroImageUrl || '', 500),
      storyTitle: clip(settings.storyTitle || '', 120),
      storySubtitle: clip(settings.storySubtitle || '', 180),
      storyBody: clip(settings.storyBody || '', 800),
      address: clip(settings.address || '', 240),
      phone: clip(settings.phone || '', 40),
      whatsapp: clip(settings.whatsapp || '', 40),
      email: clip(settings.email || '', 160),
      instagram: clip(settings.instagram || '', 100),
      openingHours: clip(settings.openingHours || '', 160),
      deliveryEnabled: Boolean(settings.deliveryEnabled),
      deliveryFee: Math.max(0, Math.round(settings.deliveryFee || 0)),
      taxPercent: Math.max(0, Math.min(50, Number(settings.taxPercent || 0))),
      discountEnabled: Boolean(settings.discountEnabled),
      enabledPayments: cleanPayments.length > 0 ? cleanPayments : ['Cash'],
      receiptFooter: clip(settings.receiptFooter || '', 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/site');
  }
}

// -----------------------------------------------------------------------------
// Staff Role Management (Owner Only)
// -----------------------------------------------------------------------------
export async function fetchAllStaffRoles(): Promise<StaffRoleDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'roles'), limit(50)));
    return snap.docs.map((d) => ({ ...(d.data() as StaffRoleDoc), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roles');
  }
}

export async function saveStaffRole(params: {
  uid: string;
  email: string;
  displayName: string;
  role: StaffRoleType;
  active: boolean;
  isExisting: boolean;
}): Promise<void> {
  const safeUid = params.uid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  try {
    if (params.isExisting) {
      await updateDoc(doc(db, 'roles', safeUid), {
        email: clip(params.email, 160),
        displayName: clip(params.displayName, 100),
        role: params.role,
        active: params.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'roles', safeUid), {
        uid: safeUid,
        email: clip(params.email, 160),
        displayName: clip(params.displayName, 100),
        role: params.role,
        active: params.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `roles/${safeUid}`);
  }
}

export async function removeStaffRole(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'roles', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `roles/${uid}`);
  }
}
