# BTÖ-303 · Ara Uygulama 6 — Mini Drive

Bu uygulamada Google Drive ve OneDrive'dan esinlenen bir dosya yönetim ortamı (Mini Drive) geliştirecek ve Vercel'e yayınlayacaksınız.

## Genel bilgi

| Başlık | Açıklama |
| --- | --- |
| Süre | 4 saat (sınıf içi) |
| Çalışma biçimi | Bireysel |
| Yapay zekâ | Yapay zekâ ajanlarını kullanabilirsiniz |
| Teknoloji | Vercel'de çalışan bir yapı (ör. Next.js), bulut veri tabanı (ör. Supabase, Neon) ve bulut dosya depolama (Supabase Storage, Vercel Blob veya Cloudinary; seçimi siz yaparsanız). Laravel Vercel'de doğrudan çalışmadığı için bu uygulamada kullanılmaz |
| Teslim | Vercel adresi (vercel.app), ödev olarak iletilir. Ayrı bir kanaldan paylaşım gerekmez |
| GitHub | Zorunlu değil |

## Senaryo ve demo hesaplar

Kullanıcıların kendi alanlarında klasör ve dosya yönettiği, dosyalarını başkalarıyla paylaştığı bir ortam kuruyorsunuz. Tema yoktur; herkes aynı Mini Drive'ı yapar. Farkınızı farklılaştırıcı özellikte ve tasarım kararlarınızda göstereceksiniz.

Rol ayrımı yoktur: kayıt olan her üye aynı haklara sahiptir ve yalnızca kendi dosyalarının sahibidir.

### Demo hesaplar

Giriş sayfasında, giriş yapmadan görülebilecek şekilde iki demo hesap yazılı olmalı ve her zaman çalışmalıdır. Paylaşım ve yetki bu iki hesapla değerlendirilecektir.

| Hesap | E-posta | Şifre |
| --- | --- | --- |
| A | a@demo.com | Demo1234 |
| B | b@demo.com | Demo1234 |

A hesabında iç içe en az iki klasör ve birkaç dosya, ayrıca B ile paylaşılmış bir klasör hazır bulunması önerilir.

## Ortak kurallar

Aşağıdaki sekiz kural tüm modüller için geçerlidir.

