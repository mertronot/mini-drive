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

async function test10MbLimit() {
  console.log('=== 10 MB Yükleme Limiti Doğrulama Testi ===\n');

  // 1. Login
  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'a@demo.com', password: 'Demo1234' }),
  });
  const cookie = loginRes.headers['set-cookie']?.[0]?.split(';')[0];

  // 2. Test 5 MB PDF (Should PASS because limit is 10 MB)
  const boundary = '----WebKitFormBoundary10MBTest';
  const pdfHeader = Buffer.from('%PDF-1.4\n%');
  const dummyData = Buffer.alloc(5 * 1024 * 1024, 0x20); // 5 MB
  const validPdfBuffer = Buffer.concat([pdfHeader, dummyData]);

  const partHeader5 = Buffer.from(
    [
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="buyuk_dosya_5mb.pdf"',
      'Content-Type: application/pdf',
      '',
      '',
    ].join('\r\n')
  );
  const partFooter = Buffer.from(`\r\n--${boundary}--\r\n`);
  const body5MB = Buffer.concat([partHeader5, validPdfBuffer, partFooter]);

  const res5MB = await request('/api/files/upload', {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': body5MB.length.toString(),
      Cookie: cookie,
    },
    body: body5MB,
  });

  console.log(
    '1. 5 MB PDF Yükleme Testi (Eski 3 MB sınırını aşıyor, yeni 10 MB sınırına uyuyor):',
    res5MB.status === 200 && res5MB.json?.success
      ? '✅ Başarılı (Kabul edildi)'
      : `❌ Hata (${res5MB.status}): ${JSON.stringify(res5MB.json)}`
  );

  // 3. Test 11 MB PDF (Should FAIL because limit is 10 MB)
  const dummy11MB = Buffer.alloc(11 * 1024 * 1024, 0x20); // 11 MB
  const buffer11MB = Buffer.concat([pdfHeader, dummy11MB]);

  const partHeader11 = Buffer.from(
    [
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="asiri_buyuk_11mb.pdf"',
      'Content-Type: application/pdf',
      '',
      '',
    ].join('\r\n')
  );
  const body11MB = Buffer.concat([partHeader11, buffer11MB, partFooter]);

  const res11MB = await request('/api/files/upload', {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': body11MB.length.toString(),
      Cookie: cookie,
    },
    body: body11MB,
  });

  console.log(
    '2. 11 MB PDF Yükleme Testi (10 MB sınırını aşıyor):',
    res11MB.status === 400 && res11MB.json?.error?.includes('10 MB')
      ? `✅ Başarılı (Doğru şekilde reddedildi: "${res11MB.json.error}")`
      : `❌ Hata: ${JSON.stringify(res11MB.json)}`
  );
}

test10MbLimit();
