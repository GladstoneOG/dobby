'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import WYSIWYG from '@/components/wysiwyg';

interface Unit {
  unitId: string;
  unitName: string;
  unitCode: string;
}

interface Service {
  serviceId: string;
  serviceName: string;
}

interface ServiceDetail {
  serviceDetailId: string;
  detailName: string;
}

export default function CreateTicketPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [details, setDetails] = useState<ServiceDetail[]>([]);

  // Form states
  const [isGuest, setIsGuest] = useState(true);
  const [title, setTitle] = useState('');
  const [descriptionHtml, setDescriptionHtml] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedDetailId, setSelectedDetailId] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setIsGuest(false);
      const user = JSON.parse(storedUser);
      setRequesterName(user.fullName);
      setRequesterEmail(user.email);
    }

    // Load master units
    fetch('http://localhost:8080/api/master/units')
      .then(res => res.json())
      .then(data => setUnits(data))
      .catch(err => console.error('Failed to load units', err));
  }, []);

  // Fetch services when unit changes
  useEffect(() => {
    if (!selectedUnitId) {
      setServices([]);
      return;
    }
    fetch(`http://localhost:8080/api/master/services?unitId=${selectedUnitId}`)
      .then(res => res.json())
      .then(data => setServices(data))
      .catch(err => console.error('Failed to load services', err));
  }, [selectedUnitId]);

  // Fetch service details when service changes
  useEffect(() => {
    if (!selectedServiceId) {
      setDetails([]);
      return;
    }
    fetch(`http://localhost:8080/api/master/service-details?serviceId=${selectedServiceId}`)
      .then(res => res.json())
      .then(data => setDetails(data))
      .catch(err => console.error('Failed to load service details', err));
  }, [selectedServiceId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert('Ukuran file lampiran melebihi batas maksimal 10MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      const res = await fetch('http://localhost:8080/api/files/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setAttachmentUrl(data.url);
    } catch (err) {
      alert('Gagal mengunggah file lampiran.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      title,
      descriptionHtml,
      unitId: selectedUnitId,
      serviceId: selectedServiceId,
      serviceDetailId: selectedDetailId || null,
      requesterName: isGuest ? requesterName : undefined,
      requesterEmail: isGuest ? requesterEmail : undefined,
      priority,
      attachmentUrl: attachmentUrl || null,
    };

    try {
      const url = isGuest ? 'http://localhost:8080/api/guest/tickets' : 'http://localhost:8080/api/tickets';
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      
      if (!isGuest) {
        const token = localStorage.getItem('accessToken');
        if (token) headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Gagal mengirim tiket.');
      }

      const ticket = await res.json();
      setSuccessData(ticket);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (successData) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 overflow-hidden font-sans p-4">
        <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-blue-600/10 blur-[120px]" />

        <div className="w-full max-w-xl p-8 rounded-2xl bg-slate-900/50 backdrop-blur-xl border border-slate-800 shadow-2xl z-10 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-3xl mb-2">
            ✓
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Tiket Berhasil Diajukan!</h1>
            <p className="text-sm text-slate-400 mt-2">Permintaan layanan Anda telah terdaftar di sistem RS St. Carolus.</p>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-3 text-left">
            <div className="flex justify-between border-b border-slate-850 pb-2">
              <span className="text-xs text-slate-500">Nomor Tiket:</span>
              <span className="text-xs font-bold text-violet-400">{successData.ticketNumber}</span>
            </div>
            <div className="flex justify-between border-b border-slate-850 pb-2">
              <span className="text-xs text-slate-500">Kategori Prioritas:</span>
              <span className="text-xs font-bold text-amber-400">{successData.priority}</span>
            </div>
            {successData.guestToken && (
              <div className="border-b border-slate-850 pb-2">
                <span className="text-xs text-slate-500 block">Link Tracking Guest (Simpan Baik-Baik):</span>
                <span className="text-[10px] font-mono text-slate-400 break-all select-all mt-1 block">
                  {`http://localhost:3000/tickets/track?number=${successData.ticketNumber}&token=${successData.guestToken}`}
                </span>
              </div>
            )}
          </div>

          <div className="pt-2 flex justify-center gap-4">
            {successData.guestToken ? (
              <button
                onClick={() => router.push(`/tickets/track?number=${successData.ticketNumber}&token=${successData.guestToken}`)}
                className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-all shadow-lg shadow-violet-500/20"
              >
                Lacak Tiket Sekarang
              </button>
            ) : (
              <button
                onClick={() => router.push('/dashboard')}
                className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-all shadow-lg shadow-violet-500/20"
              >
                Kembali ke Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 overflow-y-auto font-sans p-6 md:p-12 flex justify-center items-center">
      <div className="absolute top-[-25%] left-[-25%] w-[70%] h-[70%] rounded-full bg-violet-600/5 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-25%] right-[-25%] w-[70%] h-[70%] rounded-full bg-blue-600/5 blur-[140px] pointer-events-none" />

      <div className="w-full max-w-2xl bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-2xl p-8 shadow-2xl z-10">
        <div className="flex justify-between items-center mb-8 pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Buat Tiket Baru</h1>
            <p className="text-xs text-slate-500 mt-1">Ajukan kendala atau permintaan pelayanan IT & Non-IT</p>
          </div>
          {isGuest && (
            <button
              onClick={() => router.push('/login')}
              className="text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors border border-violet-800/30 px-3.5 py-2 rounded-xl bg-violet-950/20"
            >
              Masuk Akun RS
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Guest Identity Fields */}
          {isGuest && (
            <div className="grid grid-cols-2 gap-4 bg-slate-950/40 p-4 rounded-xl border border-slate-850">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Nama Lengkap</label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500"
                  placeholder="Nama Lengkap Anda"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Notifikasi</label>
                <input
                  type="email"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500"
                  placeholder="nama@email.com"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Judul Permintaan / Kendala</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 outline-none focus:border-violet-500"
              placeholder="Contoh: Printer Rusak di Ruang Farmasi"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Unit Tujuan</label>
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 outline-none focus:border-violet-500"
                required
              >
                <option value="">-- Pilih Unit --</option>
                {units.map(unit => (
                  <option key={unit.unitId} value={unit.unitId}>{unit.unitName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Jenis Layanan</label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 outline-none focus:border-violet-500"
                disabled={!selectedUnitId}
                required
              >
                <option value="">-- Pilih Layanan --</option>
                {services.map(service => (
                  <option key={service.serviceId} value={service.serviceId}>{service.serviceName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Detail Layanan</label>
              <select
                value={selectedDetailId}
                onChange={(e) => setSelectedDetailId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 outline-none focus:border-violet-500"
                disabled={!selectedServiceId}
              >
                <option value="">-- Pilih Detail (Opsional) --</option>
                {details.map(detail => (
                  <option key={detail.serviceDetailId} value={detail.serviceDetailId}>{detail.detailName}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Prioritas Permintaan</label>
            <div className="grid grid-cols-4 gap-2">
              {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                    priority === p
                      ? p === 'CRITICAL' ? 'bg-red-600/10 border-red-500 text-red-400' :
                        p === 'HIGH' ? 'bg-amber-600/10 border-amber-500 text-amber-400' :
                        p === 'MEDIUM' ? 'bg-blue-600/10 border-blue-500 text-blue-400' :
                        'bg-slate-800/40 border-slate-600 text-slate-300'
                      : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-350'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* WYSIWYG Description Editor */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Deskripsi Lengkap Kendala</label>
            <WYSIWYG value={descriptionHtml} onChange={setDescriptionHtml} />
          </div>

          {/* File Attachment Upload */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">File Lampiran (PDF, DOC, ZIP, XLS max 10MB)</label>
            <div className="flex items-center gap-3">
              <label className="px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 hover:bg-slate-900 cursor-pointer text-xs font-semibold text-slate-400 hover:text-white transition-all flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                {uploading ? 'Mengunggah...' : 'Pilih File'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
              {attachmentUrl && (
                <span className="text-xs text-emerald-400 font-semibold truncate flex items-center gap-1.5">
                  ✓ File Berhasil Dilampirkan
                </span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => router.push(isGuest ? '/' : '/dashboard')}
              className="px-5 py-3 rounded-xl border border-slate-850 text-xs font-bold text-slate-500 hover:bg-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading || uploading}
              className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50"
            >
              {loading ? 'Mengirim...' : 'Kirim Tiket Baru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
