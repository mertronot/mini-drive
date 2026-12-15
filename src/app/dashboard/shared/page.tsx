'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Folder,
  FileText,
  Image as ImageIcon,
  Video,
  Download,
  Eye,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';

interface ShareItem {
  id: string;
  role: 'viewer' | 'editor';
  owner: {
    id: string;
    name: string;
    email: string;
  };
  folder?: {
    id: string;
    name: string;
    updatedAt: string;
  };
  file?: {
    id: string;
    name: string;
    size: number;
    mimeType: string;
    createdAt: string;
  };
  createdAt: string;
}

export default function SharedPage() {
  const router = useRouter();
  const [shares, setShares] = useState<ShareItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchSharedItems = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/shares');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setShares(data.shares || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSharedItems();
  }, []);

  const handleRemoveShare = async (shareId: string) => {
    if (!confirm('Bu paylaşılan öğeyi listenizden kaldırmak istediğinize emin misiniz?'))
      return;

    try {
      const res = await fetch(`/api/shares?id=${shareId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess('Paylaşılan öğe listenizden kaldırıldı.');
      fetchSharedItems();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Banner */}
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-blue-600" />
          Benimle Paylaşılanlar
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Diğer kullanıcıların sizinle paylaştığı klasör ve dosyalar. İzninize bağlı olarak görüntüleyebilir veya düzenleyebilirsiniz.
        </p>
      </div>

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
          <p className="text-xs">Paylaşılan öğeler yükleniyor...</p>
        </div>
      ) : shares.length === 0 ? (
        <div className="py-24 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-center p-6 bg-white/50">
          <Users className="w-16 h-16 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-slate-700">
            Henüz sizinle paylaşılan öğe yok
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Başka bir kullanıcı sizin e-posta adresinize dosya veya klasör paylaştığında burada listelenir.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm divide-y divide-slate-100">
          {shares.map((s) => {
            const isFolder = !!s.folder;
            const item = s.folder || s.file;
            if (!item) return null;

            return (
              <div
                key={s.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    {isFolder ? (
                      <Folder className="w-5 h-5 fill-amber-400 text-amber-500" />
                    ) : s.file?.mimeType.startsWith('image/') ? (
                      <ImageIcon className="w-5 h-5 text-blue-500" />
                    ) : s.file?.mimeType.startsWith('video/') ? (
                      <Video className="w-5 h-5 text-purple-500" />
                    ) : (
                      <FileText className="w-5 h-5 text-red-500" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                      <span>Paylaşan: <strong className="text-slate-700">{s.owner.name}</strong> ({s.owner.email})</span>
                      <span>•</span>
                      <span>{new Date(s.createdAt).toLocaleDateString('tr-TR')}</span>
                      {!isFolder && s.file && (
                        <>
                          <span>•</span>
                          <span>{formatSize(s.file.size)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {/* Role Badge */}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      s.role === 'editor'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {s.role === 'editor' ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    {s.role === 'editor' ? 'Düzenleyici' : 'Görüntüleyici'}
                  </span>

                  {/* Open / Preview Action */}
                  {isFolder ? (
                    <button
                      onClick={() => router.push(`/dashboard?folderId=${s.folder!.id}`)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                    >
                      Klasörü Aç
                    </button>
                  ) : (
                    <>
                      <a
                        href={`/api/files/${s.file!.id}/download`}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                        title="İndir"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </>
                  )}

                  <button
                    onClick={() => handleRemoveShare(s.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Paylaşımı Kaldır"
                  >
                    <Trash2 className="w-4 h-4" />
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
