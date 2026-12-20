import React, { useEffect, useState } from 'react';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { StaffRoleDoc, StaffRoleType } from '../../types';
import {
  fetchAllStaffRoles,
  removeStaffRole,
  saveStaffRole,
} from '../../lib/firestoreService';

interface AccountSettingsViewProps {
  uid: string;
  email: string;
  displayName: string;
  role: StaffRoleType;
  onSignOut: () => void;
}

export const AccountSettingsView: React.FC<AccountSettingsViewProps> = ({
  uid,
  email,
  displayName,
  role,
  onSignOut,
}) => {
  const isOwner = role === 'owner';
  const [staffList, setStaffList] = useState<StaffRoleDoc[]>([]);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<StaffRoleType>('cashier');
  const [saving, setSaving] = useState(false);

  const loadStaff = async () => {
    if (!isOwner) return;
    try {
      const list = await fetchAllStaffRoles();
      setStaffList(list);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadStaff();
  }, [isOwner]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newEmail.trim() || !newName.trim()) return;
    setSaving(true);
    try {
      await saveStaffRole({
        uid: newUid.trim(),
        email: newEmail.trim(),
        displayName: newName.trim(),
        role: newRole,
        active: true,
        isExisting: staffList.some((s) => s.uid === newUid.trim()),
      });
      setNewUid('');
      setNewEmail('');
      setNewName('');
      await loadStaff();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (targetUid: string) => {
    try {
      await removeStaffRole(targetUid);
      await loadStaff();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#6E5A4D] uppercase tracking-wider">Akun Aktif</p>
          <h3 className="font-editorial text-2xl text-[#2B211D]">{displayName}</h3>
          <p className="text-xs text-[#57453A]">{email}</p>
          <p className="text-xs text-[#634431] font-medium capitalize">Peran: {role}</p>
          <p className="text-[11px] font-mono text-[#8E7B6D] pt-1">UID: {uid}</p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#DFD2C0] text-xs text-[#8E2A2A] hover:bg-[#F7E6E6] cursor-pointer self-start sm:self-center"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar Akun
        </button>
      </div>

      {isOwner && (
        <div className="border border-[#E6DAC9] bg-[#FFFCF7] p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-[#2B211D]">
              Kelola Hak Akses Staf (Owner / Admin / Cashier)
            </h3>
            <p className="text-xs text-[#6E5A4D] mt-1">
              Tambahkan Firebase UID rekan tim untuk memberi akses ke dashboard operasional sesuai peran.
            </p>
          </div>

          <form onSubmit={handleAddStaff} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-5 border-b border-[#EFE5D7]">
            <input
              type="text"
              required
              placeholder="Firebase UID staf"
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              className="px-3 py-2 text-xs font-mono bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
            <input
              type="email"
              required
              placeholder="Email Google staf"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
            <input
              type="text"
              required
              placeholder="Nama lengkap staf"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F5EBDD]/35 border border-[#DFD2C0]"
            />
            <div className="flex gap-2">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as StaffRoleType)}
                className="flex-1 px-3 py-2 text-xs bg-[#F5EBDD]/35 border border-[#DFD2C0]"
              >
                <option value="cashier">Cashier</option>
                <option value="admin">Admin</option>
                <option value="owner">Owner</option>
              </select>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2B211D] text-[#FFFCF7] text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Simpan
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#EFE5D7]">
            {staffList.length === 0 ? (
              <p className="text-xs text-[#6E5A4D] py-4">
                Belum ada akun staf tambahan terdaftar.
              </p>
            ) : (
              staffList.map((s) => (
                <div key={s.uid} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#2B211D]">{s.displayName}</p>
                    <p className="text-xs text-[#6E5A4D]">
                      {s.email} · <span className="capitalize font-medium text-[#634431]">{s.role}</span>
                    </p>
                  </div>
                  {s.uid !== uid && (
                    <button
                      type="button"
                      onClick={() => handleRemove(s.uid)}
                      className="p-1.5 text-[#8E7B6D] hover:text-[#8E2A2A] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
