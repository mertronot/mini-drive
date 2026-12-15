import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { type, id, enable } = await req.json();

    if (type !== 'folder' && type !== 'file') {
      return NextResponse.json({ error: 'Geçersiz tür.' }, { status: 400 });
    }

    const token = enable ? crypto.randomBytes(16).toString('hex') : null;

    if (type === 'file') {
      const file = await prisma.file.findUnique({ where: { id } });
      if (!file || file.userId !== user.id) {
        return NextResponse.json({ error: 'Yetkisiz işlem.' }, { status: 403 });
      }

      const updated = await prisma.file.update({
        where: { id },
        data: { shareToken: token },
      });

      return NextResponse.json({ success: true, shareToken: updated.shareToken });
    }

    if (type === 'folder') {
      const folder = await prisma.folder.findUnique({ where: { id } });
      if (!folder || folder.userId !== user.id) {
        return NextResponse.json({ error: 'Yetkisiz işlem.' }, { status: 403 });
      }

      const updated = await prisma.folder.update({
        where: { id },
        data: { shareToken: token },
      });

      return NextResponse.json({ success: true, shareToken: updated.shareToken });
    }
  } catch (error: any) {
    console.error('Share link toggle error:', error);
    return NextResponse.json({ error: 'Bağlantı ayarlanırken hata oluştu.' }, { status: 500 });
  }
}
