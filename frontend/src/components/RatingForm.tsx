'use client';

import React, { useState } from 'react';
import { request, requestWithAuth } from '@/lib/api';

interface RatingFormProps {
  ticketId: string;
  guestToken?: string;
  onSuccess: () => void;
}

export default function RatingForm({ ticketId, guestToken, onSuccess }: RatingFormProps) {
  const [score, setScore] = useState<number>(0);
  const [hoveredScore, setHoveredScore] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (score === 0) {
      setError('Silakan pilih rating bintang terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        ticketId,
        score,
        comment: comment.trim(),
        guestToken,
      };

      let result;
      if (guestToken) {
        // Public endpoint for guests
        result = await request('/api/ratings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        // Authenticated endpoint for registered users
        result = await requestWithAuth('/api/ratings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (result.success) {
        onSuccess();
      } else {
        setError(result.message || 'Gagal mengirim penilaian.');
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat mengirim penilaian.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-md border border-slate-800 space-y-4 shadow-xl relative overflow-hidden transition-all duration-300 hover:border-violet-500/30">
      {/* Decorative gradient blur in background */}
      <div className="absolute -top-12 -right-12 w-24 h-24 bg-violet-600/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-24 h-24 bg-violet-600/10 rounded-full blur-2xl pointer-events-none" />

      <div className="space-y-1 relative z-10">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          🌟 Berikan Penilaian Pelayanan
        </h3>
        <p className="text-xs text-slate-400">
          Bagaimana kepuasan Anda terhadap penanganan tiket kendala ini? Penilaian Anda membantu meningkatkan kualitas pelayanan IT RS St. Carolus.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
        {/* Star Rating Selector */}
        <div className="flex flex-col items-center justify-center py-4 bg-slate-950/40 rounded-xl border border-slate-850/50 space-y-2">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= (hoveredScore || score);
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setScore(star)}
                  onMouseEnter={() => setHoveredScore(star)}
                  onMouseLeave={() => setHoveredScore(0)}
                  className="p-1 transition-all duration-200 hover:scale-125 focus:outline-none"
                >
                  <svg
                    className={`w-8 h-8 transition-colors duration-200 ${
                      active ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.3)]' : 'text-slate-600 hover:text-slate-500'
                    }`}
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </button>
              );
            })}
          </div>
          <span className="text-xs font-bold text-slate-300">
            {score === 5 ? 'Sangat Puas 😍' :
             score === 4 ? 'Puas 🙂' :
             score === 3 ? 'Cukup Puas 😐' :
             score === 2 ? 'Kurang Puas 🙁' :
             score === 1 ? 'Sangat Tidak Puas 😡' :
             'Pilih Bintang'}
          </span>
        </div>

        {/* Comment field */}
        <div className="space-y-1.5">
          <label htmlFor="rating-comment" className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Catatan / Masukan Tambahan
          </label>
          <textarea
            id="rating-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tuliskan pengalaman atau saran Anda untuk perbaikan kami..."
            className="w-full px-3.5 py-2.5 text-xs bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:border-violet-500 outline-none transition-all resize-none"
          />
        </div>

        {error && (
          <div className="p-3 text-xs bg-red-950/30 border border-red-900/30 text-red-400 rounded-xl">
            ⚠️ {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-violet-500/10 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:pointer-events-none"
          >
            {submitting ? 'Mengirim...' : 'Kirim Ulasan & Selesaikan Tiket'}
          </button>
        </div>
      </form>
    </div>
  );
}
