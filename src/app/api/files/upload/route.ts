import { NextResponse } from 'next/server';
import path from 'path';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  detectMimeTypeFromMagicBytes,
  sanitizeName,
  isExtensionCompatible,
  MAX_FILE_SIZE,
  MAX_USER_QUOTA,
} from '@/lib/fileValidation';
import { storage } from '@/lib/storage';
import { getFolderPermission } from '@/lib/permissions';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folderId = (formData.get('folderId') as string) || null;

    if (!file) {
      return NextResponse.json({ error: 'Lütfen bir dosya seçin.' }, { status: 400 });
    }

    // 1. Check folder permission & ownership
    let ownerId = user.id;
    if (folderId) {
      const perm = await getFolderPermission(user.id, user.email, folderId);
      if (!perm.allowed || perm.role !== 'editor') {
        return NextResponse.json(
          { error: 'Bu klasöre dosya yükleme yetkiniz yok.' },
          { status: 403 }
        );
      }
      const parentFolder = await prisma.folder.findUnique({
        where: { id: folderId },
        select: { userId: true },
      });
      if (parentFolder) {
        ownerId = parentFolder.userId;
      }
    }

    // 2. Fetch owner current storage
    const ownerUser = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { usedStorage: true },
    });

    if (!ownerUser) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı.' }, { status: 404 });
    }

    // 3. File size check (configurable limit, default 10 MB on localhost)
    if (file.size > MAX_FILE_SIZE) {
      const maxFileMB = (MAX_FILE_SIZE / (1024 * 1024)).toFixed(0);
      return NextResponse.json(
        {
          error: `Dosya boyutu çok büyük (${(file.size / (1024 * 1024)).toFixed(2)} MB). Maksimum dosya boyutu ${maxFileMB} MB'dır.`,
        },
        { status: 400 }
      );
    }

    // 4. User quota check
    if (ownerUser.usedStorage + file.size > MAX_USER_QUOTA) {
      const remainingMB = ((MAX_USER_QUOTA - ownerUser.usedStorage) / (1024 * 1024)).toFixed(2);
      const totalQuotaMB = (MAX_USER_QUOTA / (1024 * 1024)).toFixed(0);
      return NextResponse.json(
        {
          error: `Depolama kotası aşıldı. Kalan kullanılabilir alan: ${Math.max(0, parseFloat(remainingMB))} MB. Toplam kota: ${totalQuotaMB} MB.`,
        },
        { status: 400 }
      );
    }

    // 5. Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 6. Magic bytes check (Strict Content-Type verification)
    const detected = detectMimeTypeFromMagicBytes(buffer);
    if (!detected) {
      return NextResponse.json(
        {
          error:
            'Desteklenmeyen veya sahte dosya türü! Yalnızca gerçek JPG, PNG, WEBP, PDF ve MP4 dosyaları kabul edilir.',
        },
        { status: 400 }
      );
    }

    // Check declared extension vs real content
    const declaredExt = path.extname(file.name || '');
    if (!isExtensionCompatible(declaredExt, detected.mime)) {
      return NextResponse.json(
        {
          error: `Dosya uzantısı (${declaredExt}) gerçek dosya içeriğiyle (${detected.mime}) uyuşmuyor. Dosya reddedildi.`,
        },
        { status: 400 }
      );
    }

    // 7. Sanitize filename & handle duplicate safely
    let cleanName = sanitizeName(file.name || `dosya${detected.ext}`);
    if (!cleanName) cleanName = `dosya${detected.ext}`;

    // Ensure it keeps the detected extension
    const ext = path.extname(cleanName);
    const baseName = path.basename(cleanName, ext);

    // Safe duplicate resolution: if duplicate exists in same folder, append (1), (2), etc.
    let finalName = cleanName;
    let counter = 1;
    while (true) {
      const duplicate = await prisma.file.findFirst({
        where: {
          userId: ownerId,
          folderId: folderId || null,
          name: finalName,
          isDeleted: false,
        },
      });

      if (!duplicate) break;
      finalName = `${baseName} (${counter})${ext}`;
      counter++;
    }

    // 8. Save to storage disk
    const storageKey = await storage.save(buffer, detected.ext);

    // 9. Save file to database and update user usedStorage
    const [dbFile] = await prisma.$transaction([
      prisma.file.create({
        data: {
          name: finalName,
          storageKey,
          mimeType: detected.mime,
          size: file.size,
          userId: ownerId,
          folderId: folderId || null,
        },
      }),
      prisma.user.update({
        where: { id: ownerId },
        data: {
          usedStorage: {
            increment: file.size,
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      file: dbFile,
    });
  } catch (error: any) {
    console.error('File upload error:', error);
    return NextResponse.json(
      { error: 'Dosya yüklenirken bir sunucu hatası oluştu.' },
      { status: 500 }
    );
  }
}
