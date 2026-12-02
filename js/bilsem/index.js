import { rng, LEVELS, LEVEL_IDX } from './core.js';
import { matris, analoji, ustuste, dikkat, ayna, golge, parca } from './gorsel.js';
import { kup, katlama } from './uzamsal.js';
import { terazi, dizi, tablo, sifre } from './sayisal.js';
import { konum, sahne, rakam } from './hafiza.js';
import { anlam, benzesim, siniflama } from './sozel.js';

export { LEVELS, LEVEL_IDX };

export const GROUPS = [
  { id: 'gorsel', name: 'Görsel akıl yürütme', tone: 'e' },
  { id: 'uzamsal', name: 'Uzamsal düşünme', tone: 'a' },
  { id: 'sayisal', name: 'Sayısal akıl yürütme', tone: 's' },
  { id: 'hafiza', name: 'Hafıza ve dikkat', tone: 'b' },
  { id: 'sozel', name: 'Sözel akıl yürütme', tone: 'e' },
];

/**
 * Soru tipleri. `time` saniye cinsinden temel soru süresidir (seviyeyle biraz uzar).
 * Strateji metinleri çocuğa hitap eder.
 */
export const TYPES = [
  {
    id: 'matris', group: 'gorsel', gen: matris, time: 40, name: 'Görsel Matris', short: 'Matris',
    blurb: 'Satır ve sütunlardaki kuralı bul, eksik kutuyu tamamla.',
    steps: [
      'Önce yalnızca ilk satıra bak: soldan sağa ne değişiyor? Şekil mi, renk mi, doluluk mu, sayı mı?',
      'Sonra ilk sütuna bak: yukarıdan aşağı ne değişiyor?',
      'Zor sorularda her satırda her şekil (ya da renk) bir kez kullanılır. Eksik kutunun satırında hangisi yoksa o gelir.',
      'Seçeneklere en son bak. Her seçeneği tek tek kurala sor: “Şekli doğru mu? Rengi doğru mu? Doluluğu doğru mu?”',
    ],
    tip: 'Çeldiriciler genellikle doğru cevaptan tek bir özellikle ayrılır. Hepsini tek tek kontrol et.',
  },
  {
    id: 'analoji', group: 'gorsel', gen: analoji, time: 40, name: 'Şekil Analojisi', short: 'Analoji',
    blurb: 'A → B dönüşümünü bul, aynısını C’ye uygula.',
    steps: [
      'İlk iki şekli karşılaştır ve değişen her şeyi say: “renk değişti, yarım tur döndü, bir tane daha eklendi…”',
      'Değişmeyen özellikleri de not et; onlar üçüncü şekilde de aynı kalmalı.',
      'Bulduğun değişikliklerin hepsini üçüncü şekle uygula, hiçbirini atlama.',
    ],
    tip: 'Bir değişikliği unutmuş seçenek en sık yapılan hatadır. Kaç değişiklik bulduysan cevapta o kadar olmalı.',
  },
  {
    id: 'ustuste', group: 'gorsel', gen: ustuste, time: 45, name: 'Üst Üste Koyma', short: 'Üst üste',
    blurb: 'İki şekil üst üste konunca ne kalır? Birleşir mi, çakışanlar mı silinir?',
    steps: [
      'İlk satırdaki iki şekli kafanda üst üste koy ve üçüncüyle karşılaştır.',
      'Çakışan parçalara bak: üçüncü şekilde kalmışlar mı, silinmişler mi?',
      'Yalnızca birinde olan parçalara bak: kalıyorlar mı?',
      'Kuralı ikinci satırda doğrula, sonra son satıra uygula.',
    ],
    tip: 'Dört kural olabilir: hepsi birleşir, çakışanlar silinir, sadece ortaklar kalır, birinciden ikinci çıkarılır.',
  },
  {
    id: 'parca', group: 'gorsel', gen: parca, time: 45, name: 'Eksik Parça', short: 'Eksik parça',
    blurb: 'Desendeki boşluğa tam oturan parçayı bul.',
    steps: [
      'Desenin nasıl tekrar ettiğini bul: sıra sıra mı, çapraz mı, aynalı mı?',
      'Boşluğun hemen üstündeki ve solundaki kareleri devam ettir.',
      'Seçeneklerde kaydırılmış ya da ters çevrilmiş parçalar olur; parçanın her köşesini desene göre kontrol et.',
    ],
    tip: 'Aynalı desenlerde boşluğun karşı taraftaki eşini bul ve onu yansıt.',
  },
  {
    id: 'dikkat', group: 'hafiza', gen: dikkat, time: 35, name: 'Dikkat ve Fark', short: 'Dikkat',
    blurb: 'Farklı olanı ya da tıpatıp aynısını bul.',
    steps: [
      'Önce bir şekli “model” seç ve iyice incele: dış şekil, iç şekil, noktalar, yön.',
      'Ötekileri satır satır, soldan sağa modele göre tara.',
      'Desenli sorularda noktaları köşelerden başlayarak karşılaştır.',
    ],
    tip: 'Göz gezdirmek yerine düzenli tara: satır satır, hiç atlamadan.',
  },
  {
    id: 'ayna', group: 'uzamsal', gen: ayna, time: 40, name: 'Ayna ve Yansıma', short: 'Ayna',
    blurb: 'Şeklin aynadaki ya da sudaki görüntüsünü bul.',
    steps: [
      'Aynanın nerede olduğuna bak: sağda mı (dikey), altta mı (yatay)?',
      'Dikey aynada sağ-sol yer değiştirir, üst-alt aynı kalır. Yatay aynada üst-alt yer değiştirir.',
      'Aynaya en yakın parça, görüntüde de aynaya en yakındır.',
      'Eğik parçaların yönü de ters döner; döndürülmüş seçeneklere dikkat.',
    ],
    tip: 'Yansıma ile döndürme farklıdır. Döndürülmüş şekil aynadaki görüntü değildir.',
  },
  {
    id: 'golge', group: 'uzamsal', gen: golge, time: 35, name: 'Gölge ve Siluet', short: 'Gölge',
    blurb: 'Renkli şeklin gölgesini, ya da gölgeyi yapan şekli bul.',
    steps: [
      'Gölgede renkler ve desenler kaybolur, yalnızca dış sınır kalır.',
      'Şeklin çıkıntılarını say: kaç kare yukarıda, kaç kare sağda?',
      'Seçenekleri döndürmeden ve aynalamadan karşılaştır.',
    ],
    tip: 'Tek bir karesi kaymış seçenekler en zor çeldiricidir. Kenar kenar say.',
  },
  {
    id: 'kup', group: 'uzamsal', gen: kup, time: 50, name: 'Küp Sayma ve Görünüş', short: 'Küpler',
    blurb: 'Gizli küpler dahil say, belli yönden nasıl görüneceğini bul.',
    steps: [
      'Küpler havada duramaz: üstte bir küp varsa altında da küp vardır.',
      'Sütun sütun say: her sütunun kaç kat olduğunu bul ve topla.',
      'Arkadaki sütunlar öndekilerden kısa olamaz; gizli küpleri bu sayede bulursun.',
      'Görünüş sorularında okun yönüne kendini koy: her sütunda yalnızca en yüksek yığın görünür.',
    ],
    tip: 'Sadece görünen yüzleri saymak en sık yapılan hatadır. Gizli küpleri unutma.',
  },
  {
    id: 'katlama', group: 'uzamsal', gen: katlama, time: 50, name: 'Kâğıt Katlama', short: 'Katlama',
    blurb: 'Katlanıp delinen kâğıt açılınca delikler nerede olur?',
    steps: [
      'Kâğıdı açarken adımları tersten geri al: önce son katlamayı aç.',
      'Her açılışta delikler katlama çizgisine göre aynalanır; delik sayısı iki katına çıkar.',
      'İki katlamada 1 delik 4 delik olur, üç katlamada 8 delik olur.',
    ],
    tip: 'Deliklerin çizgiye uzaklığı aynada da aynıdır.',
  },
  {
    id: 'terazi', group: 'sayisal', gen: terazi, time: 55, name: 'Terazi Dengesi', short: 'Terazi',
    blurb: 'Dengedeki terazilerden şekillerin ağırlığını bul.',
    steps: [
      'En basit teraziden başla: “1 kare = 3 üçgen” gibi.',
      'Bildiğin ağırlıkları öteki terazilerde yerine koy.',
      'Her şeyi en küçük birime (üçgen) çevir, sonra topla.',
      'Bir kefeden aynı şeyi iki taraftan da çıkarırsan denge bozulmaz.',
    ],
    tip: 'Birim değiştirmek, karışık terazilerin anahtarıdır.',
  },
  {
    id: 'dizi', group: 'sayisal', gen: dizi, time: 45, name: 'Sayı Dizisi', short: 'Dizi',
    blurb: 'Sayıların kuralını bul, eksik sayıyı yaz.',
    steps: [
      'Ardışık iki sayının farkını yaz: +3, +3, +3…',
      'Farklar aynı değilse farkların kuralına bak: 1, 2, 3 artıyor mu? İki katına mı çıkıyor?',
      'Hâlâ bulamadıysan çarpma dene (×2, ×3) ya da iç içe iki dizi ara (tek sıradakiler / çift sıradakiler).',
      'Bulduğun kuralı tüm sayılarda dene.',
    ],
    tip: 'Uzman sorularda her sayı önceki ikisinin toplamı olabilir.',
  },
  {
    id: 'tablo', group: 'sayisal', gen: tablo, time: 55, name: 'Sayı Tablosu', short: 'Tablo',
    blurb: 'Satırlardaki işlem kuralını keşfet.',
    steps: [
      'İlk satırda toplama, çıkarma ve çarpmayı dene.',
      'Tutan kuralı ikinci satırda kontrol et; tutmuyorsa “2 katı”, “1 fazlası” gibi eklemeleri dene.',
      'İki satırda da tutan kuralı son satıra uygula.',
    ],
    tip: 'Sonuç sayılar büyükse çarpma işin içindedir.',
  },
  {
    id: 'sifre', group: 'sayisal', gen: sifre, time: 55, name: 'Harf–Rakam Şifre', short: 'Şifre',
    blurb: 'Şekil, harf ve rakam şifrelerini çöz.',
    steps: [
      'Örnekleri harf harf alt alta yaz: hangi harf hangi rakam?',
      'Aynı harf her yerde aynı rakamdır; bu sayede eksik harfleri başka örneklerden bulursun.',
      'Kaydırmalı şifrelerde ilk harfin kaç adım kaydığını say, sonra hepsine uygula.',
    ],
    tip: 'Seçeneklerde iki rakamı yer değiştirmiş cevaplar olur; sırayı kontrol et.',
  },
  {
    id: 'konum', group: 'hafiza', gen: konum, time: 25, name: 'Konum Hafızası', short: 'Konum',
    blurb: 'Yanan kareleri kısa bir süre izle, sonra hatırla.',
    steps: [
      'Kareleri tek tek değil, oluşturdukları şekil olarak gör: bir “L”, bir çizgi, bir köşe…',
      'Kenarlara ve köşelere göre yer tarif et: “sol üst köşe, ortanın altı…”',
      'Seçeneklerde tek bir karesi kaymış olan en çok yanıltır.',
    ],
    tip: 'Renkli sorularda önce yerleri, sonra renkleri hatırla.',
  },
  {
    id: 'sahne', group: 'hafiza', gen: sahne, time: 25, name: 'Sahne Hafızası', short: 'Sahne',
    blurb: 'Resme bak; ne vardı, kaç taneydi, neredeydi?',
    steps: [
      'Resmi satır satır, bir hikâye gibi oku: “ağaç, yanında balık, sonra iki yıldız…”',
      'Aynı türden olanları say: “3 yıldız, 2 kalp”.',
      'Yerleri köşelere göre tut: “güneş sağ üstteydi”.',
    ],
    tip: 'Resimde olmayanı sormak da sık görülür. Olanları sayarken olmayanları da fark et.',
  },
  {
    id: 'rakam', group: 'hafiza', gen: rakam, time: 25, name: 'Rakam Dizisi', short: 'Rakamlar',
    blurb: 'Tek tek görünen rakamları hatırla, tersten ya da sıralı söyle.',
    steps: [
      'Rakamları içinden sesli söyle ve ikişer üçer grupla: “4 7 2 / 9 1”.',
      'Tersten sorularda diziyi önce düz söyle, sonra sondan başa oku.',
      'Sıralama sorularında küçük rakamdan başlayarak hepsini yerleştir.',
    ],
    tip: 'Gözünü ekranda tut; rakam kaybolunca hemen tekrar et.',
  },
  {
    id: 'anlam', group: 'sozel', gen: anlam, time: 30, name: 'Eş ve Zıt Anlam', short: 'Eş/zıt',
    blurb: 'Sözcüklerin eş ve zıt anlamlılarını bul.',
    steps: [
      'Soruyu iki kez oku: EŞ mi soruyor, ZIT mı?',
      'Sözcüğü bir cümlede kullan ve seçeneği yerine koy: anlam aynı kaldı mı?',
      'Eş anlam sorusunda zıt anlamlı sözcük tuzak olarak verilebilir (ve tersi).',
    ],
    tip: 'Cümleli sorularda seçeneği cümleye yerleştirip yeniden oku.',
  },
  {
    id: 'benzesim', group: 'sozel', gen: benzesim, time: 35, name: 'Sözel Benzeşim', short: 'Benzeşim',
    blurb: 'Kelime çiftleri arasındaki ilişkiyi bul.',
    steps: [
      'İlk çift için kısa bir cümle kur: “Buzağı, ineğin yavrusudur.”',
      'Aynı cümleyi ikinci çifte uygula: “?, koyunun yavrusudur.”',
      'Seçeneklerde ilgili ama başka ilişkide olan sözcükler olur (koyunun barınağı, sesi…).',
    ],
    tip: 'İlişkinin yönü önemli: “kalem → yazmak” ile “yazmak → kalem” aynı değildir.',
  },
  {
    id: 'siniflama', group: 'sozel', gen: siniflama, time: 35, name: 'Sınıflama', short: 'Sınıflama',
    blurb: 'Gruba uymayanı, gruba uyanı ve ortak özelliği bul.',
    steps: [
      'Sözcüklerin ortak özelliğini bir kelimeyle söyle: “meyve”, “kuş”, “telli çalgı”.',
      'Grup çok genelse (ör. “hayvan”) daha dar bir grup ara (ör. “böcek”).',
      'Uymayanı bulunca nedenini söyleyebiliyor musun? Söyleyemiyorsan tekrar bak.',
    ],
    tip: 'Zor sorularda gruplar birbirine yakındır: sebze–meyve, kuş–böcek gibi.',
  },
];
export const TYPE_BY_ID = Object.fromEntries(TYPES.map((t) => [t.id, t]));

/** Soru süresi (saniye). */
export function itemTime(type, level) {
  const t = TYPE_BY_ID[type];
  const f = [1, 1, 1.1, 1.2][LEVEL_IDX[level] ?? 1];
  return Math.round((t.time * f) / 5) * 5;
}

export function makeItem(type, level, seed) {
  const t = TYPE_BY_ID[type];
  if (!t) throw new Error('Bilinmeyen tip: ' + type);
  const s = seed >>> 0;
  const r = rng(s ^ (hash(type) * 2654435761) ^ (LEVEL_IDX[level] * 97));
  const item = t.gen(level, r);
  item.type = type;
  item.level = level;
  item.seed = s;
  item.time = itemTime(type, level);
  return item;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function randomSeed() {
  return (Math.random() * 0xffffffff) >>> 0;
}
