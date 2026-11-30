# Maharet

1–8. sınıf için öğrenme, BİLSEM, özel ve MEB proje okulu hazırlığı platformu. Faz 1, tarayıcıda çalışan, derleme adımı olmayan statik bir uygulamadır. Görsel dil, Sekiz Durak (Kur’an-ı Kerim) projesindeki okuma temasıyla aynıdır: krem kâğıt paleti, zümrüt ve kehribar vurgu, kendi barındırılan *Newsreader* ve *Plus Jakarta Sans* yazıtipleri, yumuşak gölgeli yuvarlak kartlar ve yapışkan bulanık üst çubuk. Üst çubuktan **Aydınlık**, **Kâğıt** ve **Gece** temaları seçilir (`maharet:theme`; öğrenci verisi `maharet:db` anahtarından ayrı durur).

Pilot öğrenci **Selim (3. sınıf · Çekmeköy, İstanbul)** ile açılır; aynı kabuk birden fazla öğrenci profilini taşır ve ileride herkese açılacak şekilde kurulmuştur.

Marka adı henüz kesinleşmediği için tek bir dosyadan değişir:

```js
// js/brand.js
export const brand = {
  name: "Maharet",
  kicker: "Öğrenme ve Sınav Platformu",
  tagline: "1–8. sınıf · Öğrenme, BİLSEM, özel ve proje okulu hazırlığı",
};
```

## Ne var?

1. **Öğrenme Süreci** (varsayılan sekme) — sınıf seçici (1–8), okul dersleri ve merak alanları, MEB’e yaslanan ünite/konu kartları (özellikle 3. ve 4. sınıf zengin), kısa özet + örnek + pekiştirme soruları, özel konu ekleme (Anlat), ödev yardımı (Faz 1 yerel deneme kipi), Rehber (sesli anlat / sesli cevap, Web Speech API, `tr-TR`).
2. **BİLSEM Stüdyosu** — dört oynanabilir bilişsel oyun (Görsel Matris, Hafıza Dizisi, Dikkat & Fark, Mantık & Şifre), üç zorluk, ipucu, günlük 20 dakika hedefi, seri ve rozetler.
3. **Sınav Radarı** — resmi 2026–2027 BİLSEM takvimi (aday gösterme: 30 Kasım–4 Aralık 2026) ve kontrol listesi; İstanbul’dan doğrulanmış 52 kurum (32 özel okul/kampüs ve 20 MEB proje ortaokulu), ev adresi **Çekmeköy Mehmet Akif Mahallesi**’ne kuş uçuşu uzaklığına göre sıralanır. İlçe süzgeçlerinin yanında **Okul Türü** süzgeci (`Tümü`, `Özel Okul`, `MEB Proje Okulu`) vardır. Resmi 2027 duyurusu olanlar rozetle ayrılır; tarihi henüz açıklanmayanlar «Tipik Dönem» olarak işaretlenir. Uydurma tarih yazılmaz.
4. **Ebeveyn Paneli** — seçili öğrencinin MEB konu tamamlama özeti, BİLSEM’in dört bilişsel alanı, odak önerisi, son seanslar ve yaklaşan tarihler. «Örnek veri yükle» / «Verileri sıfırla» yalnızca aktif profili etkiler.

Tüm ilerleme, hedefler, seriler, rozetler, tamamlanan konular, BİLSEM seansları, radar favorileri ve panel analitikleri aktif `studentId` altında `localStorage` içinde durur (`maharet:db`). Şema, ileride Supabase veya Cloudflare D1’e taşınmaya hazırdır: `students[]`, `sessionsByStudent`, `topicsByStudent`, `radarByStudent`. Çocuk verisi bir sunucuya gitmez.

## Yerelde çalıştırma

Derleme yoktur. Klasörün kökünden herhangi bir statik sunucu yeterlidir:

```bash
cd selim-studyo
python3 -m http.server 4173
# http://127.0.0.1:4173/
```

veya `npm start`.

**Windows PC’de:** klasörü kopyaladıktan sonra `baslat.bat` (veya `baslat.ps1`) dosyasına çift tıklayın. Betik `http://localhost:4173/` adresinde yerel sunucuyu açar ve tarayıcıyı başlatır. Sırayla `python`, `py`, `npx serve` ve PowerShell’in gömülü `HttpListener` yedeği denenir; ek kurulum gerekmez (Python varsa tercih edilir).

Uzak bir Git deposuna itmeyin; bu paket yerelde çalışmak içindir.

Sınav radarı tarayıcısı (Node 18+; ek paket yok):

```bash
npm run radar              # raporu JSON olarak yazar, önbelleği değiştirmez
npm run radar:write        # data/radar-cache.json günceller (git'e eklenmez)
```

Bu betik resmi sayfaları çeker, görünür metni hash’ler ve önceki özetle karşılaştırır. Cloudflare Worker veya GitHub Actions cron ile aynı dosya kullanılabilir.

## GitHub’a itmek ve domaine almak

Depo kökü bu klasördür (`index.html` kökte olmalıdır). Cloudflare Pages, GitHub Pages veya Vercel için yapılandırma:

- **Çerçeve ön ayarı:** None / statik
- **Derleme komutu:** boş bırakın
- **Çıktı dizini:** `/` (klasörün kendisi)
- Özel alan adı Dışarıda’daki gibi kökte bağlanır (`disarida.net` örneği).

Cloudflare Pages örneği:

1. Bu klasörü GitHub’a itin.
2. [Cloudflare Pages](https://pages.cloudflare.com/) içinde depo seçin.
3. Derleme komutunu boş, çıktı dizinini boş/`/` bırakın.
4. Özel alanı bağlayın (DNS: CNAME veya A/AAAA, Cloudflare rehberindeki gibi).

GitHub Pages kullanırsanız kökü `/` (veya `docs/`) yapın; depoda `.nojekyll` vardır. Alt yolda (`kullanici.github.io/selim-studyo/`) göreli yollar çalışır.

## Klasör yapısı

```
index.html                 # uygulama kabuğu (4 sekme)
manifest.webmanifest       # PWA
sw.js                      # çevrimdışı kabuk + yazıtipleri
css/styles.css             # Sekiz Durak teması (Aydınlık / Kâğıt / Gece) + öğrenme ızgarası
js/brand.js                # marka adı, kicker, slogan, rehber adı
js/store.js                # çok öğrencili localStorage şeması
js/curriculum.js           # 1–8. sınıf ünite/konu haritası ve merak alanları
js/ogrenme.js, profiles.js, icons.js
js/app.js                  # yönlendirme
js/theme.js                # Aydınlık / Kâğıt / Gece okuma teması
js/studyo.js, games.js     # stüdyo ve oyunlar
js/radar.js, panel.js
data/schools.json          # 52 okul (32 özel + 20 MEB proje), resmi bağlantılar
data/bilsem.json           # resmi takvim
data/radar-sources.json    # izlenecek sayfalar
scripts/check-radar.mjs
static/vendor/fonts/       # Newsreader + Plus Jakarta Sans (latin ve latin-ext, çevrimdışı ğüşıİöç)
screenshots/               # güncel arayüz görüntüleri
```

## Kaynaklar

- [2026–2027 BİLSEM kılavuz duyurusu](https://orgm.meb.gov.tr/www/2026-2027-bilsem-ogrenci-tanilama-ve-yerlestirme-kilavuzu-yayimlandi/icerik/3701)
- Okul bağlantıları `data/schools.json` içinde, her kaydın resmi sayfasıyla birlikte durur.
