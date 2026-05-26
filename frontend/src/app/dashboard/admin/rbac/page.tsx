'use client';

import React, { useEffect, useState } from 'react';
import { requestWithAuth } from '@/lib/api';

interface Role {
  roleId: string;
  roleName: string;
  roleCode: string;
  description?: string;
}

interface Route {
  routeId: string;
  routePath: string;
  httpMethod: string;
  routeName: string;
  module: string;
}

interface Menu {
  menuId: string;
  menuName: string;
  menuCode: string;
}

interface MenuAccessInput {
  menuId: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

export default function RBACManagementPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'routes' | 'menus'>('routes');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Matrix states
  const [selectedRouteIds, setSelectedRouteIds] = useState<string[]>([]);
  const [menuMatrix, setMenuMatrix] = useState<Record<string, MenuAccessInput>>({});

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    if (selectedRoleId) {
      loadRoleMatrix(selectedRoleId);
    }
  }, [selectedRoleId]);

  const fetchMetadata = async () => {
    try {
      setLoading(true);
      const [rolesData, routesData, menusData] = await Promise.all([
        requestWithAuth('/api/admin/roles'),
        requestWithAuth('/api/admin/routes'),
        requestWithAuth('/api/admin/menus'),
      ]);

      setRoles(rolesData);
      setRoutes(routesData);
      setMenus(menusData);

      if (rolesData.length > 0) {
        setSelectedRoleId(rolesData[0].roleId);
      }
    } catch (err: any) {
      alert('Gagal memuat metadata RBAC: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadRoleMatrix = async (roleId: string) => {
    try {
      setLoading(true);
      
      // Get role detail (which has routes list)
      const roleDetails = await requestWithAuth(`/api/admin/roles`);
      const currentRole = roleDetails.find((r: any) => r.roleId === roleId);
      
      // If backend role endpoint returns routes relation, load it
      const currentRoutes = currentRole?.routes?.map((r: any) => r.routeId) || [];
      setSelectedRouteIds(currentRoutes);

      // Construct default/mock menu matrix first
      const initialMatrix: Record<string, MenuAccessInput> = {};
      menus.forEach(menu => {
        initialMatrix[menu.menuId] = {
          menuId: menu.menuId,
          canView: false,
          canCreate: false,
          canEdit: false,
          canDelete: false,
          canExport: false
        };
      });

      setMenuMatrix(initialMatrix);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRouteToggle = (routeId: string) => {
    if (selectedRouteIds.includes(routeId)) {
      setSelectedRouteIds(selectedRouteIds.filter(id => id !== routeId));
    } else {
      setSelectedRouteIds([...selectedRouteIds, routeId]);
    }
  };

  const handleMenuPermToggle = (menuId: string, permission: keyof Omit<MenuAccessInput, 'menuId'>) => {
    const current = menuMatrix[menuId] || {
      menuId,
      canView: false,
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canExport: false
    };

    setMenuMatrix({
      ...menuMatrix,
      [menuId]: {
        ...current,
        [permission]: !current[permission]
      }
    });
  };

  const saveRouteMatrix = async () => {
    if (!selectedRoleId) return;
    try {
      setSaving(true);
      await requestWithAuth(`/api/admin/roles/${selectedRoleId}/routes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ routeIds: selectedRouteIds }),
      });
      alert('Matriks rute API berhasil disimpan. Cache otorisasi Redis telah disegarkan!');
    } catch (err: any) {
      alert('Gagal menyimpan rute: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveMenuMatrix = async () => {
    if (!selectedRoleId) return;
    try {
      setSaving(true);
      const payload = Object.values(menuMatrix);
      await requestWithAuth(`/api/admin/roles/${selectedRoleId}/menus`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      alert('Matriks menu aplikasi berhasil disimpan.');
    } catch (err: any) {
      alert('Gagal menyimpan menu: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && roles.length === 0) return <div className="text-slate-400 text-sm">Memuat konfigurasi...</div>;

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold text-white">Konfigurasi Dynamic RBAC</h1>
        <p className="text-xs text-slate-500 mt-1">Konfigurasi hak akses menu UI dan endpoint API backend secara real-time</p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Role Selector Sidebar */}
        <div className="w-full md:w-64 space-y-2">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Pilih Peran (Role)</label>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-1">
            {roles.map(role => (
              <button
                key={role.roleId}
                onClick={() => setSelectedRoleId(role.roleId)}
                className={`w-full text-left px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                  selectedRoleId === role.roleId
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-500/10'
                    : 'text-slate-400 hover:bg-slate-850 hover:text-slate-200'
                }`}
              >
                {role.roleName}
              </button>
            ))}
          </div>
        </div>

        {/* Matrix Configuration Area */}
        <div className="flex-1 bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-lg flex flex-col">
          {/* Tab Selection */}
          <div className="border-b border-slate-800 bg-slate-900/40 flex justify-between items-center px-6 py-2">
            <div className="flex gap-4">
              <button
                onClick={() => setActiveTab('routes')}
                className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'routes'
                    ? 'border-violet-500 text-violet-400'
                    : 'border-transparent text-slate-500 hover:text-slate-350'
                }`}
              >
                Matriks Rute API
              </button>
              <button
                onClick={() => setActiveTab('menus')}
                className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'menus'
                    ? 'border-violet-500 text-violet-400'
                    : 'border-transparent text-slate-500 hover:text-slate-350'
                }`}
              >
                Matriks Menu Aplikasi
              </button>
            </div>
            
            <button
              onClick={activeTab === 'routes' ? saveRouteMatrix : saveMenuMatrix}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-xs transition-all shadow-md shadow-violet-500/10"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>

          <div className="p-6 flex-1 min-h-[400px]">
            {/* TAB 1: ROUTES */}
            {activeTab === 'routes' && (
              <div className="space-y-4">
                <div className="text-xs text-slate-500 leading-relaxed mb-4">
                  Beri tanda centang pada endpoint API yang diizinkan untuk diakses oleh role ini. Permintaan di luar daftar ini akan diblokir dengan HTTP 403 Forbidden.
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {routes.map(route => {
                    const isChecked = selectedRouteIds.includes(route.routeId);
                    return (
                      <label
                        key={route.routeId}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                          isChecked
                            ? 'bg-violet-950/20 border-violet-850 text-slate-200'
                            : 'bg-slate-950/40 border-slate-850 text-slate-500 hover:text-slate-350'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleRouteToggle(route.routeId)}
                          className="rounded border-slate-800 text-violet-600 focus:ring-violet-500/20 bg-slate-900 w-4 h-4"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              route.httpMethod === 'GET' ? 'bg-blue-950 text-blue-400 border border-blue-900/30' :
                              route.httpMethod === 'POST' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/30' :
                              route.httpMethod === 'PUT' ? 'bg-amber-950 text-amber-400 border border-amber-900/30' :
                              'bg-rose-950 text-rose-400 border border-rose-900/30'
                            }`}>
                              {route.httpMethod}
                            </span>
                            <span className="text-xs font-bold text-slate-300">{route.routeName}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono mt-1 block">{route.routePath}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: MENUS */}
            {activeTab === 'menus' && (
              <div className="space-y-4">
                <div className="text-xs text-slate-500 leading-relaxed mb-4">
                  Tentukan level aksi menu UI yang diizinkan untuk peran ini.
                </div>
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-950/40">
                        <th className="px-6 py-3">Menu Name</th>
                        <th className="px-4 py-3 text-center">View</th>
                        <th className="px-4 py-3 text-center">Create</th>
                        <th className="px-4 py-3 text-center">Edit</th>
                        <th className="px-4 py-3 text-center">Delete</th>
                        <th className="px-4 py-3 text-center">Export</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 text-xs text-slate-300">
                      {menus.map(menu => {
                        const matrix = menuMatrix[menu.menuId] || {
                          menuId: menu.menuId,
                          canView: false,
                          canCreate: false,
                          canEdit: false,
                          canDelete: false,
                          canExport: false
                        };
                        return (
                          <tr key={menu.menuId} className="hover:bg-slate-900/10">
                            <td className="px-6 py-4 font-bold text-white">{menu.menuName}</td>
                            <td className="px-4 py-4 text-center">
                              <input
                                type="checkbox"
                                checked={matrix.canView}
                                onChange={() => handleMenuPermToggle(menu.menuId, 'canView')}
                                className="rounded border-slate-800 text-violet-600 focus:ring-violet-500/20 bg-slate-900 w-4.5 h-4.5"
                              />
                            </td>
                            <td className="px-4 py-4 text-center">
                              <input
                                type="checkbox"
                                checked={matrix.canCreate}
                                onChange={() => handleMenuPermToggle(menu.menuId, 'canCreate')}
                                className="rounded border-slate-800 text-violet-600 focus:ring-violet-500/20 bg-slate-900 w-4.5 h-4.5"
                              />
                            </td>
                            <td className="px-4 py-4 text-center">
                              <input
                                type="checkbox"
                                checked={matrix.canEdit}
                                onChange={() => handleMenuPermToggle(menu.menuId, 'canEdit')}
                                className="rounded border-slate-800 text-violet-600 focus:ring-violet-500/20 bg-slate-900 w-4.5 h-4.5"
                              />
                            </td>
                            <td className="px-4 py-4 text-center">
                              <input
                                type="checkbox"
                                checked={matrix.canDelete}
                                onChange={() => handleMenuPermToggle(menu.menuId, 'canDelete')}
                                className="rounded border-slate-800 text-violet-600 focus:ring-violet-500/20 bg-slate-900 w-4.5 h-4.5"
                              />
                            </td>
                            <td className="px-4 py-4 text-center">
                              <input
                                type="checkbox"
                                checked={matrix.canExport}
                                onChange={() => handleMenuPermToggle(menu.menuId, 'canExport')}
                                className="rounded border-slate-800 text-violet-600 focus:ring-violet-500/20 bg-slate-900 w-4.5 h-4.5"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
