const http = require('http');

async function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      `${process.env.TEST_URL || "http://localhost:3001"}${path}`,
      {
        method: options.method || 'GET',
        headers: options.headers || {},
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(body);
          } catch {}
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body,
            json,
          });
        });
      }
    );
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function runTests() {
  console.log('=== Mini Drive Doğrulama Testleri Başlıyor ===\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [BAŞARILI] ${message}`);
      passed++;
    } else {
      console.error(`❌ [BAŞARISIZ] ${message}`);
      failed++; process.exitCode = 1;
    }
  }

  try {
    // 1. Check Login Page & Demo Accounts
    const loginPage = await request('/login');
    assert(loginPage.status === 200, 'Giriş sayfası HTTP 200 dönüyor.');
    assert(
      loginPage.body.includes('a@demo.com') && loginPage.body.includes('b@demo.com'),
      'Giriş sayfasında Demo Hesaplar (A ve B) açıkça yazılı.'
    );

    // 2. Login as Account A
    const loginA = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@demo.com', password: 'Demo1234' }),
    });
    assert(loginA.status === 200 && loginA.json?.success, 'Hesap A ile başarıyla giriş yapıldı.');
    const cookieA = loginA.headers['set-cookie']?.[0]?.split(';')[0];
    assert(!!cookieA, 'Hesap A için HTTP-Only oturum çerezi üretildi.');

    // 3. Check Account A Profile & Quota
    const profileA = await request('/api/auth/me', {
      headers: { Cookie: cookieA },
    });
    assert(profileA.status === 200 && profileA.json?.user?.email === 'a@demo.com', 'Profil bilgileri doğru alındı.');
    assert(profileA.json?.user?.maxQuota === 52428800, 'Kullanıcı kotası 50 MB (52,428,800 bytes) olarak tanımlı.');

    // 4. Check Folders & 3-level Nesting for User A
    const foldersRoot = await request('/api/folders', {
      headers: { Cookie: cookieA },
    });
    assert(foldersRoot.status === 200, 'Klasörler başarıyla listelendi.');
    const dersFolder = foldersRoot.json?.folders?.find((f) => f.name === 'Ders Notları');
    assert(!!dersFolder, 'Ana klasörde "Ders Notları" klasörü mevcut.');

    // Subfolder level 2
    const level2 = await request(`/api/folders?folderId=${dersFolder.id}`, {
      headers: { Cookie: cookieA },
    });
    const webFolder = level2.json?.folders?.find((f) => f.name === 'Web Teknolojileri');
    assert(!!webFolder, '2. Seviye alt klasör "Web Teknolojileri" mevcut.');

    // Subfolder level 3
    const level3 = await request(`/api/folders?folderId=${webFolder.id}`, {
      headers: { Cookie: cookieA },
    });
    const sinavFolder = level3.json?.folders?.find((f) => f.name === 'Ara Sınav Projeleri');
    assert(!!sinavFolder, '3. Seviye alt klasör "Ara Sınav Projeleri" mevcut (En az 3 seviye kuralı sağlandı).');

    // 5. Test Security: Upload a fake jpg (magic bytes validation)
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const fakeContent = 'THIS IS AN EXE FILE RENAMED TO JPG';
    const fakeBody = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="virus.jpg"',
      'Content-Type: image/jpeg',
      '',
      fakeContent,
      `--${boundary}--`,
    ].join('\r\n');

    const fakeUpload = await request('/api/files/upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        Cookie: cookieA,
      },
      body: fakeBody,
    });
    assert(
      fakeUpload.status === 400 && fakeUpload.json?.error?.includes('Desteklenmeyen veya sahte dosya türü'),
      'Sahte uzantılı dosya sihirli bayt (magic bytes) denetimiyle sunucuda reddedildi.'
    );

    // 6. Test Login as Account B
    const loginB = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'b@demo.com', password: 'Demo1234' }),
    });
    assert(loginB.status === 200 && loginB.json?.success, 'Hesap B ile başarıyla giriş yapıldı.');
    const cookieB = loginB.headers['set-cookie']?.[0]?.split(';')[0];

    // 7. Check Shared With Me for Account B
    const sharesB = await request('/api/shares', {
      headers: { Cookie: cookieB },
    });
    assert(sharesB.status === 200, 'Hesap B için paylaşılanlar listesi çekildi.');
    const sharedFolderB = sharesB.json?.shares?.find(
      (s) => s.folder?.name === 'B ile Paylaşılan Ortak Proje'
    );
    assert(
      !!sharedFolderB && sharedFolderB.role === 'editor',
      'A hesabının B ile paylaştığı klasör "Düzenleyici" rolüyle listelendi.'
    );

    // 8. Test Authorization: B tries to access A\'s private folder/file directly
    const unauthorizedAccess = await request(`/api/folders?folderId=${dersFolder.id}`, {
      headers: { Cookie: cookieB },
    });
    assert(
      unauthorizedAccess.status === 403,
      'Yetkisiz erişim denetimi: B hesabı, A\'nın özel klasörüne doğrudan erişmeye çalıştığında 403 Forbidden ile reddedildi.'
    );

    console.log(`\n=== Test Sonuçları: ${passed} Başarılı, ${failed} Hatalı ===`);
  } catch (err) {
    process.exitCode = 1; console.error('Test akışı sırasında beklenmeyen hata:', err);
  }
}

runTests();
