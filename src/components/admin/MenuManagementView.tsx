import React, { useState } from 'react';
import { Database, Edit2, Plus, Star, Trash2, X } from 'lucide-react';
import { CategoryDoc, MenuItemDoc } from '../../types';
import { formatIDR } from '../../lib/format';
import { removeMenuItem, saveMenuItem } from '../../lib/firestoreService';
import { SafeImage } from '../SafeImage';

interface MenuManagementViewProps {
  menuItems: MenuItemDoc[];
  categories: CategoryDoc[];
  isEmptyDb: boolean;
  seeding: boolean;
  onSeed: () => void;
  onRefresh: () => void;
}

const EMPTY_FORM = {
  id: '',
  name: '',
  categoryId: '',
  price: '',
  description: '',
  imageUrl: '',
  available: true,
  isSignature: false,
  sortOrder: '1',
};

export const MenuManagementView: React.FC<MenuManagementViewProps> = ({
  menuItems,
  categories,
  isEmptyDb,
  seeding,
  onSeed,
  onRefresh,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id || '',
      sortOrder: String(menuItems.length + 1),
    });
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (item: MenuItemDoc) => {
    setForm({
      id: item.id,
      name: item.name,
      categoryId: item.categoryId,
      price: String(item.price),
      description: item.description,
      imageUrl: item.imageUrl,
      available: item.available,
      isSignature: item.isSignature,
      sortOrder: String(item.sortOrder),
    });
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cat = categories.find((c) => c.id === form.categoryId);
    if (!form.name.trim()) {
      setErrorMsg('Nama menu wajib diisi.');
      return;
    }
    if (!cat) {
      setErrorMsg('Pilih kategori menu terlebih dahulu.');
      return;
    }
    setSaving(true);
    try {
      await saveMenuItem({
        id: form.id || undefined,
        name: form.name.trim(),
        categoryId: cat.id,
        categoryName: cat.name,
        price: Math.max(0, Number(form.price) || 0),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        available: form.available,
        isSignature: form.isSignature,
        sortOrder: Number(form.sortOrder) || 0,
      });
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      console.error(err);
      setErrorMsg('Gagal menyimpan menu. Pastikan Anda masuk sebagai Admin/Owner.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: MenuItemDoc) => {
    try {
      await removeMenuItem(item.id);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggle = async (item: MenuItemDoc, field: 'available' | 'isSignature') => {
    try {
      await saveMenuItem({
        id: item.id,
        name: item.name,
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        price: item.price,
        description: item.description,
        imageUrl: item.imageUrl,
        available: field === 'available' ? !item.available : item.available,
        isSignature: field === 'isSignature' ? !item.isSignature : item.isSignature,
        sortOrder: item.sortOrder,
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6E5A4D]">
          Perubahan menu langsung tersinkron ke halaman pelanggan dan sistem kasir.
        </p>
        <div className="flex items-center gap-2">
          {isEmptyDb && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeed}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[#D9BFA1] bg-[#F5EBDD] text-[#2B211D] text-xs font-medium cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Memuat...' : 'Muat Katalog Awal'}
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            disabled={categories.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Menu
          </button>
        </div>
      </div>

      <div className="border border-[#E6DAC9] bg-[#FFFCF7] overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#EFE5D7] text-left text-xs text-[#6E5A4D]">
              <th className="py-3 px-4 font-medium">Produk</th>
              <th className="py-3 px-3 font-medium">Kategori</th>
              <th className="py-3 px-3 font-medium text-right">Harga</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-3 font-medium">Signature</th>
              <th className="py-3 px-4 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE5D7]">
            {menuItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-xs text-[#6E5A4D]">
                  Belum ada menu tersimpan. Tambahkan kategori &amp; menu baru atau muat katalog awal.
                </td>
              </tr>
            ) : (
              menuItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#F5EBDD]/30">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 bg-[#EFE5D7] shrink-0 overflow-hidden">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          fallbackLabel={item.name.slice(0, 2)}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[#2B211D] truncate">{item.name}</p>
                        <p className="text-[11px] text-[#6E5A4D] truncate max-w-[260px]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#57453A]">{item.categoryName}</td>
                  <td className="py-3 px-3 font-mono text-xs text-right tabular-nums text-[#2B211D]">
                    {formatIDR(item.price)}
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => handleToggle(item, 'available')}
                      className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        item.available
                          ? 'bg-[#E5F2EB] text-[#1E6040]'
                          : 'bg-[#F7E6E6] text-[#8E2A2A]'
                      }`}
                    >
                      {item.available ? 'Tersedia' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => handleToggle(item, 'isSignature')}
                      className={`inline-flex items-center gap-1 text-xs cursor-pointer ${
                        item.isSignature ? 'text-[#634431] font-medium' : 'text-[#B8A18B]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${item.isSignature ? 'fill-[#634431]' : ''}`} />
                      {item.isSignature ? 'Unggulan' : 'Standar'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Ubah ${item.name}`}
                      className="p-1.5 text-[#57453A] hover:text-[#2B211D] cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label={`Hapus ${item.name}`}
                      className="p-1.5 text-[#8E7B6D] hover:text-[#8E2A2A] cursor-pointer ml-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B211D]/60">
          <div className="bg-[#FFFCF7] border border-[#E6DAC9] w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#E6DAC9] flex items-center justify-between">
              <h3 className="font-editorial text-2xl text-[#2B211D]">
                {form.id ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center border border-[#E6DAC9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">Nama Produk</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2B211D] mb-1">Kategori</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2B211D] mb-1">Harga (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">
                  URL Foto Produk (opsional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="/src/assets/images/... atau https://..."
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 items-center">
                <div>
                  <label className="block text-xs font-medium text-[#2B211D] mb-1">Urutan</label>
                  <input
                    type="number"
                    min={0}
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#2B211D] pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) => setForm({ ...form, available: e.target.checked })}
                  />
                  Tersedia
                </label>
                <label className="flex items-center gap-2 text-xs text-[#2B211D] pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isSignature}
                    onChange={(e) => setForm({ ...form, isSignature: e.target.checked })}
                  />
                  Signature
                </label>
              </div>

              {errorMsg && <p className="text-xs text-[#8E2A2A]">{errorMsg}</p>}

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#DFD2C0] text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
