const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const config = fs.readFileSync('.env.example', 'utf8').trimEnd();
if (!fs.existsSync('.env')) {
  fs.writeFileSync('.env', config + randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 });
  console.log('Yerel .env oluşturuldu.');
} else {
  console.log('Mevcut .env korundu.');
}
fs.closeSync(fs.openSync('prisma/dev.db', 'a'));
