import { NextResponse } from 'next/server';
import path from 'path';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sanitizeName } from '@/lib/fileValidation';
import { getFilePermission } from '@/lib/permissions';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { id: fileId } = await params;

  try {
    const perm = await getFilePermission(user.id, user.email, fileId);
    if (!perm.allowed) {
      return NextResponse.json({ error: 'Dosyaya erişim izniniz yok.' }, { status: 403 });
    }

    const body = await req.json();

    // Toggle starred
    if (typeof body.isStarred === 'boolean') {
      const updated = await prisma.file.update({
        where: { id: fileId },
        data: { isStarred: body.isStarred },
      });
      return NextResponse.json({ success: true, file: updated });
    }

    // Rename requires editor or owner
    if (perm.role !== 'editor') {
      return NextResponse.json(
        { error: 'Dosyayı yeniden adlandırma yetkiniz yok.' },
        { status: 403 }
      );
    }

    if (body.name !== undefined) {
      const cleanName = sanitizeName(body.name);
      if (!cleanName || cleanName.length === 0) {
        return NextResponse.json(
          { error: 'Dosya adı boş bırakılamaz.' },
          { status: 400 }
        );
      }

      const file = perm.file;
      const originalExt = path.extname(file.name);
      let newName = cleanName;

      // Retain original extension if user stripped it
      if (!newName.toLowerCase().endsWith(originalExt.toLowerCase())) {
        newName = `${newName}${originalExt}`;
      }

      // Check duplicate in same folder
      const duplicate = await prisma.file.findFirst({
        where: {
          folderId: file.folderId,
          userId: file.userId,
          name: newName,
          isDeleted: false,
          NOT: { id: fileId },
        },
      });

      if (duplicate) {
        return NextResponse.json(
          { error: 'Bu klasörde aynı isimde başka bir dosya zaten var.' },
          { status: 400 }
        );
      }

      const updated = await prisma.file.update({
        where: { id: fileId },
        data: { name: newName },
      });

      return NextResponse.json({ success: true, file: updated });
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
  } catch (error: any) {
    console.error('Update file error:', error);
    return NextResponse.json(
      { error: 'Dosya güncellenirken hata oluştu.' },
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

  const { id: fileId } = await params;

  try {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!file || file.isDeleted) {
      return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 404 });
    }

    // Only owner can delete
    if (file.userId !== user.id) {
      return NextResponse.json(
        { error: 'Yalnızca dosya sahibi dosyayı silebilir.' },
        { status: 403 }
      );
    }

    // Move to trash
    await prisma.file.update({
      where: { id: fileId },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete file error:', error);
    return NextResponse.json(
      { error: 'Dosya silinirken hata oluştu.' },
      { status: 500 }
    );
  }
}
