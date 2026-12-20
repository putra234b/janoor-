import React, { useCallback, useEffect, useState } from 'react';
import {
  CafeTableDoc,
  CategoryDoc,
  GalleryItemDoc,
  MenuItemDoc,
  SiteSettingsDoc,
} from './types';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_GALLERY,
  DEFAULT_MENU_ITEMS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TABLES,
} from './lib/constants';
import { testConnection } from './lib/firebase';
import { fetchPublicCatalog, fetchSiteSettings } from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Storefront } from './components/Storefront';
import { AdminApp } from './components/admin/AdminApp';

export default function App() {
  const [view, setView] = useState<'storefront' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'storefront'
  );
  const [settings, setSettings] = useState<SiteSettingsDoc>(DEFAULT_SITE_SETTINGS);
  const [categories, setCategories] = useState<CategoryDoc[]>(DEFAULT_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItemDoc[]>(DEFAULT_MENU_ITEMS);
  const [tables, setTables] = useState<CafeTableDoc[]>(DEFAULT_TABLES);
  const [gallery, setGallery] = useState<GalleryItemDoc[]>(DEFAULT_GALLERY);
  const [isEmptyDb, setIsEmptyDb] = useState(true);
  const [detectedTableCode] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('table') || '').trim().toUpperCase();
  });

  const loadData = useCallback(async (includeInactive = false) => {
    try {
      const [siteSettings, catalog] = await Promise.all([
        fetchSiteSettings(),
        fetchPublicCatalog(includeInactive),
      ]);
      setSettings(siteSettings);
      setIsEmptyDb(catalog.isEmptyDb);
      if (!catalog.isEmptyDb) {
        setCategories(catalog.categories);
        setMenuItems(catalog.menuItems);
        setTables(catalog.tables);
        setGallery(catalog.gallery.length > 0 ? catalog.gallery : DEFAULT_GALLERY);
      } else if (includeInactive) {
        setCategories(catalog.categories);
        setMenuItems(catalog.menuItems);
        setTables(catalog.tables);
        setGallery(catalog.gallery);
      }
    } catch (error) {
      console.warn('Using initial catalog preview:', error);
    }
  }, []);

  useEffect(() => {
    testConnection();
    loadData(false);
  }, [loadData]);

  const openAdmin = () => {
    window.location.hash = '#admin';
    setView('admin');
  };

  const openStorefront = () => {
    window.location.hash = '';
    setView('storefront');
  };

  return (
    <ErrorBoundary>
      {view === 'admin' ? (
        <AdminApp
          settings={settings}
          categories={categories}
          menuItems={menuItems}
          tables={tables}
          gallery={gallery}
          isEmptyDb={isEmptyDb}
          onRefreshCatalog={() => loadData(true)}
          onSettingsUpdated={(next) => setSettings(next)}
          onBackToStorefront={openStorefront}
        />
      ) : (
        <Storefront
          settings={settings}
          categories={categories}
          menuItems={menuItems}
          tables={tables}
          gallery={gallery}
          detectedTableCode={detectedTableCode}
          isPreviewCatalog={isEmptyDb}
          onOpenAdmin={openAdmin}
        />
      )}
    </ErrorBoundary>
  );
}
