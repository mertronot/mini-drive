'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  HardDrive,
  FolderOpen,
  Users,
  Star,
  Trash2,
  User,
  Info,
  LogOut,
  Search,
  Plus,
  FolderPlus,
  UploadCloud,
  Menu,
  X,
  PieChart,
} from 'lucide-react';

interface UserData {
  id: string;
  name: string;
  email: string;
  usedStorage: number;
  maxQuota?: number;
}

const MAX_QUOTA_BYTES = 50 * 1024 * 1024; // 50 MB

export default function DashboardShell({
  user: initialUser,
  children,
}: {
  user: UserData;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isStarredActive = searchParams.get('starred') === 'true';

  const [user, setUser] = useState<UserData>(initialUser);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');

  // Refreshes storage data when needed
  const refreshUserData = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const handleStorageUpdate = () => refreshUserData();
    window.addEventListener('storage-updated', handleStorageUpdate);
    return () => window.removeEventListener('storage-updated', handleStorageUpdate);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/dashboard?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/dashboard');
    }
  };

  const totalQuota = user.maxQuota || MAX_QUOTA_BYTES;
  const usedMB = (user.usedStorage / (1024 * 1024)).toFixed(2);
  const totalQuotaMB = (totalQuota / (1024 * 1024)).toFixed(0);
  const percentage = Math.min(100, Math.round((user.usedStorage / totalQuota) * 100));

  const navItems = [
    {
      label: 'Sürücüm',
      href: '/dashboard',
      icon: FolderOpen,
      active: pathname === '/dashboard' && !isStarredActive && !searchParams.get('search'),
    },
    {
      label: 'Benimle Paylaşılanlar',
      href: '/dashboard/shared',
      icon: Users,
      active: pathname === '/dashboard/shared',
    },
    {
      label: 'Yıldızlı Öğeler',
      href: '/dashboard?starred=true',
      icon: Star,
      active: pathname === '/dashboard' && isStarredActive,
    },
    {
      label: 'Çöp Kutusu',
      href: '/dashboard/trash',
      icon: Trash2,
      active: pathname === '/dashboard/trash',
    },
    {
      label: 'Profil & Kota',
      href: '/dashboard/profile',
      icon: User,
      active: pathname === '/dashboard/profile',
    },
    {
      label: 'Hakkında',
      href: '/dashboard/about',
      icon: Info,
      active: pathname === '/dashboard/about',
    },
  ];

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-100">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base text-slate-800 tracking-tight block leading-tight">
                Mini Drive
              </span>
              <span className="text-[10px] text-blue-600 font-medium">Güvenli Bulut Alanı</span>
            </div>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  item.active
                    ? 'bg-blue-50 text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    item.active ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Storage Widget (Module 1 & Cross-cutting) */}
        <div className="p-4 mx-3 mb-3 bg-slate-50 rounded-2xl border border-slate-200/80">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
            <div className="flex items-center gap-1.5">
              <PieChart className="w-3.5 h-3.5 text-blue-600" />
              <span>Depolama Alanı</span>
            </div>
            <span className="text-slate-500 font-mono">%{percentage}</span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-2">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                percentage > 90
                  ? 'bg-red-500'
                  : percentage > 70
                  ? 'bg-amber-500'
                  : 'bg-blue-600'
              }`}
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>{usedMB} MB</span>
            <span>{totalQuotaMB} MB Kota</span>
          </div>
        </div>

        {/* User Mini Profile & Logout */}
        <div className="p-3 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-slate-800 truncate">{user.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Çıkış Yap"
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="relative w-64 sm:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Dosya veya klasör ara..."
                className="w-full pl-9 pr-8 py-1.5 text-sm bg-slate-100/80 border border-transparent rounded-xl focus:bg-white focus:border-blue-500 focus:outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    router.push('/dashboard');
                  }}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </form>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/profile"
              className="text-xs font-medium text-slate-600 hover:text-blue-600 hidden sm:block bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 hover:border-blue-200 transition"
            >
              {user.email}
            </Link>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
