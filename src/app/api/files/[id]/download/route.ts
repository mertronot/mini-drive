import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getFilePermission } from '@/lib/permissions';
import { storage } from '@/lib/storage';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim. Lütfen giriş yapın.' }, { status: 401 });
  }

  const { id: fileId } = await params;

  try {
    const perm = await getFilePermission(user.id, user.email, fileId);
    if (!perm.allowed || !perm.file) {
      return NextResponse.json(
        { error: 'Bu dosyayı indirme yetkiniz yok.' },
        { status: 403 }
      );
    }

    const file = perm.file;
    const buffer = await storage.get(file.storageKey);

    if (!buffer) {
      return NextResponse.json({ error: 'Dosya depoda bulunamadı.' }, { status: 404 });
    }

    // Set headers with original filename
    // Encode filename for RFC 5987 / UTF-8
    const encodedName = encodeURIComponent(file.name);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': file.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`,
        'Content-Length': buffer.length.toString(),
      },
    });
  } catch (error: any) {
    console.error('File download error:', error);
    return NextResponse.json(
      { error: 'Dosya indirilirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
