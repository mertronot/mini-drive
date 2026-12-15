'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HardDrive, Lock, Mail, ArrowRight, UserCheck, ShieldAlert } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e?: React.FormEvent, customEmail?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    const loginEmail = customEmail || email;
    const loginPass = customPass || password;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Giriş yapılamadı.');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loginAsDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo1234');
    handleLogin(undefined, demoEmail, 'Demo1234');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <HardDrive className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Mini Drive</h1>
        </div>
        <p className="text-center text-sm text-slate-500">
          Google Drive & OneDrive esintili güvenli dosya yönetim platformu
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4">
        {/* Demo Hesaplar Kutusu - Değerlendirme Kriteri */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 shadow-sm">
          <div className="flex items-center gap-2 text-amber-900 font-semibold mb-2 text-sm">
            <UserCheck className="w-5 h-5 text-amber-600" />
            <span>Hazır Demo Hesaplar (Değerlendirme İçin)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs mb-3">
            <div className="bg-white p-2.5 rounded-xl border border-amber-200">
              <span className="font-semibold text-slate-700 block">Hesap A (İçerikli):</span>
              <p className="text-slate-600">E-posta: <code className="font-mono font-bold">a@demo.com</code></p>
              <p className="text-slate-600">Şifre: <code className="font-mono font-bold">Demo1234</code></p>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-amber-200">
              <span className="font-semibold text-slate-700 block">Hesap B (Paylaşılan):</span>
              <p className="text-slate-600">E-posta: <code className="font-mono font-bold">b@demo.com</code></p>
              <p className="text-slate-600">Şifre: <code className="font-mono font-bold">Demo1234</code></p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => loginAsDemo('a@demo.com')}
              disabled={loading}
              className="flex-1 py-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition shadow-sm"
            >
              Hesap A ile Giriş
            </button>
            <button
              type="button"
              onClick={() => loginAsDemo('b@demo.com')}
              disabled={loading}
              className="flex-1 py-1.5 px-3 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-sm"
            >
              Hesap B ile Giriş
            </button>
          </div>
        </div>

        {/* Normal Giriş Formu */}
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-100 sm:px-10">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@domain.com"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Şifre
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition disabled:opacity-50"
            >
              {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Henüz bir hesabınız yok mu?{' '}
              <Link
                href="/register"
                className="font-semibold text-blue-600 hover:text-blue-500 transition"
              >
                Yeni Hesap Oluştur
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