1. **Bulut depolama.** Dosya içerikleri uygulamanın yerel diskine değil, bulut depolamaya kaydedilir (Vercel'de yerel disk kalıcı değildir). Dosyanın bilgileri (ad, tür, boyut, sahibi, klasörü, tarih, depodaki yolu) veri tabanında tutulur.
2. **Sınırlar.** Kabul edilen türler jpg, png, webp ve pdf; dosya başına en fazla 3 MB; kullanıcı başına toplam 20 MB kota. Sınırlar yalnızca arayüzde değil sunucuda da denetlenir.
3. **Güvenli dosya işleme.** Dosya türü uzantıya göre değil gerçek içeriğe göre doğrulanır (adı `.jpg` yapılmış bir `.exe` yüklenememelidir). Dosya adı temizlenir; yol karakterleri (`../` gibi) işe yaramaz. Aynı klasörde aynı adlı ikinci dosya güvenli biçimde ele alınır.
4. **Yetki sunucuda denetlenir.** Bir kullanıcı, başkasının özel klasörünü ya da dosyasını sayfa veya API adresini doğrudan açarak göremez. Depolama alanı herkese açık olmamalıdır; dosyalar yetki kontrolünden geçerek ya da süreli bağlantılarla sunulur.
5. **Giriş zorunlu.** Giriş ve kayıt sayfaları dışındaki tüm sayfalar giriş gerektirir.
6. **Girdi doğrulama.** Boş ad, çok uzun ad ve geçersiz işlemler sunucuda reddedilir; kullanıcıya anlaşılır bir mesaj gösterilir.
7. **Depo ve veri tabanı tutarlılığı.** Silme, taşıma ve ad değiştirme sonrasında depo ile veri tabanı birbirini tutmalıdır. Veri tabanında kaydı olmayan dosya ya da dosyası olmayan kayıt kalmamalıdır.
8. **Gizli anahtarlar.** Veri tabanı ve depolama anahtarları kodun içine yazılmaz, ortam değişkenlerinde tutulur.

## Modüller

Her modül kendi içinde bir CRUD (oluşturma, listeleme, güncelleme, silme) yapısı içerir ve ayrı puanlanır. Modüller birbirine bağlıdır (dosya klasörün içindedir, çöp kutusu silmeye dayanır); bu yüzden sırayla ilerlemeniz önerilir.

### Modül 1 — Üyelik ve depolama alanı

| İşlev | Beklenen davranış |
| --- | --- |
| Kayıt ve giriş | Ad soyad, e-posta ve şifreyle kayıt; giriş ve çıkış. Aynı e-postayla ikinci kayıt engellenir, şifre düz metin saklanmaz |
| Profil ve kota | Üye kendi profilini ve kullandığı alanı görür (ör. 4,2 / 20 MB). Kota doluysa yeni yükleme reddedilir |
| Profil düzenleme | Üye adını günceller |
| Hesap silme | Üye kendi hesabını siler; tüm klasör ve dosyaları depodan ve veri tabanından da silinir |

Yetki: Üye yalnızca kendi profilini görür ve düzenler.

### Modül 2 — Klasörler

| İşlev | Beklenen davranış |
| --- | --- |
| Oluşturma | Ana klasörde ya da başka bir klasörün içinde yeni klasör açma (en az 3 seviye iç içe). Aynı klasörde aynı adlı ikinci klasör engellenir |
| Listeleme ve gezinme | Klasörün içeriği (alt klasörler ve dosyalar) listelenir; yol çubuğu (Ana klasör > Ders > Ödevler) ile üst klasörlere dönülür |
| Yeniden adlandırma ve taşıma | Klasör adı değişir; başka bir klasöre taşınır. Bir klasör kendi içine ya da alt klasörüne taşınamaz |
| Silme | Klasör silindiğinde alt klasörleri ve dosyaları da onunla birlikte çöp kutusuna gider (Modül 4) |

Yetki: Klasörü yalnızca sahibi siler; düzenleme izni verilmiş kullanıcı (Modül 5) ad değiştirebilir ve taşıyabilir.

### Modül 3 — Dosyalar

| İşlev | Beklenen davranış |
| --- | --- |
| Yükleme | Seçili klasöre dosya yükleme (seçme ya da sürükle-bırakın), ilerleme göstergesi; tür, boyut ve kota hatalarında anlaşılır mesaj |
| Listeleme ve önizleme | Ad, tür, boyut ve tarih görünür; görseller listede küçük resim olarak, görsel ve PDF sayfa içinde önizlenir |
| İndirme | Dosya özgün adıyla indirilir |
| Yeniden adlandırma ve taşıma | Dosya adı değişir; başka bir klasöre taşınır. Dosyayı silme Modül 4'ün kapsamındadır |

Yetki: Dosyaya yalnızca sahibi ve izin verilmiş kullanıcılar erişebilir. Başkasının klasörüne, yükleme izni olmadan dosya eklenemez.

### Modül 4 — Çöp kutusu

| İşlev | Beklenen davranış |
| --- | --- |
| Çöpe taşıma | Silinen dosya ya da klasör veri tabanında “silindi” olarak işaretlenir ve normal listelerde görünmez |
| Çöp listesi | Silinen öğeler silinme tarihiyle listelenir |
| Geri yükleme | Öğe özgün klasörüne döner; özgün klasör silinmişse Ana klasöre geçer |
| Kalıcı silme | Çöpten silinen ya da çöpü boşalttığınızda öğeler depodan ve veri tabanından tamamen silinir; kullanılan alan (kota) güncellenir |

Yetki: Çöp kutusu yalnızca kullanıcının kendi öğelerini gösterir.

### Modül 5 — Paylaşım

| İşlev | Beklenen davranış |
| --- | --- |
| Paylaşma | Sahibi bir klasörü ya da dosyayı başka bir kullanıcıyla e-posta ile paylaşır ve izin türünü seçer: görüntüleyici ya da düzenleyici. Klasör paylaşılınca içindekilere de geçer |
| Benimle paylaşılanlar | Kullanıcı kendisiyle paylaşılan öğeleri ayrı bir ekranda görür ve açar |
| İzin değiştirme | Sahibi bir paylaşımın izin türünü günceller |
| Paylaşımı kaldırma | Sahibi paylaşımı kaldırır; kullanıcı erişimi anında kaybeder |

Yetki: Görüntüleyici görür ve indirir. Düzenleyici ek olarak yükleme, yeniden adlandırma ve taşıma yapabilir; silme ve paylaşım yönetimi yalnızca sahibine aittir. İzni olmayan kullanıcı adresi doğrudan açsa bile erişemez.

Bonus: Bağlantıyla paylaşma (bağlantıyı bilen herkes görüntüleyebilir, sahibi istediği an kapatabilir) zorunlu değildir; farklılaştırıcı özellik olarak sayılır.

## Değerlendirme

Toplam 100 puan: beş modülün her biri 14 puan, üç çapraz kriter toplam 30 puandır. Her modül kendi içinde puanlanır.

| Bölüm | Puan |
| --- | --- |
| Modül 1 — Üyelik ve depolama alanı | 14 |
| Modül 2 — Klasörler | 14 |
| Modül 3 — Dosyalar | 14 |
| Modül 4 — Çöp kutusu | 14 |
| Modül 5 — Paylaşım | 14 |
| Güvenli dosya işleme | 10 |
| Yayın ve demo hesaplar | 10 |
| Farklılaştırıcı özellik ve tasarım kararları | 10 |
| **Toplam** | **100** |

### Modül başına 14 puan

- **İşlevler (8 puan):** Modül tablosundaki dört işlevin her biri 2 puandır; işlev eksiksiz çalışıyorsa tam puan alır.
- **Yetki (3 puan):** Modülün yetki kuralları sunucu tarafında uygulanıyor.
- **Doğrulama ve tutarlılık (3 puan):** Hatalı ya da boş girdi reddediliyor; depo ile veri tabanı işlem sonrasında birbirini tutuyor.

### Çapraz kriterler

- **Güvenli dosya işleme (10 puan):** Tür gerçek içeriğe göre doğrulanıyor, dosya adı temizleniyor, boyut ve kota sunucuda denetleniyor, depolama alanı herkese açık değil.
- **Yayın ve demo hesaplar (10 puan):** Vercel adresi giriş yapmadan açılıyor, iki demo hesap giriş sayfasında yazılı ve çalışıyor, veri tabanı ve depolama canlı ortamda çalışıyor, gizli anahtarlar kodda değil.
- **Farklılaştırıcı özellik ve tasarım kararları (10 puan):** En az bir ek özellik (ör. ızgara/liste görünümü, arama, yıldızlı dosyalar, sürükle-bırak taşıma, bağlantıyla paylaşma, 3 MB üzeri dosyalar için doğrudan depolamaya yükleme). Seçtiğiniz depolama servisinin nedeni, giriş sonrası "Hakkında" sayfasında iki cümleyle yazılır. Ek özellik menüden ya da ana ekrandan erişilebilir olmalıdır.

## Teslim ve zaman planı

Teslim, Vercel adresinin ödev olarak iletilmesidir. Göndermeden önce aşağıdaki listeyi kontrol edin.

- [ ] Vercel adresi gizli sekmede, giriş yapmadan açılıyor
- [ ] Demo hesaplar (A ve B) giriş sayfasında yazılı ve canlı adreste çalışıyor
- [ ] Beş modülün dört işlevi de canlı adreste denendi
- [ ] Yükleme, çöpe taşıma ve kalıcı silme sonrası depo ile veri tabanı tutarlı (kullanılan alan doğru güncelleniyor)
- [ ] Uzantısı değiştirilmiş sahte dosya reddediliyor; 3 MB üzeri dosya ve kota aşımı reddediliyor
- [ ] A hesabının özel dosyası, B hesabıyla adres ya da API üzerinden açılmak istenince reddediliyor
- [ ] Gizli anahtarlar kodda değil, ortam değişkenlerinde
- [ ] “Hakkında” sayfasında depolama servisi seçimi yazılı
- [ ] Vercel adresini ödev olarak ilettim

### Önerilen zaman planı

İlk yayını erken yapın: boş bir uygulama bile olsa, depolama ve veri tabanı bağlantısıyla birlikte ilk 20 dakikada Vercel'e çıkarın.

| Dakika | İş |
| --- | --- |
| 0–20 | Planlama, çatı, veri tabanı ve depolama kurulumu, ilk Vercel yayını |
| 20–50 | Modül 1 — Üyelik ve depolama alanı |
| 50–95 | Modül 2 — Klasörler |
| 95–140 | Modül 3 — Dosyalar |
| 140–170 | Modül 4 — Çöp kutusu |
| 170–205 | Modül 5 — Paylaşım |
| 205–230 | Yetki ve güvenli dosya işleme kontrolü, demo veri, farklılaştırıcı özellik, “Hakkında” sayfası, son yayın |
| 230–240 | Tampon ve teslim kontrol listesi |
