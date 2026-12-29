# SafeAccounts · İlan stüdyosu

Türkçe katman editörü ilk açılışta sarı 55K XP tasarımını 1110 × 750 piksel ve JPG ayarıyla gösterir. Proje tarayıcıda çalışır. İlan yayımlamaz, görselleri ve fontları sunucuya yüklemez.

## Çalıştırma

Node.js 22.23 ve npm 10 ile denendi. Proje klasöründe aşağıdaki komutları çalıştırın.

```sh
npm ci
npm run dev
```

[Editörü açın](http://127.0.0.1:5178/). Üretim için `npm run build` komutu statik uygulamayı `dist/` dizinine yazar. Göreli kaynak yolları alt dizinden yayını destekler.

## Kullanım

- **Hızlı düzenle** alanında 55000, 55.000 veya 55K XP girin. Kısa biçim yalnızca tam binlerde kullanılır. 100 XP bir set eder. Tam set çıkmıyorsa set bilgisi ve ayırıcı gizlenir. Özel metin için gösterimi değiştirin, serbest set yazısı için bağlantıyı kapatın.
- **Katmanlar** listesinden seçim yapın. Satırdaki ok grubu açar, çift tıklama adı düzenler. Tuvalde çift tıklama bir alt katmana, Esc üst gruba geçer. Shift ile birden fazla öğe seçin. Gruplama aynı düzeydeki katmanlarda çalışır. Köşeler ölçekler, ayrı yuvarlak tutamak döndürür. Alt tuşu yakalamayı geçici kapatır.
- Ok tuşları 1 px, Shift ile 10 px taşır. Cmd veya Ctrl ile Z geri alır, Shift ve Z yineler, D kopyalar, G gruplar. Delete seçimi siler. Özelliklerdeki X ve Y görünür sınır kutusunun sol üst köşesini gösterir.
- **Folyo** altında gövde, üst yırtık ve alt pres ayrı düzenlenir. Gövde maskesindeki kontrol noktalarını sürükleyebilir veya SVG yolunu yazabilirsiniz. Özel folyo için aynı oranda yazısız ve saydam PNG kullanın. Logo ve kart dokularını kendi alt katmanlarından değiştirin.
- **Proje menüsü** otomatik yerel kayda ek olarak şablonları, sarı tasarıma dönüşü ve taşınabilir proje ZIP’ini içerir. ZIP sahneyi, maskeyi, kaynak dokuları, fontları ve eklenen yerel verileri taşır. İçe aktarmada aynı sürümdeki yerleşik kaynaklar uygulamadan, eklenen görseller ve fontlar sahneden okunur. Kendi yüklediğiniz fontların dağıtım iznini kontrol edin. Tarayıcı verilerini silmeden veya adres değiştirirken projeyi indirin. Her adresin yerel kaydı ayrıdır.
- **Dışa aktar** ekranında dosya adı, gerçek çözünürlük, boyut ve nihai görsel yer alır. JPG ve PNG geri açılıp ölçülür. Serbest profilde destekleyen tarayıcılarda WebP de sunulur. İlan galerisi tek ilanın görsellerini saklar. Sıradaki ilk görsel kapaktır. Toplu üretim bağımsız ürünlerin virgülle ayrılmış ham XP sayılarını alır.
- **İlan kontrolleri** yerel `itemsatis.rules.json` verisini kullanır. Kontrol tarihi ve kaynaklar paneldedir. Yeni profil dosyasının farkları ve onay adımı gösterilir. Önerilen çözünürlük zorunlu değildir. Metin taraması öneri verir. Gömülü metin, QR, haklar, stok ve teslimat doğruluğu satıcı tarafından değerlendirilir. Canlı form kendiliğinden izlenmez.

## Çizim ve tasarım

Vite, React ve TypeScript kullanılır. Konva seçim çerçevesi ve kılavuzları ayrı tutar. Önizleme ve çıktı aynı Canvas 2D çizim işlevini kullanır. Yazıların gerçek piksel sınırları fontlar hazır olunca ölçülür. Sayılar yatay ölçek uygulanmadan ikili aramayla sığdırılır. Çıktı ara yüzeyi bellek bütçesine göre büyütülür, son boyuta tek adımda indirilir.

`layout.json` ve `reference-layout.json` iki yatay düzeni tanımlar. Kare düzende marka başlığı üst sıraya taşınır. Dikeyde başlık ve paket alt alta yerleşir. Kart ve folyo şeffaf PNG kaynaklarıdır. Gövde ve metal bölgelerde ışıklılık eğrileri, ortak kart kırpması, altı bağımsız vektör şerit, sabit tohumlu fırça dokusu ve vektör parıltılar kullanılır. Yerel font lisansları `public/fonts/` içindedir. Steam işareti Simple Icons vektöründen gelir. Marka hakları sahiplerine aittir.

Orijinal PSD ve birebir fontlar bulunmadığından yazı biçimleri, metal yansımaları ve fırça izleri referanstan farklıdır. Metinler, simgeler ve sayılar yeniden çizilir. Referans reklam uygulamaya gömülmez. Özel SVG’ler etkin içerik ve dış kaynaklar açısından denetlendikten sonra yerel PNG’ye çevrilir. Katman taşması dönüşmüş sınır kutularıyla tahmin edilir. Çok büyük çıktılarda tarayıcı bellek sınırları geçerlidir. Editörün yerel çalışma aralığı 32–10.000 px ve en fazla 32 megapikseldir.

## Testler ve görsel kanıtlar

Geliştirme sunucusu açıkken ikinci terminalde çalıştırın.

```sh
npx playwright install chromium webkit
npm run test:all
npm run build
```

Chromium ve WebKit’te XP biçimleri, 24 sayı ölçümü, 10 yazı tipi, dört bant konumu, logo ve kart hareketi, ölçü değişimi, geri alma, profil geçişi, JPG ve PNG indirme, yeniden açma ve temiz tarayıcıya proje aktarımı geçti. Chromium’da sürükleme, ölçek, dönüş, gruplama, maske, SVG, font, profil farkı ve geri yükleme ayrıca denendi. On görsellik galeri on birinciyi engelledi. Bağımsız on bir ürünün ZIP arşivinde on bir görsel doğrulandı.

İlk karşılaştırmada kart kırpma izi, düşük paket konumu, düz görünen şeritler, fırça kenarına yakın yazı ve parıltı yerleri düzeltildi. Gümüş pakette rakamların kontrastı artırıldı. Tek şeridin renk değişikliği diğer alanları etkilemedi. Siyah ve beyaz zeminde kenarlar incelendi.

Yerel çalışma klasöründe `npm run proof` üç özgün karşılaştırma dosyasını gerektirir. `references/yellow-55K.png`, `references/yellow-55000.png` ve `references/yellow-1000.png` yalnızca bu testte kullanılır. Referanslar, proje arşivleri ve test çıktıları Git deposunun dışında tutulur.

| İçerik | Yerel yol |
| --- | --- |
| 55K ve 55.000 çıktıları | `output/55K-1000.png`, `output/55K-1110.png`, `output/55000-1000.png`, `output/55000-1110.png` |
| Referans, çıktı, 250 px önizleme | `output/compare-55K-1000.png`, `output/compare-55K-1110.png`, `output/compare-55000-1000.png`, `output/compare-55000-1110.png` |
| Küçük paket | `output/compare-1000-1000.png`, `output/compare-1000-1110.png` |
| Metin ve logolar kapalı | `output/clean.png` |
| Renk, oran, bant ve zemin örnekleri | `output/variants.png`, `output/small.png`, `output/square.png`, `output/portrait.png` |
| Ölçümler ve editör | `output/measurements-chromium.json`, `output/measurements-webkit.json`, `output/studio-chromium.png`, `output/studio-webkit.png` |

## Temalar ve metin fırçaları

Hızlı düzenle paneli açılışta görünür. Sarı, Mercan, Buz, Lila ve Nane temaları zemin, desen, başlık, paket, şerit ve bant renklerini tek adımda değiştirir. Kilitli katmanlar korunur. Tüm tema değişikliğini tek geri alma ile kaldırabilirsiniz.

Bir yazıyı seçip Özellikler içindeki Fırça efekti seçeneğini açın. Fırça yazıyla birlikte taşınır. Fırçanın rengini ve boyutunu değiştirebilirsiniz. YÜKSELT! için mevcut bağımsız fırça katmanı kullanılır. Diğer yazılarda efekti kapatınca fırçasız yazı rengi geri gelir. Tema ve efekt testi için geliştirme sunucusu açıkken `node tests/themes.mjs` çalıştırın.

## Şifre ve son çalışmalar

İlk girişte bu tarayıcı profili için en az sekiz karakterlik bir şifre belirleyin. Sonraki açılışlarda aynı şifreyle giriş yapın. Sağ üstteki kilit, açık projeyi kaydedip çalışma alanını kapatır. Projelerim ekranından yeni bir çalışma başlatabilir, mevcut projeyi kopyalayabilir veya son çalışmalar arasında adla arama yapabilirsiniz.

GitHub Pages herkese açıktır. Her tarayıcı kendi yerel çalışma alanını oluşturur. Şifre bu yerel alandaki proje, şablon ve galeri verilerini korur. İlk kurulumda önceki sürümün aynı adreste tuttuğu kayıtlar da şifrelenir. Parola saklanmaz. Web Crypto ile PBKDF2-SHA-256 üzerinden türetilen anahtar ve AES-GCM kullanılır. Şifre kurtarma ve cihazlar arası eşitleme yoktur. İndirilen ZIP şifresizdir. Yedeğinizi güvenli yerde saklayın. Yerelden Pages’e geçmek için proje ZIP’ini indirip diğer adreste Proje aç ile içe aktarın.

Çalışan geliştirme sunucusunda ek testler için `node tests/projects.mjs` ve `node tests/themes.mjs webkit` komutlarını kullanın.
