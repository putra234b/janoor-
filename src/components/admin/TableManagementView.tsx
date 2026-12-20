import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Plus, QrCode, Trash2, X } from 'lucide-react';
import { CafeTableDoc, OrderDoc, StaffRoleType } from '../../types';
import { getTableOrderUrl } from '../../lib/format';
import {
  removeTable,
  saveTable,
  updateTableOccupancy,
} from '../../lib/firestoreService';

interface TableManagementViewProps {
  tables: CafeTableDoc[];
  orders: OrderDoc[];
  userRole: StaffRoleType;
  onRefresh: () => void;
}

export const TableManagementView: React.FC<TableManagementViewProps> = ({
  tables,
  orders,
  userRole,
  onRefresh,
}) => {
  const canEditStructure = userRole === 'owner' || userRole === 'admin';
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');
  const [area, setArea] = useState('Indoor');
  const [capacity, setCapacity] = useState('4');
  const [saving, setSaving] = useState(false);

  const [qrTable, setQrTable] = useState<CafeTableDoc | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!qrTable) {
      setQrDataUrl('');
      return;
    }
    const url = getTableOrderUrl(qrTable.code);
    QRCode.toDataURL(url, {
      width: 360,
      margin: 2,
      color: { dark: '#2B211D', light: '#FFFCF7' },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [qrTable]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !label.trim()) return;
    setSaving(true);
    try {
      await saveTable({
        code: code.trim().toUpperCase(),
        label: label.trim(),
        area: area.trim(),
        capacity: Number(capacity) || 2,
        status: 'available',
        activeOrderId: '',
      });
      setModalOpen(false);
      setCode('');
      setLabel('');
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (tbl: CafeTableDoc) => {
    try {
      const next = tbl.status === 'occupied' ? 'available' : 'occupied';
      await updateTableOccupancy(tbl.id, next, next === 'available' ? '' : tbl.activeOrderId);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeTable(id);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const getLinkedOrder = (tbl: CafeTableDoc) => {
    if (!tbl.activeOrderId) return null;
    return orders.find((o) => o.id === tbl.activeOrderId) || null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6E5A4D]">
          Setiap meja memiliki QR Code unik yang otomatis membuka menu pemesanan dengan nomor meja teridentifikasi.
        </p>
        {canEditStructure && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Meja
          </button>
        )}
      </div>

      {tables.length === 0 ? (
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] py-14 text-center text-xs text-[#6E5A4D]">
          Belum ada data meja. Tambahkan meja atau muat katalog awal dari menu Overview.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tables.map((tbl) => {
            const linked = getLinkedOrder(tbl);
            const occupied = tbl.status === 'occupied';
            return (
              <div
                key={tbl.id}
                className="border border-[#E6DAC9] bg-[#FFFCF7] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-[#6E5A4D]">{tbl.code}</p>
                      <h3 className="font-editorial text-2xl text-[#2B211D] mt-0.5">{tbl.label}</h3>
                      <p className="text-xs text-[#6E5A4D] mt-1">
                        {tbl.area || 'Umum'} · Kapasitas {tbl.capacity} orang
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 text-[11px] font-medium ${
                        occupied
                          ? 'bg-[#F7ECDA] text-[#8C5B1A]'
                          : 'bg-[#E5F2EB] text-[#1E6040]'
                      }`}
                    >
                      {occupied ? 'Occupied' : 'Available'}
                    </span>
                  </div>
                  {linked && (
                    <p className="text-xs text-[#57453A] mt-3 pt-3 border-t border-[#EFE5D7]">
                      Order aktif:{' '}
                      <span className="font-mono font-medium">{linked.orderNumber}</span> ·{' '}
                      {linked.customerName}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EFE5D7] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(tbl)}
                      className="px-3 py-1.5 border border-[#DFD2C0] text-xs text-[#2B211D] hover:bg-[#F5EBDD] cursor-pointer"
                    >
                      {occupied ? 'Kosongkan' : 'Tandai Terisi'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrTable(tbl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2B211D] text-[#FFFCF7] text-xs hover:bg-[#634431] cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      QR
                    </button>
                  </div>
                  {canEditStructure && (
                    <button
                      type="button"
                      onClick={() => handleDelete(tbl.id)}
                      aria-label={`Hapus ${tbl.label}`}
                      className="p-1.5 text-[#8E7B6D] hover:text-[#8E2A2A] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Table Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B211D]/60">
          <div className="bg-[#FFFCF7] border border-[#E6DAC9] w-full max-w-sm">
            <div className="px-5 py-4 border-b border-[#E6DAC9] flex items-center justify-between">
              <h3 className="font-editorial text-2xl text-[#2B211D]">Tambah Meja</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center border border-[#E6DAC9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2B211D] mb-1">Kode</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    placeholder="T07"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2B211D] mb-1">Kapasitas</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">Label Meja</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  placeholder="Meja 07"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F5EBDD]/40 border border-[#DFD2C0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2B211D] mb-1">Area</label>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="Indoor / Outdoor / Lounge"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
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
                  {saving ? 'Menyimpan...' : 'Simpan Meja'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Code Preview Modal */}
      {qrTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B211D]/65">
          <div className="bg-[#FFFCF7] border border-[#E6DAC9] w-full max-w-sm p-6 text-center relative">
            <button
              type="button"
              onClick={() => setQrTable(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center border border-[#E6DAC9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <p className="font-editorial text-xl tracking-[0.18em] uppercase text-[#2B211D]">
              JANNOR
            </p>
            <h3 className="font-editorial italic text-3xl text-[#634431] mt-1">
              {qrTable.label}
            </h3>
            <p className="text-xs text-[#6E5A4D] mt-1">
              Scan untuk melihat menu &amp; memesan langsung dari meja ini
            </p>
            <div className="my-5 flex justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code ${qrTable.label}`}
                  className="w-56 h-56 border border-[#E6DAC9] bg-[#FFFCF7]"
                />
              ) : (
                <div className="w-56 h-56 bg-[#EFE5D7] flex items-center justify-center text-xs text-[#6E5A4D]">
                  Menyiapkan QR Code...
                </div>
              )}
            </div>
            <p className="text-[11px] font-mono text-[#6E5A4D] break-all mb-4">
              {getTableOrderUrl(qrTable.code)}
            </p>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={`JANNOR-QR-${qrTable.code}.png`}
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium hover:bg-[#634431] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh PNG QR Code
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
