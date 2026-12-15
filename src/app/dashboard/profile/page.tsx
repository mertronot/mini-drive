'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  Calendar,
  HardDrive,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [updating, setUpdating] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUser(data.user);
      setName(data.user.name);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setUpdating(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess('Profil adı başarıyla güncellendi.');
      setUser((prev: any) => ({ ...prev, name: data.user.name }));
      window.dispatchEvent(new Event('storage-updated'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteAccount = async () => {
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch('/api/user/delete', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      router.push('/login');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs">Profil bilgileri yükleniyor...</p>
      </div>
    );
  }

  const usedMB = (user.usedStorage / (1024 * 1024)).toFixed(2);
  const maxMB = (user.maxQuota / (1024 * 1024)).toFixed(0);
  const remainingMB = Math.max(0, parseFloat(maxMB) - parseFloat(usedMB)).toFixed(2);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <User className="w-6 h-6 text-blue-600" />
          Profil ve Depolama Yönetimi
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Hesap detaylarınızı ve depolama kotanızı buradan kontrol edebilirsiniz.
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

      {/* Storage Quota Card (Module 1 Requirement) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Depolama Kotası</h2>
              <p className="text-xs text-slate-500">Maksimum kullanıcı alanı: {maxMB} MB</p>
            </div>
          </div>
          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
            %{user.usedPercentage} Dolu
          </span>
        </div>

        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              user.usedPercentage > 90
                ? 'bg-red-500'
                : user.usedPercentage > 75
                ? 'bg-amber-500'
                : 'bg-blue-600'
            }`}
            style={{ width: `${user.usedPercentage}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-3 text-center pt-2 border-t border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Kullanılan</span>
            <strong className="text-slate-800 text-sm">{usedMB} MB</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Kalan Alan</span>
            <strong className="text-slate-800 text-sm">{remainingMB} MB</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Toplam Kota</span>
            <strong className="text-slate-800 text-sm">{maxMB} MB</strong>
          </div>
        </div>
      </div>

      {/* Profile Details & Edit */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        <h2 className="text-sm font-bold text-slate-900">Hesap Bilgileri</h2>

        <form onSubmit={handleUpdateName} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ad Soyad
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
              <button
                type="submit"
                disabled={updating}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition disabled:opacity-50"
              >
                {updating ? 'Kaydediliyor...' : 'Güncelle'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              E-posta Adresi
            </label>
            <div className="flex items-center gap-2 px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-600">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>{user.email}</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              E-posta adresi güvenlik nedeniyle değiştirilemez.
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kayıt Tarihi
            </label>
            <div className="flex items-center gap-2 px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-600">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>{new Date(user.createdAt).toLocaleDateString('tr-TR')}</span>
            </div>
          </div>
        </form>
      </div>

      {/* Danger Zone: Account Deletion (Module 1 Requirement) */}
      <div className="bg-red-50/50 border border-red-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-red-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" /> Tehlikeli Bölge: Hesabı Sil
            </h3>
            <p className="text-xs text-red-700 mt-1 max-w-lg">
              Hesabınızı sildiğinizde, yüklediğiniz tüm dosyalar depolama diskinden ve veritabanından kalıcı olarak silinir. Bu işlem geri alınamaz.
            </p>
          </div>
          <button
            onClick={() => setDeleteModalOpen(true)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold shadow-sm transition self-start sm:self-auto shrink-0"
          >
            Hesabımı Kalıcı Olarak Sil
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-100">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Hesabınızı silmek istediğinize emin misiniz?
            </h3>
            <p className="text-xs text-slate-600 mb-6 leading-relaxed">
              Tüm klasörleriniz, dosyalarınız ve paylaşımlarınız kalıcı olarak silinecek ve veritabanı ile depolama alanından temizlenecektir.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {deleting ? 'Siliniyor...' : 'Evet, Hesabımı Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
