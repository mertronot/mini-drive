import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/shares
// 1. If folderId or fileId is provided -> returns shares for that item (only if user is owner)
// 2. Otherwise -> returns items shared with current user ("Benimle Paylaşılanlar")
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId');
  const fileId = searchParams.get('fileId');

  try {
    // Managing item shares
    if (folderId || fileId) {
      if (folderId) {
        const folder = await prisma.folder.findUnique({
          where: { id: folderId },
          select: { userId: true, shareToken: true },
        });
        if (!folder || folder.userId !== user.id) {
          return NextResponse.json({ error: 'Paylaşım listesini görme yetkiniz yok.' }, { status: 403 });
        }
        const shares = await prisma.share.findMany({
          where: { folderId },
          include: {
            targetUser: { select: { id: true, name: true, email: true } },
          },
        });
        return NextResponse.json({ shares, shareToken: folder.shareToken });
      }

      if (fileId) {
        const file = await prisma.file.findUnique({
          where: { id: fileId },
          select: { userId: true, shareToken: true },
        });
        if (!file || file.userId !== user.id) {
          return NextResponse.json({ error: 'Paylaşım listesini görme yetkiniz yok.' }, { status: 403 });
        }
        const shares = await prisma.share.findMany({
          where: { fileId },
          include: {
            targetUser: { select: { id: true, name: true, email: true } },
          },
        });
        return NextResponse.json({ shares, shareToken: file.shareToken });
      }
    }

    // "Benimle Paylaşılanlar" - Shared with current user
    const shares = await prisma.share.findMany({
      where: {
        OR: [
          { targetUserId: user.id },
          { targetEmail: user.email },
        ],
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        folder: true,
        file: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Filter out deleted items
    const validShares = shares.filter(
      (s) =>
        (s.folder && !s.folder.isDeleted) || (s.file && !s.file.isDeleted)
    );

    return NextResponse.json({ shares: validShares });
  } catch (error: any) {
    console.error('Fetch shares error:', error);
    return NextResponse.json(
      { error: 'Paylaşımlar getirilirken hata oluştu.' },
      { status: 500 }
    );
  }
}

// POST /api/shares - Create share
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { email, role, folderId, fileId } = await req.json();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Geçerli bir e-posta adresi giriniz.' }, { status: 400 });
    }

    if (role !== 'viewer' && role !== 'editor') {
      return NextResponse.json({ error: 'İzin türü "viewer" ya da "editor" olmalıdır.' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();

    if (cleanEmail === user.email.toLowerCase()) {
      return NextResponse.json(
        { error: 'Kendinizle dosya veya klasör paylaşamazsınız.' },
        { status: 400 }
      );
    }

    // Verify ownership of the item
    if (folderId) {
      const folder = await prisma.folder.findUnique({ where: { id: folderId } });
      if (!folder || folder.isDeleted) {
        return NextResponse.json({ error: 'Klasör bulunamadı.' }, { status: 404 });
      }
      if (folder.userId !== user.id) {
        return NextResponse.json({ error: 'Yalnızca klasör sahibi paylaşım yapabilir.' }, { status: 403 });
      }
    } else if (fileId) {
      const file = await prisma.file.findUnique({ where: { id: fileId } });
      if (!file || file.isDeleted) {
        return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 404 });
      }
      if (file.userId !== user.id) {
        return NextResponse.json({ error: 'Yalnızca dosya sahibi paylaşım yapabilir.' }, { status: 403 });
      }
    } else {
      return NextResponse.json({ error: 'Paylaşılacak öğe belirtilmedi.' }, { status: 400 });
    }

    // Check if target user exists in DB
    const targetUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true },
    });

    // Create or update share
    let share;
    if (folderId) {
      share = await prisma.share.upsert({
        where: {
          targetEmail_folderId: {
            targetEmail: cleanEmail,
            folderId,
          },
        },
        update: {
          role,
          targetUserId: targetUser?.id || null,
        },
        create: {
          ownerId: user.id,
          targetEmail: cleanEmail,
          targetUserId: targetUser?.id || null,
          role,
          folderId,
        },
      });
    } else {
      share = await prisma.share.upsert({
        where: {
          targetEmail_fileId: {
            targetEmail: cleanEmail,
            fileId: fileId!,
          },
        },
        update: {
          role,
          targetUserId: targetUser?.id || null,
        },
        create: {
          ownerId: user.id,
          targetEmail: cleanEmail,
          targetUserId: targetUser?.id || null,
          role,
          fileId,
        },
      });
    }

    return NextResponse.json({ success: true, share });
  } catch (error: any) {
    console.error('Create share error:', error);
    return NextResponse.json(
      { error: 'Paylaşım oluşturulurken hata oluştu.' },
      { status: 500 }
    );
  }
}

// PATCH /api/shares - Update share role
export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { shareId, role } = await req.json();

    if (role !== 'viewer' && role !== 'editor') {
      return NextResponse.json({ error: 'Geçersiz izin türü.' }, { status: 400 });
    }

    const share = await prisma.share.findUnique({
      where: { id: shareId },
    });

    if (!share) {
      return NextResponse.json({ error: 'Paylaşım bulunamadı.' }, { status: 404 });
    }

    if (share.ownerId !== user.id) {
      return NextResponse.json(
        { error: 'Yalnızca öğe sahibi izin değiştirebilir.' },
        { status: 403 }
      );
    }

    const updated = await prisma.share.update({
      where: { id: shareId },
      data: { role },
    });

    return NextResponse.json({ success: true, share: updated });
  } catch (error: any) {
    console.error('Update share error:', error);
    return NextResponse.json(
      { error: 'İzin güncellenirken hata oluştu.' },
      { status: 500 }
    );
  }
}

// DELETE /api/shares - Revoke share
export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const shareId = searchParams.get('id');

    if (!shareId) {
      return NextResponse.json({ error: 'Paylaşım ID gereklidir.' }, { status: 400 });
    }

    const share = await prisma.share.findUnique({
      where: { id: shareId },
    });

    if (!share) {
      return NextResponse.json({ error: 'Paylaşım bulunamadı.' }, { status: 404 });
    }

    // Owner can revoke or target user can remove from their own shared list
    if (share.ownerId !== user.id && share.targetUserId !== user.id && share.targetEmail !== user.email) {
      return NextResponse.json({ error: 'Bu paylaşımı kaldırma yetkiniz yok.' }, { status: 403 });
    }

    await prisma.share.delete({
      where: { id: shareId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Revoke share error:', error);
    return NextResponse.json(
      { error: 'Paylaşım kaldırılırken hata oluştu.' },
      { status: 500 }
    );
  }
}
