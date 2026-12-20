import React, { useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { CategoryDoc } from '../../types';
import { removeCategory, saveCategory } from '../../lib/firestoreService';

interface CategoryManagementViewProps {
  categories: CategoryDoc[];
  onRefresh: () => void;
}

export const CategoryManagementView: React.FC<CategoryManagementViewProps> = ({
  categories,
  onRefresh,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState('');
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditId('');
    setName('');
    setSortOrder(String(categories.length + 1));
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryDoc) => {
    setEditId(cat.id);
    setName(cat.name);
    setSortOrder(String(cat.sortOrder));
    setActive(cat.active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await saveCategory({
        id: editId || undefined,
        name: name.trim(),
        sortOrder: Number(sortOrder) || 0,
        active,
      });
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeCategory(id);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#6E5A4D]">
          Kelola kategori menu yang tampil pada website pelanggan dan filter kasir POS.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Kategori
        </button>
      </div>

      <div className="border border-[#E6DAC9] bg-[#FFFCF7] overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#EFE5D7] text-left text-xs text-[#6E5A4D]">
              <th className="py-3 px-5 font-medium">Urutan</th>
              <th className="py-3 px-3 font-medium">Nama Kategori</th>
              <th className="py-3 px-3 font-medium">Slug</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-5 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE5D7]">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-xs text-[#6E5A4D]">
                  Belum ada kategori. Klik &ldquo;Tambah Kategori&rdquo; untuk memulai.
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-[#F5EBDD]/30">
                  <td className="py-3 px-5 font-mono text-xs tabular-nums">{cat.sortOrder}</td>
                  <td className="py-3 px-3 font-medium text-[#2B211D]">{cat.name}</td>
                  <td className="py-3 px-3 font-mono text-xs text-[#6E5A4D]">{cat.slug}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium ${
                        cat.active ? 'bg-[#E5F2EB] text-[#1E6040]' : 'bg-[#F7E6E6] text-[#8E2A2A]'
                      }`}
                    >
                      {cat.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="p-1.5 text-[#57453A] hover:text-[#2B211D] cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat.id)}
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
          <div className="bg-[#FFFCF7] border border-[#E6DAC9] w-full max-w-sm">
            <div className="px-5 py-4 border-b border-[#E6DAC9] flex items-center justify-between">
              <h3 className="font-editorial text-2xl text-[#2B211D]">
                {editId ? 'Edit Kategori' : 'Tambah Kategori'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center border border-[#E6DAC9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">Nama</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-medium text-[#2B211D] mb-1">Urutan</label>
                  <input
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#2B211D] pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                  />
                  Aktif
                </label>
              </div>
              <div className="pt-2 flex justify-end gap-2">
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
                  className="px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
