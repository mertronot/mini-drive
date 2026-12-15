import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sanitizeName } from '@/lib/fileValidation';

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { name } = await req.json();
    const cleanName = sanitizeName(name || '');

    if (!cleanName || cleanName.length < 2) {
      return NextResponse.json(
        { error: 'Ad soyad en az 2 karakter olmalıdır.' },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: cleanName },
      select: { id: true, name: true, email: true, usedStorage: true },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Profil güncellenirken hata oluştu.' },
      { status: 500 }
    );
  }
}
