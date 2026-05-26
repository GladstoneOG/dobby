'use client';

import React, { useRef, useState } from 'react';

interface WYSIWYGProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

export default function WYSIWYG({ value, onChange, placeholder = 'Tuliskan deskripsi lengkap masalah di sini...' }: WYSIWYGProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const execCmd = (command: string, arg: string = '') => {
    document.execCommand(command, false, arg);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size < 10MB
    if (file.size > 10 * 1024 * 1024) {
      alert('Ukuran file gambar melebihi batas maksimal 10MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:8080/api/files/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      
      // Insert image at cursor
      execCmd('insertImage', `http://localhost:8080${data.url}`);
    } catch (err) {
      alert('Gagal mengunggah gambar. Pastikan server backend Anda aktif.');
    }
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className={`w-full rounded-xl bg-slate-950 border transition-all flex flex-col overflow-hidden ${
      isFocused ? 'border-violet-500 ring-2 ring-violet-500/20' : 'border-slate-800'
    }`}>
      {/* Editor Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-900 border-b border-slate-850">
        <button
          type="button"
          onClick={() => execCmd('bold')}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-all text-xs font-bold"
          title="Tebal"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => execCmd('italic')}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-all text-xs italic"
          title="Miring"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => execCmd('underline')}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-all text-xs underline"
          title="Garis Bawah"
        >
          U
        </button>
        <div className="w-[1px] h-4 bg-slate-800 mx-1" />
        <button
          type="button"
          onClick={() => execCmd('insertUnorderedList')}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-all text-xs"
          title="Bullet List"
        >
          • List
        </button>
        <button
          type="button"
          onClick={() => execCmd('insertOrderedList')}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-all text-xs"
          title="Ordered List"
        >
          1. List
        </button>
        <div className="w-[1px] h-4 bg-slate-800 mx-1" />
        
        {/* Sleek Custom Image Input */}
        <label className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-all text-xs cursor-pointer flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Sisipkan Gambar
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Editor Content Area */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="p-4 min-h-[220px] outline-none text-slate-200 text-sm overflow-y-auto prose prose-invert max-w-none"
        style={{ minHeight: '220px' }}
        dangerouslySetInnerHTML={{ __html: value }}
        data-placeholder={placeholder}
      />
    </div>
  );
}
