import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { storage } from '@/lib/storage';

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    // 1. Find all deleted files owned by this user
    const deletedFiles = await prisma.file.findMany({
      where: {
        userId: user.id,
        isDeleted: true,
      },
      select: {
        id: true,
        storageKey: true,
        size: true,
      },
    });

    let reclaimedBytes = 0;
    for (const f of deletedFiles) {
      await storage.delete(f.storageKey);
      reclaimedBytes += f.size;
    }

    // 2. Delete all deleted files
    await prisma.file.deleteMany({
      where: {
        userId: user.id,
        isDeleted: true,
      },
    });

    // 3. Delete all deleted folders
    await prisma.folder.deleteMany({
      where: {
        userId: user.id,
        isDeleted: true,
      },
    });

    // 4. Update user quota
    await prisma.user.update({
      where: { id: user.id },
      data: {
        usedStorage: {
          decrement: reclaimedBytes,
        },
      },
    });

    return NextResponse.json({ success: true, reclaimedBytes });
  } catch (error: any) {
    console.error('Empty trash error:', error);
    return NextResponse.json(
      { error: 'Çöp kutusu boşaltılırken hata oluştu.' },
      { status: 500 }
    );
  }
}
