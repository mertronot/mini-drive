import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { storage } from '@/lib/storage';

// GET /api/trash - List user's trash items
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const folders = await prisma.folder.findMany({
      where: {
        userId: user.id,
        isDeleted: true,
      },
      orderBy: { deletedAt: 'desc' },
    });

    const files = await prisma.file.findMany({
      where: {
        userId: user.id,
        isDeleted: true,
      },
      orderBy: { deletedAt: 'desc' },
    });

    return NextResponse.json({ folders, files });
  } catch (error: any) {
    console.error('Fetch trash error:', error);
    return NextResponse.json(
      { error: 'Çöp kutusu yüklenirken hata oluştu.' },
      { status: 500 }
    );
  }
}

// POST /api/trash - Restore item
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { type, id } = await req.json();

    if (type === 'file') {
      const file = await prisma.file.findFirst({
        where: { id, userId: user.id, isDeleted: true },
      });

      if (!file) {
        return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 404 });
      }

      // Check if original folder still exists and is not deleted
      let finalFolderId = file.folderId;
      if (finalFolderId) {
        const parentFolder = await prisma.folder.findUnique({
          where: { id: finalFolderId },
        });
        if (!parentFolder || parentFolder.isDeleted) {
          finalFolderId = null; // Return to Root folder
        }
      }

      await prisma.file.update({
        where: { id },
        data: {
          isDeleted: false,
          deletedAt: null,
          folderId: finalFolderId,
        },
      });

      return NextResponse.json({ success: true });
    }

    if (type === 'folder') {
      const folder = await prisma.folder.findFirst({
        where: { id, userId: user.id, isDeleted: true },
      });

      if (!folder) {
        return NextResponse.json({ error: 'Klasör bulunamadı.' }, { status: 404 });
      }

      // Check if original parent folder still exists and is not deleted
      let finalParentId = folder.parentId;
      if (finalParentId) {
        const parentFolder = await prisma.folder.findUnique({
          where: { id: finalParentId },
        });
        if (!parentFolder || parentFolder.isDeleted) {
          finalParentId = null; // Return to Root
        }
      }

      // Restore folder and child items
      const restoreHierarchy = async (fid: string) => {
        const children = await prisma.folder.findMany({
          where: { parentId: fid, isDeleted: true },
        });
        for (const child of children) {
          await restoreHierarchy(child.id);
        }
        await prisma.file.updateMany({
          where: { folderId: fid, isDeleted: true },
          data: { isDeleted: false, deletedAt: null },
        });
        await prisma.folder.update({
          where: { id: fid },
          data: { isDeleted: false, deletedAt: null },
        });
      };

      await restoreHierarchy(id);

      // Update parentId to root if needed
      await prisma.folder.update({
        where: { id },
        data: { parentId: finalParentId },
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Geçersiz istek türü.' }, { status: 400 });
  } catch (error: any) {
    console.error('Restore error:', error);
    return NextResponse.json(
      { error: 'Geri yükleme sırasında hata oluştu.' },
      { status: 500 }
    );
  }
}

// DELETE /api/trash - Permanently delete an item
export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const id = searchParams.get('id');

    if (!id || !type) {
      return NextResponse.json({ error: 'id ve type gereklidir.' }, { status: 400 });
    }

    if (type === 'file') {
      const file = await prisma.file.findFirst({
        where: { id, userId: user.id, isDeleted: true },
      });

      if (!file) {
        return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 404 });
      }

      // Delete from storage disk
      await storage.delete(file.storageKey);

      // Decrement used storage and delete record
      await prisma.$transaction([
        prisma.user.update({
          where: { id: user.id },
          data: {
            usedStorage: {
              decrement: file.size,
            },
          },
        }),
        prisma.file.delete({
          where: { id },
        }),
      ]);

      return NextResponse.json({ success: true });
    }

    if (type === 'folder') {
      const folder = await prisma.folder.findFirst({
        where: { id, userId: user.id, isDeleted: true },
      });

      if (!folder) {
        return NextResponse.json({ error: 'Klasör bulunamadı.' }, { status: 404 });
      }

      // Recursively collect all files under this folder
      const allFiles: { id: string; storageKey: string; size: number }[] = [];
      const collectFiles = async (fid: string) => {
        const files = await prisma.file.findMany({
          where: { folderId: fid },
          select: { id: true, storageKey: true, size: true },
        });
        allFiles.push(...files);

        const subfolders = await prisma.folder.findMany({
          where: { parentId: fid },
          select: { id: true },
        });
        for (const sf of subfolders) {
          await collectFiles(sf.id);
        }
      };

      await collectFiles(id);

      // Delete each file from storage disk
      let totalReclaimedBytes = 0;
      for (const f of allFiles) {
        await storage.delete(f.storageKey);
        totalReclaimedBytes += f.size;
      }

      // Delete folder record (cascades to child folders and files)
      await prisma.$transaction([
        prisma.user.update({
          where: { id: user.id },
          data: {
            usedStorage: {
              decrement: totalReclaimedBytes,
            },
          },
        }),
        prisma.folder.delete({
          where: { id },
        }),
      ]);

      return NextResponse.json({ success: true, reclaimedBytes: totalReclaimedBytes });
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
  } catch (error: any) {
    console.error('Permanent delete error:', error);
    return NextResponse.json(
      { error: 'Kalıcı silme sırasında hata oluştu.' },
      { status: 500 }
    );
  }
}
