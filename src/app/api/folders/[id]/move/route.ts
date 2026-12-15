import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getFolderPermission } from '@/lib/permissions';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { id: folderId } = await params;

  try {
    const { targetFolderId } = await req.json();

    // Check source folder permission (needs editor or owner)
    const srcPerm = await getFolderPermission(user.id, user.email, folderId);
    if (!srcPerm.allowed || srcPerm.role !== 'editor') {
      return NextResponse.json(
        { error: 'Bu klasörü taşıma yetkiniz yok.' },
        { status: 403 }
      );
    }

    const folder = await prisma.folder.findUnique({
      where: { id: folderId },
    });

    if (!folder || folder.isDeleted) {
      return NextResponse.json({ error: 'Klasör bulunamadı.' }, { status: 404 });
    }

    // Rule: Cannot move into itself
    if (targetFolderId === folderId) {
      return NextResponse.json(
        { error: 'Bir klasör kendi içine taşınamaz.' },
        { status: 400 }
      );
    }

    // Rule: Cannot move into its descendant subfolders
    if (targetFolderId) {
      let checkId: string | null = targetFolderId;
      while (checkId) {
        if (checkId === folderId) {
          return NextResponse.json(
            { error: 'Bir klasör kendi alt klasörüne taşınamaz.' },
            { status: 400 }
          );
        }
        const parent = await prisma.folder.findUnique({
          where: { id: checkId },
          select: { parentId: true },
        });
        checkId = parent ? parent.parentId : null;
      }

      // Check permission on target folder (needs editor)
      const targetPerm = await getFolderPermission(user.id, user.email, targetFolderId);
      if (!targetPerm.allowed || targetPerm.role !== 'editor') {
        return NextResponse.json(
          { error: 'Hedef klasöre taşıma izniniz yok.' },
          { status: 403 }
        );
      }
    }

    // Check duplicate name at target
    const duplicate = await prisma.folder.findFirst({
      where: {
        parentId: targetFolderId || null,
        userId: folder.userId,
        name: folder.name,
        isDeleted: false,
        NOT: { id: folderId },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: 'Hedef konumda aynı isimde bir klasör zaten mevcut.' },
        { status: 400 }
      );
    }

    const updated = await prisma.folder.update({
      where: { id: folderId },
      data: { parentId: targetFolderId || null },
    });

    return NextResponse.json({ success: true, folder: updated });
  } catch (error: any) {
    console.error('Move folder error:', error);
    return NextResponse.json(
      { error: 'Klasör taşınırken hata oluştu.' },
      { status: 500 }
    );
  }
}
