import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { GalleryItemDoc } from '../../types';
import { removeGalleryItem, saveGalleryItem } from '../../lib/firestoreService';
import { SafeImage } from '../SafeImage';

interface GalleryManagementViewProps {
  gallery: GalleryItemDoc[];
  onRefresh: () => void;
}

export const GalleryManagementView: React.FC<GalleryManagementViewProps> = ({
  gallery,
  onRefresh,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) return;
    setSaving(true);
    try {
      await saveGalleryItem({
        title: title.trim(),
        caption: caption.trim(),
        imageUrl: imageUrl.trim(),
        sortOrder: gallery.length + 1,
        active: true,
      });
      setModalOpen(false);
      setTitle('');
      setCaption('');
      setImageUrl('');
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeGalleryItem(id);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#6E5A4D]">
          Kelola foto suasana dan sajian yang tampil pada section galeri pelanggan.
        </p>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Foto
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {gallery.map((gal) => (
          <div key={gal.id} className="border border-[#E6DAC9] bg-[#FFFCF7] flex flex-col">
            <div className="aspect-[4/5] bg-[#EFE5D7] overflow-hidden">
              <SafeImage
                src={gal.imageUrl}
                alt={gal.title}
                fallbackLabel={gal.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3.5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#2B211D] truncate">{gal.title}</p>
                <p className="text-xs text-[#6E5A4D] line-clamp-2 mt-0.5">{gal.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(gal.id)}
                className="p-1 text-[#8E7B6D] hover:text-[#8E2A2A] cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B211D]/60">
          <div className="bg-[#FFFCF7] border border-[#E6DAC9] w-full max-w-md">
            <div className="px-5 py-4 border-b border-[#E6DAC9] flex items-center justify-between">
              <h3 className="font-editorial text-2xl text-[#2B211D]">Tambah Foto Galeri</h3>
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
                <label className="block text-xs font-medium text-[#2B211D] mb-1">Judul</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">Keterangan</label>
                <input
                  type="text"
                  maxLength={240}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">URL Gambar</label>
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... atau /src/assets/images/..."
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                />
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
                  {saving ? 'Menyimpan...' : 'Simpan Foto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
