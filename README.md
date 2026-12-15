# Mini Drive

**BTÖ-303** · [Ders yönergesi](ders-yonergesi.md)

Mini Drive, dosya ve klasörlerin saklanmasını, paylaşılmasını ve erişim izinlerinin yönetilmesini sağlayan bir web uygulamasıdır. Kullanıcılar paylaşılan içerikler için görüntüleme ve düzenleme yetkileri tanımlayabilir. Sunucu, yükleme sırasında dosya türünü, dosya boyutunu ve kullanıcının kalan depolama alanını denetler.

## İlk kurulum

Git, Node.js 24 LTS ve npm gerekir. Aşağıdaki komutları yeni bir klasör oluşturabileceğiniz bir terminalde çalıştırın.

```bash
git clone https://github.com/mertronot/mini-drive.git
cd mini-drive
npm ci
node setup.cjs
npx prisma db push
npm run seed
npm run dev
```

[Uygulamayı localhost üzerinde açın](http://localhost:3001). Sunucuyu durdurmak için **Ctrl+C** kullanın. Sonraki açılışlarda proje klasöründe yalnızca `npm run dev` çalıştırın.

## Kullanım

Giriş ekranındaki A ve B düğmeleri yerel örnek hesapları açar. A hesabında **Ders Notları** klasörünü inceleyin. B hesabına geçip **Benimle Paylaşılanlar** bölümüne bakın.

Bu sürümde kullanıcı başına 50 MB, dosya başına 10 MB sınırı vardır. JPG, PNG, WebP, PDF ve MP4 desteklenir. Dosyalar `storage/uploads/` altında, kayıtlar `prisma/dev.db` içinde tutulur. Kurulum yerel bir oturum anahtarı üretir. **Seed komutunu yeniden çalıştırmak demo hesaplarını ve verilerini sıfırlar.**

Sunucu açıkken başka bir terminalde `node test-e2e.js`, `node test-10mb.js` ve `node test-mp4.js` komutlarıyla kontrol edebilirsiniz. Son iki test örnek dosya yükler.

## Ekran görüntüleri

### Sürücüm

![Sürücüm](docs/ekranlar/1.png)

### B hesabıyla paylaşılanlar

![B hesabıyla paylaşılanlar](docs/ekranlar/2.png)

---

Bu sürüm, bulut hizmeti yapılandırması gerektirmeden yerel ortamda çalışır. Kişisel veriler ve gizli anahtarlar sürüm kontrolü dışında tutulmalıdır.
