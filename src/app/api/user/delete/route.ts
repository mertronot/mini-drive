import { NextResponse } from 'next/server';
import { getSessionUser, clearSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { storage } from '@/lib/storage';

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    // 1. Get all files owned by user
    const files = await prisma.file.findMany({
      where: { userId: user.id },
      select: { storageKey: true },
    });

    // 2. Delete all from storage disk
    for (const f of files) {
      await storage.delete(f.storageKey);
    }

    // 3. Delete user record (cascades to folders, files, shares)
    await prisma.user.delete({
      where: { id: user.id },
    });

    // 4. Clear session cookie
    await clearSessionCookie();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Account deletion error:', error);
    return NextResponse.json(
      { error: 'Hesap silinirken hata oluştu.' },
      { status: 500 }
    );
  }
}
