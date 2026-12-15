const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const prisma = new PrismaClient();

const UPLOAD_DIR = path.resolve(process.env.STORAGE_DIR || './storage/uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Sample binary assets
const SAMPLE_PNG = Buffer.from(
  '89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000D49444154789C6360606060000000050001A7E11D9C0000000049454E44AE426082',
  'hex'
);

const SAMPLE_JPG = Buffer.from(
  'ffd8ffe000104a46494600010101006000600000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffda0008010100003f007f00ffd9',
  'hex'
);

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 400 200]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000052 00000 n\n0000000101 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n185\n%%EOF\n',
  'utf-8'
);

async function saveSeedFile(buffer, ext) {
  const fileName = `${crypto.randomUUID()}${ext}`;
  const filePath = path.join(UPLOAD_DIR, fileName);
  fs.writeFileSync(filePath, buffer);
  return fileName;
}

async function main() {
  console.log('--- Veritabanı tohumlama (Seed) başlatılıyor ---');

  // Clean existing demo data if any
  const existingA = await prisma.user.findUnique({ where: { email: 'a@demo.com' } });
  if (existingA) {
    const filesA = await prisma.file.findMany({ where: { userId: existingA.id } });
    for (const f of filesA) {
      const p = path.join(UPLOAD_DIR, f.storageKey);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    await prisma.user.delete({ where: { id: existingA.id } });
  }

  const existingB = await prisma.user.findUnique({ where: { email: 'b@demo.com' } });
  if (existingB) {
    const filesB = await prisma.file.findMany({ where: { userId: existingB.id } });
    for (const f of filesB) {
      const p = path.join(UPLOAD_DIR, f.storageKey);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    await prisma.user.delete({ where: { id: existingB.id } });
  }

  const passwordHash = await bcrypt.hash('Demo1234', 10);

  // 1. Create Demo User A
  const userA = await prisma.user.create({
    data: {
      name: 'Demo Kullanıcı A',
      email: 'a@demo.com',
      password: passwordHash,
      usedStorage: 0,
    },
  });

  // 2. Create Demo User B
  const userB = await prisma.user.create({
    data: {
      name: 'Demo Kullanıcı B',
      email: 'b@demo.com',
      password: passwordHash,
      usedStorage: 0,
    },
  });

  console.log('Demo kullanıcılar oluşturuldu: A (a@demo.com) ve B (b@demo.com)');

  // 3. Create nested folders for User A (3 levels deep)
  // Level 1: Ders Notları
  const folderDers = await prisma.folder.create({
    data: {
      name: 'Ders Notları',
      userId: userA.id,
      parentId: null,
    },
  });

  // Level 2: Web Teknolojileri
  const folderWeb = await prisma.folder.create({
    data: {
      name: 'Web Teknolojileri',
      userId: userA.id,
      parentId: folderDers.id,
    },
  });

  // Level 3: Ara Sınav Projeleri
  const folderSinav = await prisma.folder.create({
    data: {
      name: 'Ara Sınav Projeleri',
      userId: userA.id,
      parentId: folderWeb.id,
    },
  });

  // Shared folder with B
  const folderShared = await prisma.folder.create({
    data: {
      name: 'B ile Paylaşılan Ortak Proje',
      userId: userA.id,
      parentId: null,
    },
  });

  // 4. Create files for User A
  let totalSizeA = 0;

  // File 1: in folderWeb
  const key1 = await saveSeedFile(SAMPLE_PDF, '.pdf');
  await prisma.file.create({
    data: {
      name: 'ders_izlencesi.pdf',
      storageKey: key1,
      mimeType: 'application/pdf',
      size: SAMPLE_PDF.length,
      userId: userA.id,
      folderId: folderWeb.id,
      isStarred: true,
    },
  });
  totalSizeA += SAMPLE_PDF.length;

  // File 2: in folderSinav
  const key2 = await saveSeedFile(SAMPLE_PNG, '.png');
  await prisma.file.create({
    data: {
      name: 'proje_mimarisi.png',
      storageKey: key2,
      mimeType: 'image/png',
      size: SAMPLE_PNG.length,
      userId: userA.id,
      folderId: folderSinav.id,
    },
  });
  totalSizeA += SAMPLE_PNG.length;

  // File 3: in folderShared
  const key3 = await saveSeedFile(SAMPLE_JPG, '.jpg');
  await prisma.file.create({
    data: {
      name: 'ekip_toplanti_notu.jpg',
      storageKey: key3,
      mimeType: 'image/jpeg',
      size: SAMPLE_JPG.length,
      userId: userA.id,
      folderId: folderShared.id,
    },
  });
  totalSizeA += SAMPLE_JPG.length;

  // File 4: in Root
  const key4 = await saveSeedFile(SAMPLE_PDF, '.pdf');
  await prisma.file.create({
    data: {
      name: 'genel_aciklama.pdf',
      storageKey: key4,
      mimeType: 'application/pdf',
      size: SAMPLE_PDF.length,
      userId: userA.id,
      folderId: null,
    },
  });
  totalSizeA += SAMPLE_PDF.length;

  // Update user A storage quota
  await prisma.user.update({
    where: { id: userA.id },
    data: { usedStorage: totalSizeA },
  });

  // 5. Share folderShared with User B (Editor role)
  await prisma.share.create({
    data: {
      ownerId: userA.id,
      targetEmail: userB.email,
      targetUserId: userB.id,
      role: 'editor',
      folderId: folderShared.id,
    },
  });

  console.log('Demo verileri ve paylaşımlar başarıyla oluşturuldu!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
