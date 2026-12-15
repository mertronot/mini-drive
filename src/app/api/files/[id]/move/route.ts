import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getFilePermission, getFolderPermission } from '@/lib/permissions';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { id: fileId } = await params;

  try {
    const { targetFolderId } = await req.json();

    const filePerm = await getFilePermission(user.id, user.email, fileId);
    if (!filePerm.allowed || filePerm.role !== 'editor') {
      return NextResponse.json(
        { error: 'Bu dosyayı taşıma yetkiniz yok.' },
        { status: 403 }
      );
    }

    const file = filePerm.file;

    // Check target folder permission if not root
    if (targetFolderId) {
      const folderPerm = await getFolderPermission(user.id, user.email, targetFolderId);
      if (!folderPerm.allowed || folderPerm.role !== 'editor') {
        return NextResponse.json(
          { error: 'Hedef klasöre taşıma yetkiniz yok.' },
          { status: 403 }
        );
      }
    }

    // Check duplicate file name at target
    const duplicate = await prisma.file.findFirst({
      where: {
        folderId: targetFolderId || null,
        userId: file.userId,
        name: file.name,
        isDeleted: false,
        NOT: { id: fileId },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: 'Hedef konumda aynı isimde bir dosya zaten mevcut.' },
        { status: 400 }
      );
    }

    const updated = await prisma.file.update({
      where: { id: fileId },
      data: { folderId: targetFolderId || null },
    });

    return NextResponse.json({ success: true, file: updated });
  } catch (error: any) {
    console.error('Move file error:', error);
    return NextResponse.json(
      { error: 'Dosya taşınırken hata oluştu.' },
      { status: 500 }
    );
  }
}
