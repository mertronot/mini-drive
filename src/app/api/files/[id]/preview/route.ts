import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getFilePermission } from '@/lib/permissions';
import { prisma } from '@/lib/prisma';
import { storage } from '@/lib/storage';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: fileId } = await params;
  const { searchParams } = new URL(req.url);
  const token = searchParams.get('token');

  try {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!file || file.isDeleted) {
      return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 404 });
    }

    let isAllowed = false;

    // Check public share token first
    if (token && file.shareToken === token) {
      isAllowed = true;
    } else {
      // Check user session
      const user = await getSessionUser();
      if (user) {
        const perm = await getFilePermission(user.id, user.email, fileId);
        if (perm.allowed) {
          isAllowed = true;
        }
      }
    }

    if (!isAllowed) {
      return NextResponse.json(
        { error: 'Bu dosyayı görüntüleme yetkiniz yok.' },
        { status: 403 }
      );
    }

    const buffer = await storage.get(file.storageKey);
    if (!buffer) {
      return NextResponse.json({ error: 'Dosya depoda bulunamadı.' }, { status: 404 });
    }

    const encodedName = encodeURIComponent(file.name);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `inline; filename="${encodedName}"; filename*=UTF-8''${encodedName}`,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error: any) {
    console.error('File preview error:', error);
    return NextResponse.json(
      { error: 'Dosya önizlenirken hata oluştu.' },
      { status: 500 }
    );
  }
}
