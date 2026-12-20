import React, { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  ArrowLeft,
  BarChart3,
  Calculator,
  ClipboardList,
  Coffee,
  Grid,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  Menu as MenuIcon,
  Settings,
  Tags,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  CafeTableDoc,
  CategoryDoc,
  GalleryItemDoc,
  MenuItemDoc,
  OperationType,
  OrderDoc,
  SiteSettingsDoc,
  StaffRoleType,
} from '../../types';
import {
  auth,
  BOOTSTRAPPED_OWNER_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
} from '../../lib/firebase';
import { seedInitialJannorData } from '../../lib/firestoreService';
import { BrandMark } from '../BrandMark';
import { ReceiptModal } from '../ReceiptModal';
import { OverviewView } from './OverviewView';
import { OrdersView } from './OrdersView';
import { PosView } from './PosView';
import { MenuManagementView } from './MenuManagementView';
import { CategoryManagementView } from './CategoryManagementView';
import { TableManagementView } from './TableManagementView';
import { CustomersView } from './CustomersView';
import { ReportsView } from './ReportsView';
import { TransactionsView } from './TransactionsView';
import { GalleryManagementView } from './GalleryManagementView';
import { SettingsView } from './SettingsView';
import { AccountSettingsView } from './AccountSettingsView';

interface AdminAppProps {
  settings: SiteSettingsDoc;
  categories: CategoryDoc[];
  menuItems: MenuItemDoc[];
  tables: CafeTableDoc[];
  gallery: GalleryItemDoc[];
  isEmptyDb: boolean;
  onRefreshCatalog: () => void;
  onSettingsUpdated: (next: SiteSettingsDoc) => void;
  onBackToStorefront: () => void;
}

const NAV_ITEMS: {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: StaffRoleType[];
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['owner', 'admin', 'cashier'] },
  { id: 'orders', label: 'Orders', icon: ClipboardList, roles: ['owner', 'admin', 'cashier'] },
  { id: 'menu', label: 'Menu Management', icon: Coffee, roles: ['owner', 'admin'] },
  { id: 'categories', label: 'Category Management', icon: Tags, roles: ['owner', 'admin'] },
  { id: 'pos', label: 'Cashier / POS', icon: Calculator, roles: ['owner', 'admin', 'cashier'] },
  { id: 'tables', label: 'Table Management', icon: Grid, roles: ['owner', 'admin', 'cashier'] },
  { id: 'customers', label: 'Customer Data', icon: Users, roles: ['owner', 'admin'] },
  { id: 'reports', label: 'Sales Reports', icon: BarChart3, roles: ['owner', 'admin'] },
  { id: 'transactions', label: 'Transaction History', icon: History, roles: ['owner', 'admin', 'cashier'] },
  { id: 'gallery', label: 'Gallery Management', icon: ImageIcon, roles: ['owner', 'admin'] },
  { id: 'settings', label: 'Website Settings', icon: Settings, roles: ['owner', 'admin'] },
  { id: 'account', label: 'Account Settings', icon: UserCog, roles: ['owner', 'admin', 'cashier'] },
];

