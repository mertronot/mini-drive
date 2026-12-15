import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sanitizeName } from '@/lib/fileValidation';
import { getFolderPermission } from '@/lib/permissions';

// GET /api/folders?folderId=xxx
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId');
  const search = searchParams.get('search');
  const starredOnly = searchParams.get('starred') === 'true';

  try {
    // If search mode
    if (search && search.trim().length > 0) {
      const q = search.trim();
      const folders = await prisma.folder.findMany({
        where: {
          userId: user.id,
          isDeleted: false,
          name: { contains: q },
        },
      });

      const files = await prisma.file.findMany({
        where: {
          userId: user.id,
          isDeleted: false,
          name: { contains: q },
        },
      });

      return NextResponse.json({
        folders,
        files,
        breadcrumbs: [{ id: null, name: `Arama sonuçları: "${q}"` }],
        canEdit: true,
        canUpload: false,
        isOwner: true,
      });
    }

    // If starred filter mode
    if (starredOnly) {
      const folders = await prisma.folder.findMany({
        where: {
          userId: user.id,
          isDeleted: false,
          isStarred: true,
        },
      });

      const files = await prisma.file.findMany({
        where: {
          userId: user.id,
          isDeleted: false,
          isStarred: true,
        },
      });

      return NextResponse.json({
        folders,
        files,
        breadcrumbs: [{ id: null, name: 'Yıldızlı Öğeler' }],
        canEdit: true,
        canUpload: false,
        isOwner: true,
      });
    }

    // Regular navigation
    let currentFolder = null;
    let canEdit = true;
    let isOwner = true;
    const breadcrumbs: { id: string | null; name: string }[] = [
      { id: null, name: 'Ana Klasör' },
    ];

    if (folderId) {
      const perm = await getFolderPermission(user.id, user.email, folderId);
      if (!perm.allowed) {
        return NextResponse.json(
          { error: 'Bu klasöre erişim yetkiniz yok.' },
          { status: 403 }
        );
      }

      canEdit = perm.role === 'editor';
      isOwner = perm.isOwner;

      currentFolder = await prisma.folder.findUnique({
        where: { id: folderId },
      });

      if (!currentFolder || currentFolder.isDeleted) {
        return NextResponse.json({ error: 'Klasör bulunamadı.' }, { status: 404 });
      }

      // Build breadcrumbs by traversing parents upwards
      const chain: { id: string; name: string }[] = [];
      let tempId: string | null = folderId;
      while (tempId) {
        const f: { id: string; name: string; parentId: string | null } | null =
          await prisma.folder.findUnique({
            where: { id: tempId },
            select: { id: true, name: true, parentId: true },
          });
        if (!f) break;
        chain.unshift({ id: f.id, name: f.name });
        tempId = f.parentId;
      }
      breadcrumbs.push(...chain);
    }

    // Fetch subfolders and files
    const folders = await prisma.folder.findMany({
      where: {
        parentId: folderId || null,
        isDeleted: false,
        ...(folderId ? {} : { userId: user.id }),
      },
      include: {
        shares: true,
      },
      orderBy: { name: 'asc' },
    });

    const files = await prisma.file.findMany({
      where: {
        folderId: folderId || null,
        isDeleted: false,
        ...(folderId ? {} : { userId: user.id }),
      },
      include: {
        shares: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      currentFolder,
      breadcrumbs,
      folders,
      files,
      canEdit,
      canUpload: canEdit,
      isOwner,
    });
  } catch (error: any) {
    console.error('Fetch folders error:', error);
    return NextResponse.json(
      { error: 'Klasör içeriği yüklenirken hata oluştu.' },
      { status: 500 }
    );
  }
}

// POST /api/folders - Create folder
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { name, parentId } = await req.json();
    const cleanName = sanitizeName(name || '');

    if (!cleanName || cleanName.length === 0) {
      return NextResponse.json(
        { error: 'Klasör adı boş bırakılamaz.' },
        { status: 400 }
      );
    }

    if (cleanName.length > 80) {
      return NextResponse.json(
        { error: 'Klasör adı çok uzun (maksimum 80 karakter).' },
        { status: 400 }
      );
    }

    // Check parent permission if inside another folder
    let ownerId = user.id;
    if (parentId) {
      const perm = await getFolderPermission(user.id, user.email, parentId);
      if (!perm.allowed || perm.role !== 'editor') {
        return NextResponse.json(
          { error: 'Bu klasörde yeni klasör oluşturma yetkiniz yok.' },
          { status: 403 }
        );
      }
      const parent = await prisma.folder.findUnique({
        where: { id: parentId },
        select: { userId: true },
      });
      if (parent) {
        ownerId = parent.userId;
      }
    }

    // Check duplicate name in same folder
    const existing = await prisma.folder.findFirst({
      where: {
        parentId: parentId || null,
        userId: ownerId,
        name: cleanName,
        isDeleted: false,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Bu konumda aynı isimde bir klasör zaten mevcut.' },
        { status: 400 }
      );
    }

    const folder = await prisma.folder.create({
      data: {
        name: cleanName,
        parentId: parentId || null,
        userId: ownerId,
      },
    });

    return NextResponse.json({ success: true, folder });
  } catch (error: any) {
    console.error('Create folder error:', error);
    return NextResponse.json(
      { error: 'Klasör oluşturulurken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
