import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sanitizeName } from '@/lib/fileValidation';
import { getFolderPermission } from '@/lib/permissions';

// Helper for recursive soft delete
async function softDeleteFolderHierarchy(folderId: string) {
  const now = new Date();

  // Find all child folders
  const childFolders = await prisma.folder.findMany({
    where: { parentId: folderId, isDeleted: false },
    select: { id: true },
  });

  for (const child of childFolders) {
    await softDeleteFolderHierarchy(child.id);
  }

  // Soft delete all files in this folder
  await prisma.file.updateMany({
    where: { folderId, isDeleted: false },
    data: { isDeleted: true, deletedAt: now },
  });

  // Soft delete the folder itself
  await prisma.folder.update({
    where: { id: folderId },
    data: { isDeleted: true, deletedAt: now },
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { id: folderId } = await params;

  try {
    const perm = await getFolderPermission(user.id, user.email, folderId);
    if (!perm.allowed) {
      return NextResponse.json({ error: 'Klasöre erişim izniniz yok.' }, { status: 403 });
    }

    const body = await req.json();

    // Toggle star (any viewer/editor can toggle or owner)
    if (typeof body.isStarred === 'boolean') {
      const updated = await prisma.folder.update({
        where: { id: folderId },
        data: { isStarred: body.isStarred },
      });
      return NextResponse.json({ success: true, folder: updated });
    }

    // Rename requires editor permission
    if (perm.role !== 'editor') {
      return NextResponse.json(
        { error: 'Klasörü yeniden adlandırma yetkiniz yok.' },
        { status: 403 }
      );
    }

    if (body.name !== undefined) {
      const cleanName = sanitizeName(body.name);
      if (!cleanName || cleanName.length === 0) {
        return NextResponse.json(
          { error: 'Klasör adı boş bırakılamaz.' },
          { status: 400 }
        );
      }

      const folder = await prisma.folder.findUnique({ where: { id: folderId } });
      if (!folder) return NextResponse.json({ error: 'Klasör bulunamadı.' }, { status: 404 });

      // Check duplicate in same parent
      const duplicate = await prisma.folder.findFirst({
        where: {
          parentId: folder.parentId,
          userId: folder.userId,
          name: cleanName,
          isDeleted: false,
          NOT: { id: folderId },
        },
      });

      if (duplicate) {
        return NextResponse.json(
          { error: 'Bu konumda aynı isimde başka bir klasör zaten var.' },
          { status: 400 }
        );
      }

      const updated = await prisma.folder.update({
        where: { id: folderId },
        data: { name: cleanName },
      });

      return NextResponse.json({ success: true, folder: updated });
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
  } catch (error: any) {
    console.error('Update folder error:', error);
    return NextResponse.json(
      { error: 'Klasör güncellenirken hata oluştu.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { id: folderId } = await params;

  try {
    const folder = await prisma.folder.findUnique({
      where: { id: folderId },
    });

    if (!folder || folder.isDeleted) {
      return NextResponse.json({ error: 'Klasör bulunamadı.' }, { status: 404 });
    }

    // "Yetki: Klasörü yalnızca sahibi siler; düzenleyici... silemez."
    if (folder.userId !== user.id) {
      return NextResponse.json(
        { error: 'Yalnızca klasör sahibi klasörü silebilir.' },
        { status: 403 }
      );
    }

    // Move folder and its contents to trash
    await softDeleteFolderHierarchy(folderId);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete folder error:', error);
    return NextResponse.json(
      { error: 'Klasör silinirken hata oluştu.' },
      { status: 500 }
    );
  }
}
