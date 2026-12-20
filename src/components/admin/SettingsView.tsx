import React, { useEffect, useState } from 'react';
import { SiteSettingsDoc } from '../../types';
import { saveSiteSettings } from '../../lib/firestoreService';

interface SettingsViewProps {
  settings: SiteSettingsDoc;
  onSaved: (next: SiteSettingsDoc) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onSaved }) => {
  const [form, setForm] = useState<SiteSettingsDoc>(settings);
  const [paymentsText, setPaymentsText] = useState(settings.enabledPayments.join(', '));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setForm(settings);
    setPaymentsText(settings.enabledPayments.join(', '));
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const enabledPayments = paymentsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const next: SiteSettingsDoc = {
      ...form,
      enabledPayments: enabledPayments.length > 0 ? enabledPayments : ['Cash', 'QRIS'],
    };
    try {
      await saveSiteSettings(next);
      onSaved(next);
      setMsg('Pengaturan berhasil disimpan dan diterapkan ke website.');
    } catch (err) {
      console.error(err);
      setMsg('Gagal menyimpan pengaturan. Pastikan akun memiliki akses Admin/Owner.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#2B211D] pb-3 border-b border-[#EFE5D7]">
          Identitas Brand &amp; Hero
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">Nama Brand</label>
            <input
              type="text"
              maxLength={60}
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">
              URL Logo Asli (opsional)
            </label>
            <input
              type="text"
              maxLength={500}
              placeholder="Kosongkan untuk wordmark JANNOR"
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2B211D] mb-1">Tagline</label>
          <input
            type="text"
            maxLength={160}
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2B211D] mb-1">URL Banner Hero</label>
          <input
            type="text"
            maxLength={500}
            value={form.heroImageUrl}
            onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2B211D] mb-1">Cerita Singkat Brand</label>
          <textarea
            rows={3}
            maxLength={800}
            value={form.storyBody}
            onChange={(e) => setForm({ ...form, storyBody: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0] resize-none"
          />
        </div>
      </div>

      <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#2B211D] pb-3 border-b border-[#EFE5D7]">
          Kontak &amp; Jam Operasional
        </h3>
        <div>
          <label className="block text-xs font-medium text-[#2B211D] mb-1">Alamat Café</label>
          <input
            type="text"
            maxLength={240}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Isi alamat resmi café"
            className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">Telepon</label>
            <input
              type="text"
              maxLength={40}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">WhatsApp</label>
            <input
              type="text"
              maxLength={40}
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">Email</label>
            <input
              type="email"
              maxLength={160}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">Instagram</label>
            <input
              type="text"
              maxLength={100}
              placeholder="@jannor..."
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2B211D] mb-1">Jam Operasional</label>
          <input
            type="text"
            maxLength={160}
            placeholder="Contoh: Setiap hari, 08.00 – 22.00"
            value={form.openingHours}
            onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
          />
        </div>
      </div>

      <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#2B211D] pb-3 border-b border-[#EFE5D7]">
          Pemesanan, Pajak &amp; Pembayaran POS
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center gap-2 text-sm text-[#2B211D] cursor-pointer">
            <input
              type="checkbox"
              checked={form.deliveryEnabled}
              onChange={(e) => setForm({ ...form, deliveryEnabled: e.target.checked })}
            />
            Aktifkan layanan Delivery
          </label>
          <label className="flex items-center gap-2 text-sm text-[#2B211D] cursor-pointer">
            <input
              type="checkbox"
              checked={form.discountEnabled}
              onChange={(e) => setForm({ ...form, discountEnabled: e.target.checked })}
            />
            Aktifkan kolom diskon pada POS
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">
              Ongkos Kirim Delivery (Rp)
            </label>
            <input
              type="number"
              min={0}
              value={form.deliveryFee}
              onChange={(e) => setForm({ ...form, deliveryFee: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm font-mono bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2B211D] mb-1">
              Pajak / PB1 (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={form.taxPercent}
              onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm font-mono bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2B211D] mb-1">
            Metode Pembayaran (pisahkan dengan koma)
          </label>
          <input
            type="text"
            value={paymentsText}
            onChange={(e) => setPaymentsText(e.target.value)}
            placeholder="Cash, QRIS, Debit, Transfer"
            className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2B211D] mb-1">
            Catatan Bawah Struk (Footer Receipt)
          </label>
          <input
            type="text"
            maxLength={200}
            value={form.receiptFooter}
            onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/35 border border-[#DFD2C0]"
          />
        </div>
      </div>

      {msg && (
        <p className="text-xs px-4 py-2.5 bg-[#F5EBDD] text-[#2B211D] border border-[#D9BFA1]">
          {msg}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 bg-[#2B211D] text-[#FFFCF7] text-sm font-medium hover:bg-[#634431] disabled:opacity-50 cursor-pointer"
      >
        {saving ? 'Menyimpan...' : 'Simpan Pengaturan Website'}
      </button>
    </form>
  );
};
