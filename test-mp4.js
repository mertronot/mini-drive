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

async function testMp4() {
  console.log('=== MP4 Yükleme ve Güvenlik Doğrulama Testi ===\n');

  // 1. Login as User A
  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'a@demo.com', password: 'Demo1234' }),
  });
  const cookieA = loginRes.headers['set-cookie']?.[0]?.split(';')[0];
  console.log('1. Hesap A ile giriş:', loginRes.status === 200 ? '✅ Başarılı' : '❌ Hata');

  // 2. Test uploading fake MP4 (text content renamed to video.mp4)
  const boundary = '----WebKitFormBoundaryMP4TestBoundary123';
  const fakeContent = 'THIS IS NOT AN MP4 FILE';
  const fakeBody = [
    `--${boundary}`,
    'Content-Disposition: form-data; name="file"; filename="fake_video.mp4"',
    'Content-Type: video/mp4',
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
  console.log(
    '2. Sahte MP4 testi (Sihirli bayt kontrolü):',
    fakeUpload.status === 400 ? '✅ Başarılı (Sahte dosya reddedildi)' : '❌ Hata'
  );

  // 3. Test uploading genuine MP4 header
  // Minimal valid ISOBMFF ftyp box header
  const validMp4Buffer = Buffer.from([
    0x00, 0x00, 0x00, 0x18, // 24 bytes box size
    0x66, 0x74, 0x79, 0x70, // 'ftyp'
    0x69, 0x73, 0x6f, 0x6d, // major brand 'isom'
    0x00, 0x00, 0x02, 0x00, // minor version
    0x69, 0x73, 0x6f, 0x6d, // compatible brands
    0x6d, 0x70, 0x34, 0x31,
  ]);

  const partHeader = Buffer.from(
    [
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="ornek_video.mp4"',
      'Content-Type: video/mp4',
      '',
      '',
    ].join('\r\n')
  );
  const partFooter = Buffer.from(`\r\n--${boundary}--\r\n`);
  const fullBody = Buffer.concat([partHeader, validMp4Buffer, partFooter]);

  const validUpload = await request('/api/files/upload', {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': fullBody.length.toString(),
      Cookie: cookieA,
    },
    body: fullBody,
  });

  const uploadSuccess =
    validUpload.status === 200 &&
    validUpload.json?.success &&
    validUpload.json?.file?.mimeType === 'video/mp4';

  console.log(
    '3. Gerçek MP4 yükleme testi:',
    uploadSuccess ? '✅ Başarılı (Dosya kabul edildi ve video/mp4 olarak kaydedildi)' : '❌ Hata',
    validUpload.json
  );
}

testMp4();
