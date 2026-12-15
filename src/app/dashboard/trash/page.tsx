'use client';

import { useState, useEffect } from 'react';
import {
  Trash2,
  Folder,
  FileText,
  Image as ImageIcon,
  Video,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface TrashFolder {
  id: string;
  name: string;
  deletedAt: string;
}

interface TrashFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  deletedAt: string;
}

export default function TrashPage() {
  const [folders, setFolders] = useState<TrashFolder[]>([]);
  const [files, setFiles] = useState<TrashFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchTrash = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/trash');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFolders(data.folders || []);
      setFiles(data.files || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
  }, []);

  // Restore
  const handleRestore = async (type: 'folder' | 'file', id: string, name: string) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/trash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(`"${name}" başarıyla geri yüklendi.`);
      fetchTrash();
      window.dispatchEvent(new Event('storage-updated'));
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Permanent Delete Single
  const handlePermanentDelete = async (type: 'folder' | 'file', id: string, name: string) => {
    if (
      !confirm(
        `"${name}" kalıcı olarak silinecek ve geri alınamayacaktır. Onaylıyor musunuz?`
      )
    )
      return;

    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/trash?type=${type}&id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(`"${name}" kalıcı olarak silindi ve kota güncellendi.`);
      fetchTrash();
      window.dispatchEvent(new Event('storage-updated'));
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Empty Trash
  const handleEmptyTrash = async () => {
    if (
      !confirm(
        'Çöp kutusundaki tüm öğeler kalıcı olarak silinecektir. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?'
      )
    )
      return;

    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/trash/empty', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess('Çöp kutusu tamamen boşaltıldı ve depolama alanı güncellendi.');
      fetchTrash();
      window.dispatchEvent(new Event('storage-updated'));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const totalItems = folders.length + files.length;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-slate-600" />
            Çöp Kutusu
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Silinen dosyalar ve klasörler burada saklanır. Kalıcı olarak sildiğinizde kullanılan alan boşa çıkar.
          </p>
        </div>

        {totalItems > 0 && (
          <button
            onClick={handleEmptyTrash}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold shadow-sm transition self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Çöpü Boşalt ({totalItems})</span>
          </button>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2 text-xs text-red-800">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs">Çöp kutusu yükleniyor...</p>
        </div>
      ) : totalItems === 0 ? (
        <div className="py-24 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-center p-6 bg-white/50">
          <Trash2 className="w-16 h-16 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-slate-700">Çöp Kutusu Boş</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Silinen herhangi bir dosya ya da klasör bulunmuyor.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm divide-y divide-slate-100">
          {/* Folders in Trash */}
          {folders.map((f) => (
            <div
              key={f.id}
              className="px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                  <Folder className="w-5 h-5 fill-amber-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 truncate">{f.name}</p>
                  <p className="text-[11px] text-slate-400">
                    Silinme Tarihi:{' '}
                    {new Date(f.deletedAt).toLocaleString('tr-TR')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleRestore('folder', f.id, f.name)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold transition"
                  title="Geri Yükle"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Geri Yükle</span>
                </button>
                <button
                  onClick={() => handlePermanentDelete('folder', f.id, f.name)}
                  className="flex items-center gap-1 px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold transition"
                  title="Kalıcı Sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kalıcı Sil</span>
                </button>
              </div>
            </div>
          ))}

          {/* Files in Trash */}
          {files.map((file) => {
            const isImg = file.mimeType.startsWith('image/');
            return (
              <div
                key={file.id}
                className="px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    {isImg ? (
                      <ImageIcon className="w-5 h-5 text-blue-500" />
                    ) : file.mimeType.startsWith('video/') ? (
                      <Video className="w-5 h-5 text-purple-500" />
                    ) : (
                      <FileText className="w-5 h-5 text-red-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">{file.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {formatSize(file.size)} • Silinme Tarihi:{' '}
                      {new Date(file.deletedAt).toLocaleString('tr-TR')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleRestore('file', file.id, file.name)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold transition"
                    title="Geri Yükle"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Geri Yükle</span>
                  </button>
                  <button
                    onClick={() => handlePermanentDelete('file', file.id, file.name)}
                    className="flex items-center gap-1 px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold transition"
                    title="Kalıcı Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Kalıcı Sil</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
