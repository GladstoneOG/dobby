'use client';

import React, { useEffect, useState } from 'react';
import { requestWithAuth, UserResponse } from '@/lib/api';

interface Role {
  roleId: string;
  roleName: string;
  roleCode: string;
}

interface Unit {
  unitId: string;
  unitName: string;
  unitCode: string;
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersData, rolesData] = await Promise.all([
        requestWithAuth('/api/admin/users'),
        requestWithAuth('/api/admin/roles'),
      ]);

      // Mock units since it's initial MVP
      const mockUnits: Unit[] = [
        { unitId: 'u1', unitName: 'Divisi IT Support', unitCode: 'IT_SUPPORT' },
        { unitId: 'u2', unitName: 'Unit Farmasi Carolus', unitCode: 'FARMASI' },
        { unitId: 'u3', unitName: 'Instalasi Gawat Darurat (UGD)', unitCode: 'IGD' },
      ];

      setUsers(usersData);
      setRoles(rolesData);
      setUnits(mockUnits);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data pengguna.');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingUserId(null);
    setUsername('');
    setEmail('');
    setFullName('');
    setPassword('');
    setPhone('');
    setSelectedUnitId('');
    setSelectedRoleIds([]);
    setShowModal(true);
  };

  const openEditModal = (user: UserResponse) => {
    setEditingUserId(user.userId);
    setUsername(user.username);
    setEmail(user.email);
    setFullName(user.fullName);
    setPassword(''); // leave blank unless changing
    setPhone(user.phone || '');
    setSelectedUnitId(user.unit?.unitId || '');
    
    // Find matching role IDs from roleCode
    const roleIds = user.roles.map(code => {
      const match = roles.find(r => r.roleCode === code);
      return match ? match.roleId : '';
    }).filter(id => id !== '');
    
    setSelectedRoleIds(roleIds);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        username,
        email,
        fullName,
        password: password || undefined,
        phone,
        unitId: selectedUnitId || null,
        roleIds: selectedRoleIds,
      };

      if (editingUserId) {
        await requestWithAuth(`/api/admin/users/${editingUserId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await requestWithAuth('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan data pengguna.');
    }
  };

  const handleDeactivate = async (userId: string) => {
    if (!confirm('Apakah Anda yakin ingin menonaktifkan pengguna ini?')) return;
    try {
      await requestWithAuth(`/api/admin/users/${userId}`, {
        method: 'DELETE',
      });
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Gagal menonaktifkan pengguna.');
    }
  };

  const handleRoleToggle = (roleId: string) => {
    if (selectedRoleIds.includes(roleId)) {
      setSelectedRoleIds(selectedRoleIds.filter(id => id !== roleId));
    } else {
      setSelectedRoleIds([...selectedRoleIds, roleId]);
    }
  };

  if (loading) return <div className="text-slate-400 text-sm">Memuat data pengguna...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-white">Manajemen Pengguna</h1>
          <p className="text-xs text-slate-500 mt-1">Kelola data staff, penugasan unit, dan otorisasi role</p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-all shadow-md shadow-violet-500/10 flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Tambah Pengguna
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider bg-slate-900/20">
              <th className="px-6 py-4">Nama Lengkap</th>
              <th className="px-6 py-4">Username & Email</th>
              <th className="px-6 py-4">Unit Kerja</th>
              <th className="px-6 py-4">Peran (Role)</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-850 text-sm text-slate-300">
            {users.map((user) => (
              <tr key={user.userId} className="hover:bg-slate-900/20 transition-colors">
                <td className="px-6 py-4 font-bold text-white">{user.fullName}</td>
                <td className="px-6 py-4">
                  <div>{user.username}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{user.email}</div>
                </td>
                <td className="px-6 py-4">
                  {user.unit ? (
                    <span className="px-2 py-1 rounded bg-slate-800 border border-slate-750 text-xs text-slate-400">
                      {user.unit.unitName}
                    </span>
                  ) : (
                    <span className="text-slate-600">-</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-1.5 flex-wrap">
                    {user.roles.map((role) => (
                      <span key={role} className="px-2 py-0.5 rounded bg-violet-950/30 border border-violet-900/30 text-[10px] font-bold text-violet-400 uppercase">
                        {role}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold ${
                    user.isActive
                      ? 'bg-emerald-950/30 text-emerald-400 border border-emerald-900/30'
                      : 'bg-slate-950 text-slate-600 border border-slate-850'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                    {user.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-3">
                    <button
                      onClick={() => openEditModal(user)}
                      className="text-slate-400 hover:text-white transition-colors"
                      title="Edit"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    {user.isActive && (
                      <button
                        onClick={() => handleDeactivate(user.userId)}
                        className="text-slate-500 hover:text-red-400 transition-colors"
                        title="Deactivate"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                        </svg>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CRUD Modal Dialog */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/60">
              <h3 className="font-bold text-white text-base">
                {editingUserId ? 'Edit Akun Pengguna' : 'Tambah Pengguna Baru'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-500 hover:text-slate-350">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500 transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500 transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Password {editingUserId && '(Kosongkan jika tidak diubah)'}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500 transition-all"
                    required={!editingUserId}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Nomor Telepon
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Unit Kerja
                </label>
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-300 outline-none focus:border-violet-500 transition-all"
                >
                  <option value="">-- Pilih Unit --</option>
                  {units.map(unit => (
                    <option key={unit.unitId} value={unit.unitId}>{unit.unitName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Hak Akses Peran (Roles)
                </label>
                <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  {roles.map((role) => {
                    const isChecked = selectedRoleIds.includes(role.roleId);
                    return (
                      <label key={role.roleId} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleRoleToggle(role.roleId)}
                          className="rounded border-slate-800 text-violet-600 focus:ring-violet-500/20 bg-slate-900 w-4 h-4"
                        />
                        {role.roleName}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-xs font-bold text-slate-400 hover:bg-slate-800/50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-bold text-white hover:bg-violet-500 shadow-md shadow-violet-500/10"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