export const AdminApp: React.FC<AdminAppProps> = ({
  settings,
  categories,
  menuItems,
  tables,
  gallery,
  isEmptyDb,
  onRefreshCatalog,
  onSettingsUpdated,
  onBackToStorefront,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<StaffRoleType | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [receiptOrder, setReceiptOrder] = useState<OrderDoc | null>(null);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setRole(null);
        setAuthReady(true);
        return;
      }

      setRoleLoading(true);
      try {
        if (
          nextUser.emailVerified &&
          nextUser.email === BOOTSTRAPPED_OWNER_EMAIL
        ) {
          setRole('owner');
        } else {
          const snap = await getDoc(doc(db, 'roles', nextUser.uid));
          if (snap.exists() && snap.data().active === true) {
            setRole(snap.data().role as StaffRoleType);
          } else {
            setRole(null);
          }
        }
      } catch (err) {
        console.error('Role resolution error:', err);
        setRole(null);
      } finally {
        setRoleLoading(false);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  // Real-time orders subscription strictly gated behind authenticated staff role
  useEffect(() => {
    if (!authReady || !user || !role) {
      setOrders([]);
      return;
    }
    onRefreshCatalog();
    const q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(250)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setOrders(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<OrderDoc, 'id'>),
            id: d.id,
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );
    return () => unsub();
  }, [authReady, user, role]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
      setAuthError('Gagal masuk dengan Google. Pastikan pop-up browser tidak diblokir.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setRole(null);
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedInitialJannorData();
      onRefreshCatalog();
    } catch (err) {
      console.error(err);
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady || roleLoading) {
    return (
      <div className="min-h-screen bg-[#FFFCF7] flex items-center justify-center">
        <p className="font-editorial italic text-2xl text-[#634431]">Memuat portal JANNOR...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5EBDD]/55 grain-surface flex items-center justify-center p-6">
        <div className="w-full max-w-md border border-[#E6DAC9] bg-[#FFFCF7] p-8 sm:p-10 text-center">
          <BrandMark brandName={settings.brandName} logoUrl={settings.logoUrl} className="text-3xl" />
          <h1 className="font-editorial text-3xl text-[#2B211D] mt-6 mb-2">
            Admin &amp; Cashier Portal
          </h1>
          <p className="text-sm text-[#6E5A4D] mb-8 leading-relaxed">
            Masuk menggunakan akun Google terdaftar untuk mengelola pesanan, kasir POS, menu, meja, dan laporan penjualan.
          </p>
          <button
            type="button"
            onClick={handleSignIn}
            className="w-full py-3 bg-[#2B211D] text-[#FFFCF7] text-sm font-medium tracking-wide hover:bg-[#634431] transition-colors cursor-pointer"
          >
            Masuk dengan Google
          </button>
          {authError && <p className="text-xs text-[#8E2A2A] mt-4">{authError}</p>}
          <button
            type="button"
            onClick={onBackToStorefront}
            className="mt-6 inline-flex items-center gap-1.5 text-xs text-[#634431] hover:text-[#2B211D] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Website Pelanggan
          </button>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="min-h-screen bg-[#F5EBDD]/55 flex items-center justify-center p-6">
        <div className="w-full max-w-md border border-[#E6DAC9] bg-[#FFFCF7] p-8 text-center">
          <h1 className="font-editorial text-3xl text-[#2B211D] mb-2">Akses Belum Diberikan</h1>
          <p className="text-sm text-[#6E5A4D] mb-4 leading-relaxed">
            Akun <span className="font-medium text-[#2B211D]">{user.email}</span> belum terdaftar sebagai Owner, Admin, atau Cashier JANNOR.
          </p>
          <p className="text-[11px] font-mono bg-[#F5EBDD] px-3 py-2 text-[#57453A] mb-6 break-all">
            UID Anda: {user.uid}
          </p>
          <p className="text-xs text-[#6E5A4D] mb-6">
            Berikan UID di atas kepada Owner untuk ditambahkan di menu Account Settings.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 py-2.5 border border-[#DFD2C0] text-xs cursor-pointer"
            >
              Keluar
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="flex-1 py-2.5 bg-[#2B211D] text-[#FFFCF7] text-xs cursor-pointer"
            >
              Website Pelanggan
            </button>
          </div>
        </div>
      </div>
    );
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const currentNav = allowedNav.find((n) => n.id === activeTab) || allowedNav[0];
  const staffName = user.displayName || user.email || 'Staff';

  return (
    <div className="min-h-screen bg-[#F5EBDD]/30 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-[#2B211D] text-[#F5EBDD] flex-col sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#F5EBDD]/12">
          <BrandMark brandName={settings.brandName} logoUrl={settings.logoUrl} light className="text-2xl" />
          <p className="text-[11px] text-[#D9BFA1] mt-1 capitalize">
            {role} · Operasional Café
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const active = currentNav.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer text-left ${
                  active
                    ? 'bg-[#634431] text-[#FFFCF7]'
                    : 'text-[#D9BFA1] hover:bg-[#F5EBDD]/8 hover:text-[#FFFCF7]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F5EBDD]/12">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#D9BFA1]/40 text-xs text-[#F5EBDD] hover:bg-[#F5EBDD]/10 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Lihat Website Pelanggan
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-[#2B211D]/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 bg-[#2B211D] text-[#F5EBDD] h-full flex flex-col">
            <div className="px-5 py-4 border-b border-[#F5EBDD]/12 flex items-center justify-between">
              <BrandMark brandName={settings.brandName} light className="text-xl" />
              <button type="button" onClick={() => setSidebarOpen(false)} className="text-[#F5EBDD]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {allowedNav.map((item) => {
                const Icon = item.icon;
                const active = currentNav.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium cursor-pointer text-left ${
                      active ? 'bg-[#634431] text-[#FFFCF7]' : 'text-[#D9BFA1]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#F5EBDD]/12">
              <button
                type="button"
                onClick={onBackToStorefront}
                className="w-full py-2 border border-[#D9BFA1]/40 text-xs text-[#F5EBDD]"
              >
                Website Pelanggan
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-[#FFFCF7] border-b border-[#E6DAC9] px-5 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi dashboard"
              className="lg:hidden w-9 h-9 border border-[#E6DAC9] flex items-center justify-center text-[#2B211D] cursor-pointer"
            >
              <MenuIcon className="w-4 h-4" />
            </button>
            <h1 className="font-editorial text-2xl text-[#2B211D] truncate">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-medium text-[#2B211D] truncate max-w-[160px]">
                {staffName}
              </p>
              <p className="text-[11px] text-[#6E5A4D] capitalize">{role}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('pos')}
              className="px-3.5 py-1.5 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] whitespace-nowrap cursor-pointer"
            >
              Kasir / POS
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1440px] w-full mx-auto">
          {currentNav.id === 'overview' && (
            <OverviewView
              orders={orders}
              menuItems={menuItems}
              isEmptyDb={isEmptyDb}
              canSeed={role === 'owner' || role === 'admin'}
              seeding={seeding}
              onSeed={handleSeed}
              onNavigate={setActiveTab}
            />
          )}
          {currentNav.id === 'orders' && (
            <OrdersView
              orders={orders}
              userRole={role}
              staffName={staffName}
              staffUid={user.uid}
              onPrintReceipt={setReceiptOrder}
            />
          )}
          {currentNav.id === 'menu' && (
            <MenuManagementView
              menuItems={menuItems}
              categories={categories}
              isEmptyDb={isEmptyDb}
              seeding={seeding}
              onSeed={handleSeed}
              onRefresh={onRefreshCatalog}
            />
          )}
          {currentNav.id === 'categories' && (
            <CategoryManagementView
              categories={categories}
              onRefresh={onRefreshCatalog}
            />
          )}
          {currentNav.id === 'pos' && (
            <PosView
              categories={categories}
              menuItems={menuItems}
              tables={tables}
              settings={settings}
              staffName={staffName}
              staffUid={user.uid}
              onTransactionComplete={(order) => {
                setReceiptOrder(order);
                onRefreshCatalog();
              }}
            />
          )}
          {currentNav.id === 'tables' && (
            <TableManagementView
              tables={tables}
              orders={orders}
              userRole={role}
              onRefresh={onRefreshCatalog}
            />
          )}
          {currentNav.id === 'customers' && <CustomersView orders={orders} />}
          {currentNav.id === 'reports' && <ReportsView orders={orders} />}
          {currentNav.id === 'transactions' && (
            <TransactionsView
              orders={orders}
              userRole={role}
              staffName={staffName}
              staffUid={user.uid}
              onPrintReceipt={setReceiptOrder}
            />
          )}
          {currentNav.id === 'gallery' && (
            <GalleryManagementView gallery={gallery} onRefresh={onRefreshCatalog} />
          )}
          {currentNav.id === 'settings' && (
            <SettingsView settings={settings} onSaved={onSettingsUpdated} />
          )}
          {currentNav.id === 'account' && (
            <AccountSettingsView
              uid={user.uid}
              email={user.email || ''}
              displayName={staffName}
              role={role}
              onSignOut={handleSignOut}
            />
          )}
        </main>
      </div>

      <ReceiptModal
        order={receiptOrder}
        settings={settings}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
};
