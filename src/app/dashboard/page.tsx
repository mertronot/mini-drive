'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Folder,
  FileText,
  Image as ImageIcon,
  FolderPlus,
  UploadCloud,
  ChevronRight,
  MoreVertical,
  Download,
  Eye,
  Edit2,
  FolderInput,
  Share2,
  Trash2,
  Star,
  LayoutGrid,
  List,
  AlertCircle,
  CheckCircle2,
  X,
  ExternalLink,
  Copy,
  Link as LinkIcon,
  Video,
} from 'lucide-react';

interface FolderItem {
  id: string;
  name: string;
  parentId: string | null;
  userId: string;
  isStarred: boolean;
  shareToken?: string | null;
  updatedAt: string;
}

interface FileItem {
  id: string;
  name: string;
  storageKey: string;
  mimeType: string;
  size: number;
  folderId: string | null;
  userId: string;
  isStarred: boolean;
  shareToken?: string | null;
  createdAt: string;
}

interface Breadcrumb {
  id: string | null;
  name: string;
}

export default function DrivePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const folderId = searchParams.get('folderId');
  const search = searchParams.get('search');
  const starred = searchParams.get('starred');

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([]);
  const [canEdit, setCanEdit] = useState(true);
  const [canUpload, setCanUpload] = useState(true);
  const [isOwner, setIsOwner] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // View state: grid vs list (Differentiator)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Drag and drop state
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  // Modals state
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [renameTarget, setRenameTarget] = useState<{ type: 'folder' | 'file'; item: any } | null>(null);
  const [renameName, setRenameName] = useState('');

  const [moveTarget, setMoveTarget] = useState<{ type: 'folder' | 'file'; item: any } | null>(null);
  const [allAvailableFolders, setAllAvailableFolders] = useState<{ id: string; name: string }[]>([]);
  const [selectedDestinationFolder, setSelectedDestinationFolder] = useState<string>('root');

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  const [shareTarget, setShareTarget] = useState<{ type: 'folder' | 'file'; item: any } | null>(null);
  const [shareEmail, setShareEmail] = useState('');
  const [shareRole, setShareRole] = useState<'viewer' | 'editor'>('viewer');
  const [currentShares, setCurrentShares] = useState<any[]>([]);
  const [publicShareToken, setPublicShareToken] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchContents = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (folderId) params.set('folderId', folderId);
      if (search) params.set('search', search);
      if (starred) params.set('starred', starred);

      const res = await fetch(`/api/folders?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'İçerik yüklenemedi.');

      setFolders(data.folders || []);
      setFiles(data.files || []);
      setBreadcrumbs(data.breadcrumbs || [{ id: null, name: 'Ana Klasör' }]);
      setCanEdit(data.canEdit ?? true);
      setCanUpload(data.canUpload ?? true);
      setIsOwner(data.isOwner ?? true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContents();
  }, [folderId, search, starred]);

  // File Upload Handler
  const handleFileUpload = async (file: File) => {
    setError(null);
    setSuccess(null);
    setUploadProgress(`"${file.name}" yükleniyor...`);

    const formData = new FormData();
    formData.append('file', file);
    if (folderId) {
      formData.append('folderId', folderId);
    }

    try {
      const res = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Dosya yüklenemedi.');

      setSuccess(`"${data.file.name}" başarıyla yüklendi.`);
      window.dispatchEvent(new Event('storage-updated'));
      fetchContents();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploadProgress(null);
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
    e.target.value = '';
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // Create Folder
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      const res = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim(), parentId: folderId || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setNewFolderName('');
      setNewFolderOpen(false);
      setSuccess('Klasör başarıyla oluşturuldu.');
      fetchContents();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Rename
  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameName.trim()) return;
    const url =
      renameTarget.type === 'folder'
        ? `/api/folders/${renameTarget.item.id}`
        : `/api/files/${renameTarget.item.id}`;

    try {
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renameName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setRenameTarget(null);
      setSuccess('Yeniden adlandırıldı.');
      fetchContents();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Toggle Star
  const handleToggleStar = async (type: 'folder' | 'file', item: any) => {
    const url = type === 'folder' ? `/api/folders/${item.id}` : `/api/files/${item.id}`;
    try {
      await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isStarred: !item.isStarred }),
      });
      fetchContents();
    } catch (e) {
      console.error(e);
    }
  };

  // Soft Delete (to Trash)
  const handleDelete = async (type: 'folder' | 'file', id: string, name: string) => {
    if (!confirm(`"${name}" çöp kutusuna taşınsın mı?`)) return;
    const url = type === 'folder' ? `/api/folders/${id}` : `/api/files/${id}`;
    try {
      const res = await fetch(url, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(`"${name}" çöp kutusuna taşındı.`);
      fetchContents();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Open Move Modal
  const openMoveModal = async (type: 'folder' | 'file', item: any) => {
    setMoveTarget({ type, item });
    setSelectedDestinationFolder('root');
    try {
      const res = await fetch('/api/folders');
      const data = await res.json();
      setAllAvailableFolders(data.folders || []);
    } catch (e) {
      console.error(e);
    }
  };

  // Move Submit
  const handleMoveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveTarget) return;

    const targetFolderId = selectedDestinationFolder === 'root' ? null : selectedDestinationFolder;
    const url =
      moveTarget.type === 'folder'
        ? `/api/folders/${moveTarget.item.id}/move`
        : `/api/files/${moveTarget.item.id}/move`;

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetFolderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMoveTarget(null);
      setSuccess('Öğe başarıyla taşındı.');
      fetchContents();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Open Share Modal
  const openShareModal = async (type: 'folder' | 'file', item: any) => {
    setShareTarget({ type, item });
    setShareEmail('');
    setShareRole('viewer');
    setCopiedLink(false);

    try {
      const param = type === 'folder' ? `folderId=${item.id}` : `fileId=${item.id}`;
      const res = await fetch(`/api/shares?${param}`);
      const data = await res.json();
      setCurrentShares(data.shares || []);
      setPublicShareToken(data.shareToken || null);
    } catch (e) {
      console.error(e);
    }
  };

  // Create Share
  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareTarget || !shareEmail.trim()) return;

    try {
      const payload: any = {
        email: shareEmail.trim(),
        role: shareRole,
      };
      if (shareTarget.type === 'folder') payload.folderId = shareTarget.item.id;
      else payload.fileId = shareTarget.item.id;

      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setShareEmail('');
      setSuccess('Paylaşım eklendi.');
      // Refresh share list
      openShareModal(shareTarget.type, shareTarget.item);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Toggle Public Share Link
  const handleTogglePublicLink = async (enable: boolean) => {
    if (!shareTarget) return;
    try {
      const res = await fetch('/api/shares/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: shareTarget.type,
          id: shareTarget.item.id,
          enable,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPublicShareToken(data.shareToken || null);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Revoke Share
  const handleRevokeShare = async (shareId: string) => {
    try {
      const res = await fetch(`/api/shares?id=${shareId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Paylaşım kaldırılamadı.');
      if (shareTarget) openShareModal(shareTarget.type, shareTarget.item);
      setSuccess('Paylaşım kaldırıldı.');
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
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="space-y-6 relative min-h-[calc(100vh-8rem)]"
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf,.mp4"
        className="hidden"
        onChange={onFileInputChange}
      />

      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-blue-600/10 border-2 border-dashed border-blue-500 rounded-3xl flex flex-col items-center justify-center z-30 backdrop-blur-[2px]">
          <UploadCloud className="w-16 h-16 text-blue-600 animate-bounce mb-3" />
          <p className="text-base font-semibold text-blue-900">
            Dosyayı buraya bırakın (Maks. 10 MB)
          </p>
          <p className="text-xs text-blue-600 mt-1">Desteklenen: JPG, PNG, WEBP, PDF, MP4</p>
        </div>
      )}

      {/* Upload Progress Bar */}
      {uploadProgress && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl flex items-center gap-3 text-xs text-blue-800 animate-pulse">
          <UploadCloud className="w-4 h-4 text-blue-600 animate-spin" />
          <span>{uploadProgress}</span>
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center justify-between text-xs text-red-800 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
            ✕
          </button>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-800 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700">
            ✕
          </button>
        </div>
      )}

      {/* Action Bar: Breadcrumbs & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        {/* Breadcrumb Trail */}
        <div className="flex items-center flex-wrap gap-1 text-sm font-medium">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <div key={crumb.id || 'root'} className="flex items-center gap-1">
                {idx > 0 && <ChevronRight className="w-4 h-4 text-slate-400" />}
                {isLast ? (
                  <span className="text-slate-900 font-bold px-2 py-1 bg-slate-200/60 rounded-lg">
                    {crumb.name}
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      if (crumb.id) router.push(`/dashboard?folderId=${crumb.id}`);
                      else router.push('/dashboard');
                    }}
                    className="text-slate-600 hover:text-blue-600 hover:underline px-1 py-0.5"
                  >
                    {crumb.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2">
          {canUpload && (
            <>
              <button
                onClick={() => setNewFolderOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold shadow-sm transition"
              >
                <FolderPlus className="w-4 h-4 text-amber-500" />
                <span>Yeni Klasör</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm shadow-blue-500/20 transition"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Dosya Yükle</span>
              </button>
            </>
          )}

          {/* Grid / List toggle */}
          <div className="flex items-center bg-slate-200/70 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('grid')}
              title="Izgara Görünümü"
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'grid' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              title="Liste Görünümü"
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs">İçerikler yükleniyor...</p>
        </div>
      ) : folders.length === 0 && files.length === 0 ? (
        <div className="py-20 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-center p-6 bg-white/50">
          <Folder className="w-16 h-16 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-slate-700">Bu klasör henüz boş</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Yeni klasör oluşturabilir veya dosyalarınızı buraya sürükleyip bırakabilirsiniz.
          </p>
          {canUpload && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl text-xs font-semibold transition"
            >
              Dosya Yükle
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Folders Section */}
          {folders.length > 0 && (
            <div>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Klasörler ({folders.length})
              </h2>

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {folders.map((f) => (
                    <div
                      key={f.id}
                      className="group bg-white border border-slate-200/80 hover:border-blue-300 hover:shadow-md p-3.5 rounded-2xl flex items-center justify-between transition"
                    >
                      <button
                        onClick={() => router.push(`/dashboard?folderId=${f.id}`)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                          <Folder className="w-5 h-5 fill-amber-400 text-amber-500" />
                        </div>
                        <span className="text-sm font-semibold text-slate-700 truncate group-hover:text-blue-600">
                          {f.name}
                        </span>
                      </button>

                      {/* Folder Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleToggleStar('folder', f)}
                          title="Yıldızla"
                          className="p-1 text-slate-300 hover:text-amber-400"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              f.isStarred ? 'fill-amber-400 text-amber-400' : ''
                            }`}
                          />
                        </button>

                        <div className="relative group/menu">
                          <button className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          <div className="absolute right-0 top-full mt-1 hidden group-hover/menu:block bg-white border border-slate-200 shadow-xl rounded-xl py-1 w-44 z-20 text-xs">
                            <button
                              onClick={() => router.push(`/dashboard?folderId=${f.id}`)}
                              className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                            >
                              <Folder className="w-3.5 h-3.5" /> Aç
                            </button>
                            {canEdit && (
                              <>
                                <button
                                  onClick={() => {
                                    setRenameTarget({ type: 'folder', item: f });
                                    setRenameName(f.name);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Yeniden Adlandır
                                </button>
                                <button
                                  onClick={() => openMoveModal('folder', f)}
                                  className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <FolderInput className="w-3.5 h-3.5" /> Taşı
                                </button>
                              </>
                            )}
                            {isOwner && (
                              <>
                                <button
                                  onClick={() => openShareModal('folder', f)}
                                  className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <Share2 className="w-3.5 h-3.5" /> Paylaş
                                </button>
                                <button
                                  onClick={() => handleDelete('folder', f.id, f.name)}
                                  className="w-full px-3 py-1.5 text-left text-red-600 hover:bg-red-50 flex items-center gap-2 border-t border-slate-100"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Çöpe Taşı
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* List View */
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm divide-y divide-slate-100">
                  {folders.map((f) => (
                    <div
                      key={f.id}
                      className="px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition"
                    >
                      <button
                        onClick={() => router.push(`/dashboard?folderId=${f.id}`)}
                        className="flex items-center gap-3 flex-1 text-left min-w-0"
                      >
                        <Folder className="w-5 h-5 fill-amber-400 text-amber-500 shrink-0" />
                        <span className="text-sm font-semibold text-slate-800 truncate">
                          {f.name}
                        </span>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleStar('folder', f)}
                          className="p-1 text-slate-300 hover:text-amber-400"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              f.isStarred ? 'fill-amber-400 text-amber-400' : ''
                            }`}
                          />
                        </button>
                        {canEdit && (
                          <button
                            onClick={() => {
                              setRenameTarget({ type: 'folder', item: f });
                              setRenameName(f.name);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-600"
                            title="Yeniden Adlandır"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {isOwner && (
                          <button
                            onClick={() => handleDelete('folder', f.id, f.name)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            title="Çöpe Taşı"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Files Section */}
          {files.length > 0 && (
            <div>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Dosyalar ({files.length})
              </h2>

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {files.map((file) => {
                    const isImg = file.mimeType.startsWith('image/');
                    return (
                      <div
                        key={file.id}
                        className="group bg-white border border-slate-200/80 hover:border-blue-400 hover:shadow-lg rounded-2xl overflow-hidden flex flex-col transition"
                      >
                        {/* Thumbnail / Preview Area */}
                        <div
                          onClick={() => setPreviewFile(file)}
                          className="h-36 bg-slate-100 flex items-center justify-center cursor-pointer relative overflow-hidden group-hover:bg-slate-200/60 transition"
                        >
                          {isImg ? (
                            <img
                              src={`/api/files/${file.id}/preview`}
                              alt={file.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              loading="lazy"
                            />
                          ) : file.mimeType.startsWith('video/') ? (
                            <div className="flex flex-col items-center gap-1 text-purple-600">
                              <Video className="w-12 h-12" />
                              <span className="text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                                MP4
                              </span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-red-500">
                              <FileText className="w-12 h-12" />
                              <span className="text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                                PDF
                              </span>
                            </div>
                          )}

                          {/* Quick Preview overlay icon */}
                          <div className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <span className="bg-white/90 text-slate-800 text-xs px-2.5 py-1 rounded-lg font-medium shadow flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" /> Önizle
                            </span>
                          </div>
                        </div>

                        {/* File Details */}
                        <div className="p-3 flex items-start justify-between gap-2 flex-1">
                          <div className="min-w-0 flex-1">
                            <p
                              title={file.name}
                              className="text-xs font-semibold text-slate-800 truncate"
                            >
                              {file.name}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {formatSize(file.size)} •{' '}
                              {new Date(file.createdAt).toLocaleDateString('tr-TR')}
                            </p>
                          </div>

                          {/* Action Menu */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleToggleStar('file', file)}
                              title="Yıldızla"
                              className="p-1 text-slate-300 hover:text-amber-400"
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  file.isStarred ? 'fill-amber-400 text-amber-400' : ''
                                }`}
                              />
                            </button>

                            <div className="relative group/menu">
                              <button className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100">
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>
                              <div className="absolute right-0 top-full mt-1 hidden group-hover/menu:block bg-white border border-slate-200 shadow-xl rounded-xl py-1 w-44 z-20 text-xs">
                                <button
                                  onClick={() => setPreviewFile(file)}
                                  className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <Eye className="w-3.5 h-3.5" /> Önizle
                                </button>
                                <a
                                  href={`/api/files/${file.id}/download`}
                                  className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <Download className="w-3.5 h-3.5" /> İndir
                                </a>
                                {canEdit && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setRenameTarget({ type: 'file', item: file });
                                        setRenameName(file.name);
                                      }}
                                      className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" /> Yeniden Adlandır
                                    </button>
                                    <button
                                      onClick={() => openMoveModal('file', file)}
                                      className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                    >
                                      <FolderInput className="w-3.5 h-3.5" /> Taşı
                                    </button>
                                  </>
                                )}
                                {isOwner && (
                                  <>
                                    <button
                                      onClick={() => openShareModal('file', file)}
                                      className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                    >
                                      <Share2 className="w-3.5 h-3.5" /> Paylaş
                                    </button>
                                    <button
                                      onClick={() => handleDelete('file', file.id, file.name)}
                                      className="w-full px-3 py-1.5 text-left text-red-600 hover:bg-red-50 flex items-center gap-2 border-t border-slate-100"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Çöpe Taşı
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* List View for Files */
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm divide-y divide-slate-100">
                  {files.map((file) => {
                    const isImg = file.mimeType.startsWith('image/');
                    return (
                      <div
                        key={file.id}
                        className="px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition"
                      >
                        <div
                          onClick={() => setPreviewFile(file)}
                          className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                        >
                          {isImg ? (
                            <ImageIcon className="w-5 h-5 text-blue-500 shrink-0" />
                          ) : file.mimeType.startsWith('video/') ? (
                            <Video className="w-5 h-5 text-purple-500 shrink-0" />
                          ) : (
                            <FileText className="w-5 h-5 text-red-500 shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <span className="text-sm font-semibold text-slate-800 truncate block">
                              {file.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {formatSize(file.size)} •{' '}
                              {new Date(file.createdAt).toLocaleDateString('tr-TR')}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleStar('file', file)}
                            className="p-1 text-slate-300 hover:text-amber-400"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                file.isStarred ? 'fill-amber-400 text-amber-400' : ''
                              }`}
                            />
                          </button>
                          <a
                            href={`/api/files/${file.id}/download`}
                            className="p-1 text-slate-400 hover:text-blue-600"
                            title="İndir"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          {canEdit && (
                            <button
                              onClick={() => {
                                setRenameTarget({ type: 'file', item: file });
                                setRenameName(file.name);
                              }}
                              className="p-1 text-slate-400 hover:text-slate-600"
                              title="Yeniden Adlandır"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {isOwner && (
                            <button
                              onClick={() => handleDelete('file', file.id, file.name)}
                              className="p-1 text-slate-400 hover:text-red-600"
                              title="Çöpe Taşı"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Create Folder */}
      {newFolderOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-800 mb-1">Yeni Klasör Oluştur</h3>
            <p className="text-xs text-slate-500 mb-4">Klasörünüz için bir ad belirleyin.</p>
            <form onSubmit={handleCreateFolder}>
              <input
                type="text"
                required
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Klasör Adı"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewFolderOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow transition"
                >
                  Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Rename */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-800 mb-1">Yeniden Adlandır</h3>
            <p className="text-xs text-slate-500 mb-4">Yeni bir ad giriniz.</p>
            <form onSubmit={handleRename}>
              <input
                type="text"
                required
                autoFocus
                value={renameName}
                onChange={(e) => setRenameName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow transition"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Move */}
      {moveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-800 mb-1">
              "{moveTarget.item.name}" Öğesini Taşı
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Taşımak istediğiniz hedef klasörü seçiniz.
            </p>
            <form onSubmit={handleMoveSubmit} className="space-y-4">
              <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1">
                <label className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg cursor-pointer text-xs">
                  <input
                    type="radio"
                    name="dest"
                    value="root"
                    checked={selectedDestinationFolder === 'root'}
                    onChange={() => setSelectedDestinationFolder('root')}
                    className="text-blue-600"
                  />
                  <Folder className="w-4 h-4 text-slate-500" />
                  <span className="font-semibold text-slate-800">Ana Klasör (Root)</span>
                </label>
                {allAvailableFolders
                  .filter((f) => moveTarget.type !== 'folder' || f.id !== moveTarget.item.id)
                  .map((f) => (
                    <label
                      key={f.id}
                      className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg cursor-pointer text-xs"
                    >
                      <input
                        type="radio"
                        name="dest"
                        value={f.id}
                        checked={selectedDestinationFolder === f.id}
                        onChange={() => setSelectedDestinationFolder(f.id)}
                        className="text-blue-600"
                      />
                      <Folder className="w-4 h-4 text-amber-500" />
                      <span className="text-slate-700">{f.name}</span>
                    </label>
                  ))}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMoveTarget(null)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow transition"
                >
                  Buraya Taşı
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Share */}
      {shareTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Share2 className="w-5 h-5 text-blue-600" /> Paylaş: {shareTarget.item.name}
              </h3>
              <button
                onClick={() => setShareTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Kullanıcı ekleyin veya genel bağlantıyla paylaşın.
            </p>

            {/* Add User Form */}
            <form onSubmit={handleCreateShare} className="space-y-3 mb-5">
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={shareEmail}
                  onChange={(e) => setShareEmail(e.target.value)}
                  placeholder="Kullanıcı e-posta adresi (ör. b@demo.com)"
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={shareRole}
                  onChange={(e: any) => setShareRole(e.target.value)}
                  className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="viewer">Görüntüleyici</option>
                  <option value="editor">Düzenleyici</option>
                </select>
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
                >
                  Ekle
                </button>
              </div>
            </form>

            {/* Current Shares List */}
            <div className="mb-5">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Erişimi Olan Kişiler
              </h4>
              {currentShares.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Henüz kimseyle paylaşılmadı.</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {currentShares.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-2 bg-slate-50 rounded-xl text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-700">{s.targetEmail}</p>
                        <span className="text-[10px] text-blue-600 capitalize">
                          {s.role === 'editor' ? 'Düzenleyici' : 'Görüntüleyici'}
                        </span>
                      </div>
                      <button
                        onClick={() => handleRevokeShare(s.id)}
                        className="text-red-500 hover:text-red-700 text-xs font-medium"
                      >
                        Kaldır
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Public Link Sharing (Bonus / Differentiator) */}
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <LinkIcon className="w-4 h-4 text-blue-600" />
                  <span>Bağlantı ile Paylaşım (Herkese Açık)</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleTogglePublicLink(!publicShareToken)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    publicShareToken
                      ? 'bg-red-50 text-red-600 hover:bg-red-100'
                      : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                  }`}
                >
                  {publicShareToken ? 'Bağlantıyı Kapat' : 'Bağlantı Oluştur'}
                </button>
              </div>

              {publicShareToken && (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/api/files/${shareTarget.item.id}/preview?token=${publicShareToken}`}
                    className="flex-1 px-2.5 py-1.5 text-[11px] bg-slate-100 border border-slate-200 rounded-lg text-slate-600"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${window.location.origin}/api/files/${shareTarget.item.id}/preview?token=${publicShareToken}`
                      );
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="p-1.5 bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-700 transition"
                    title="Bağlantıyı Kopyala"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              )}
              {copiedLink && (
                <p className="text-[11px] text-emerald-600 mt-1">Bağlantı panoya kopyalandı!</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: File Preview (Images & PDF in-browser viewer) */}
      {previewFile && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                {previewFile.mimeType.startsWith('image/') ? (
                  <ImageIcon className="w-5 h-5 text-blue-500" />
                ) : previewFile.mimeType.startsWith('video/') ? (
                  <Video className="w-5 h-5 text-purple-500" />
                ) : (
                  <FileText className="w-5 h-5 text-red-500" />
                )}
                <span className="text-sm font-bold text-slate-800 truncate">
                  {previewFile.name}
                </span>
                <span className="text-xs text-slate-400">
                  ({formatSize(previewFile.size)})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/files/${previewFile.id}/download`}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow transition"
                >
                  <Download className="w-3.5 h-3.5" /> İndir
                </a>
                <button
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Viewer Body */}
            <div className="flex-1 bg-slate-900/10 flex items-center justify-center p-2 overflow-auto">
              {previewFile.mimeType.startsWith('image/') ? (
                <img
                  src={`/api/files/${previewFile.id}/preview`}
                  alt={previewFile.name}
                  className="max-h-full max-w-full object-contain rounded-lg shadow"
                />
              ) : previewFile.mimeType.startsWith('video/') ? (
                <video
                  src={`/api/files/${previewFile.id}/preview`}
                  controls
                  autoPlay
                  className="max-h-full max-w-full rounded-lg shadow bg-black"
                />
              ) : (
                <iframe
                  src={`/api/files/${previewFile.id}/preview`}
                  title={previewFile.name}
                  className="w-full h-full rounded-lg border-0 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
