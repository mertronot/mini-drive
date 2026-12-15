import {
  Info,
  ShieldCheck,
  HardDrive,
  Sparkles,
  Layers,
  FileCheck2,
  Users,
  CheckCircle2,
} from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Info className="w-6 h-6 text-blue-600" />
          Hakkında ve Mimari Tasarım Kararları
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          BTÖ-303 Ara Uygulama 6 — Mini Drive projesinin depolama mimarisi, güvenlik ve tasarım kararları.
        </p>
      </div>

      {/* Depolama Servisi Seçimi (Yönerge Zorunlu Kriteri) */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-blue-900 font-bold text-sm mb-3">
          <HardDrive className="w-5 h-5 text-blue-600" />
          <span>Depolama Servisi Seçimi ve Nedeni</span>
        </div>
        <blockquote className="p-4 bg-white/80 border-l-4 border-blue-600 rounded-r-xl text-slate-800 text-sm font-medium leading-relaxed italic">
          "Projemizde dosya depolama katmanı için, localhost ortamında tam gizlilik ve sunucu yetkilendirmesi sağlayan, Vercel/üretim ortamında ise Vercel Blob ve Supabase Storage adaptörlerine tek satırla geçişe olanak tanıyan soyutlanmış Güvenli Yerel/Bulut Depolama Mimarisi (Storage Provider Architecture) tercih edilmiştir. Bu sayede dosyalar doğrudan genel internete açılmak yerine yetkilendirme katmanından geçirilerek sunulmakta, hem hızlı yerel geliştirme hem de güvenli bulut yayınlanabilirliği en üst düzeyde sağlanmaktadır."
        </blockquote>
      </div>

      {/* Farklılaştırıcı Özellikler (Differentiators - 10 Puan) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <span>Geliştirilen Farklılaştırıcı Özellikler</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <strong className="text-slate-800 block text-sm mb-1">
              1. Izgara / Liste Görünümü Değiştirici
            </strong>
            <p className="text-slate-600">
              Dosya ve klasörler tek bir tıkla modern Google Drive kart ızgarası veya OneDrive detaylı satır listesi arasında anında dönüştürülebilir.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <strong className="text-slate-800 block text-sm mb-1">
              2. Canlı Dosya ve Klasör Arama
            </strong>
            <p className="text-slate-600">
              Üst arama çubuğu üzerinden kullanıcı kendi sürücüsündeki tüm klasör ve dosyalar arasında isme göre hızlı filtreleme yapabilir.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <strong className="text-slate-800 block text-sm mb-1">
              3. Yıldızlı (Favori) Öğeler Sistemi
            </strong>
            <p className="text-slate-600">
              Önemli klasör veya dosyalar yıldız ikonuna tıklanarak favorilere eklenebilir ve yan menüdeki "Yıldızlı Öğeler" sekmesinden hızla erişilebilir.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <strong className="text-slate-800 block text-sm mb-1">
              4. Herkese Açık Bağlantı ile Paylaşım (Bonus)
            </strong>
            <p className="text-slate-600">
              E-posta ile paylaşıma ek olarak, öğe sahibi dilediği zaman güvenli benzersiz token ile genel bağlantı oluşturabilir ve tek tıkla bağlantıyı iptal edebilir.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <strong className="text-slate-800 block text-sm mb-1">
              5. Sürükle-Bırak (Drag & Drop) Dosya Yükleme
            </strong>
            <p className="text-slate-600">
              Kullanıcı dosyaları doğrudan tarayıcı penceresine sürükleyip bırakarak yükleme başlatabilir; yükleme durumu anlık göstergeyle sunulur.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <strong className="text-slate-800 block text-sm mb-1">
              6. Sayfa İçi Görsel ve PDF Önizleme Modalı
            </strong>
            <p className="text-slate-600">
              Görseller listelerde küçük resim olarak sunulurken; tıklandığında hem JPG/PNG/WEBP görseller hem de PDF dökümanları sayfa içi modalda doğrudan önizlenir.
            </p>
          </div>
        </div>
      </div>

      {/* Güvenli Dosya İşleme & Yetkilendirme (10 Puan) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <span>Güvenlik ve Sunucu Taraflı Denetimler</span>
        </div>
        <div className="space-y-2 text-xs text-slate-600">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Sihirli Bayt (Magic Bytes) Doğrulaması:</strong> Dosya türü yalnızca uzantıya bakılarak değil, sunucuda ikili (binary) başlık baytları (JPEG için FF D8 FF, PNG için 89 50 4E 47, WEBP için RIFF...WEBP, PDF için %PDF) analiz edilerek doğrulanır. Uzantısı değiştirilmiş sahte dosyalar (ör. .exe dosyasının adını .jpg yapmak) sunucuda anında engellenir.
            </p>
          </div>

          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Yol Geçişi (Path Traversal) Koruması:</strong> Dosya ve klasör adlarındaki <code>../</code>, ters eğik çizgiler ve zararlı karakterler temizlenerek izole depolama anahtarlarıyla (UUID) saklanır.
            </p>
          </div>

          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Sunucu Taraflı Kota ve Boyut Denetimi:</strong> Dosya başına varsayılan 10 MB ve kullanıcı başına 50 MB kotaları sadece istemcide değil, sunucu API katmanında dosya diske yazılmadan önce kesin biçimde denetlenir.
            </p>
          </div>

          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Doğrudan URL Erişim Engeli:</strong> Dosyalar genel bir statik klasörde barındırılmaz; her indirme ve önizleme isteği kullanıcının oturum açmış kimliğini ve dosya üzerindeki izinlerini (sahip, düzenleyici veya görüntüleyici) sunucu tarafında sorgular. Yetkisiz erişimler 403 Forbidden ile reddedilir.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
