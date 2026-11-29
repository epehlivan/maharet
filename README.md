# Selim’in Stüdyosu

Selim (3. sınıf, 8 yaş) için BİLSEM çalışma stüdyosu, Ertuğrul için İstanbul özel okul sınav radarı ve ebeveyn paneli.

Faz 1 — tarayıcıda çalışan, derleme adımı olmayan statik bir web uygulamasıdır. Görsel dil, [Dışarıda](https://disarida.net) ile aynıdır: sıcak kâğıt paleti, kendi barındırılan *Cormorant Garamond* ve *Inter* yazıtipleri, çift çerçeveli parşömen kartlar, pas rengi kickler ve `◆ ◆ ◆` ayırıcılar.

Marka adı henüz kesinleşmediği için tek bir dosyadan değişir:

```js
// js/brand.js
export const brand = {
  name: "Selim’in Stüdyosu",
  // ...
};
```

## Ne var?

1. **BİLSEM Stüdyosu** — dört oynanabilir bilişsel oyun (Görsel Matris, Hafıza Dizisi, Dikkat & Fark, Mantık & Şifre), üç zorluk, ipucu, günlük 20 dakika hedefi, seri ve rozetler. Seanslar `localStorage` içinde kalır.
2. **Sınav Radarı** — resmi 2026–2027 BİLSEM takvimi ve kontrol listesi; İstanbul'dan doğrulanmış 20 okul (filtre, favori, durum, not, okul ekleme). 2027 kış sınavlarının şu an 4. sınıfta olanlar için olduğu, Selim'in kendi penceresinin 2027–2028 (tipik Ocak–Mart 2028) olduğu açıkça belirtilir. Uydurma tarih yazılmaz.
3. **Ebeveyn Paneli** — bugünkü süre, seri, doğruluk, dört alan özeti, sade Türkçe odak önerisi, son seanslar ve yaklaşan tarihler. «Örnek veri yükle» / «Verileri sıfırla».

Çocuk verisi bir sunucuya gitmez; her şey bu cihazın tarayıcısında durur.

## Yerelde çalıştırma

Derleme yoktur. Klasörün kökünden herhangi bir statik sunucu yeterlidir:

```bash
cd selim-studyo
python3 -m http.server 4173
# http://127.0.0.1:4173/
```

veya `npm start`.

Sınav radarı tarayıcısı (Node 18+; ek paket yok):

```bash
npm run radar              # raporu JSON olarak yazar, önbelleği değiştirmez
npm run radar:write        # data/radar-cache.json günceller (git'e eklenmez)
```

Bu betik resmi sayfaları çeker, görünür metni hash'ler ve önceki özetle karşılaştırır. Cloudflare Worker veya GitHub Actions cron ile aynı dosya kullanılabilir.

## GitHub'a itmek ve domaine almak

Depo kökü bu klasördür (`index.html` kökte olmalıdır). Cloudflare Pages, GitHub Pages veya Vercel için yapılandırma:

- **Çerçeve ön ayarı:** None / statik
- **Derleme komutu:** boş bırakın
- **Çıktı dizini:** `/` (klasörün kendisi)
- Özel alan adı Dışarıda'daki gibi kökte bağlanır (`disarida.net` örneği).

Cloudflare Pages örneği:

1. Bu klasörü GitHub'a itin.
2. [Cloudflare Pages](https://pages.cloudflare.com/) içinde depo seçin.
3. Derleme komutunu boş, çıktı dizinini boş/`/` bırakın.
4. Özel alanı bağlayın (DNS: CNAME veya A/AAAA, Cloudflare rehberindeki gibi).

GitHub Pages kullanırsanız kökü `/` (veya `docs/`) yapın; depoda `.nojekyll` vardır. Alt yolda (`kullanici.github.io/selim-studyo/`) göreli yollar çalışır.

## Klasör yapısı

```
index.html                 # uygulama kabuğu
manifest.webmanifest       # PWA
sw.js                      # çevrimdışı kabuk + yazıtipleri
css/styles.css             # Dışarıda ile aynı jetonlar
js/brand.js                # marka adı
js/app.js                  # üç sekme, yönlendirme
js/studyo.js, games.js     # stüdyo ve oyunlar
js/radar.js, panel.js, store.js
data/schools.json          # 20 okul, resmi bağlantılar
data/bilsem.json           # resmi takvim
data/radar-sources.json    # izlenecek sayfalar
scripts/check-radar.mjs
static/vendor/fonts/       # Cormorant Garamond + Inter (latin ve latin-ext, çevrimdışı ğüşıİöç)
```

## Kaynaklar

- [2026–2027 BİLSEM kılavuz duyurusu](https://orgm.meb.gov.tr/www/2026-2027-bilsem-ogrenci-tanilama-ve-yerlestirme-kilavuzu-yayimlandi/icerik/3701)
- Okul bağlantıları `data/schools.json` içinde, her kaydın resmi sayfasıyla birlikte durur.
