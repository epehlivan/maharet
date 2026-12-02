import { int, pick, shuffle, sample, finalize, textOpt, escapeHtml } from './core.js';

/* Kelime listeleri 3. sınıf düzeyine göre özgün olarak hazırlanmıştır. */
// [kelime, eş anlamlısı, düzey 0-3]
export const ES = [
  ['cevap', 'yanıt', 0], ['misafir', 'konuk', 0], ['kelime', 'sözcük', 0], ['hediye', 'armağan', 1], ['doktor', 'hekim', 1],
  ['yıl', 'sene', 0], ['ad', 'isim', 0], ['siyah', 'kara', 0], ['beyaz', 'ak', 1], ['kırmızı', 'al', 2],
  ['yaşlı', 'ihtiyar', 1], ['öğrenci', 'talebe', 2], ['istek', 'dilek', 1], ['ödül', 'mükâfat', 3], ['şehir', 'kent', 1],
  ['hikâye', 'öykü', 1], ['anı', 'hatıra', 2], ['sınav', 'imtihan', 2], ['okul', 'mektep', 3], ['rüya', 'düş', 2],
  ['akıl', 'us', 3], ['fakir', 'yoksul', 1], ['cesur', 'yürekli', 2], ['neşeli', 'şen', 2], ['vatan', 'yurt', 1],
  ['yüzyıl', 'asır', 3], ['soru', 'sual', 3], ['ilaç', 'deva', 3], ['kuvvet', 'güç', 1], ['ayrıntı', 'detay', 2],
  ['zaman', 'vakit', 1], ['müsaade', 'izin', 2], ['baba', 'peder', 3], ['tören', 'merasim', 3], ['savaş', 'harp', 3],
  ['barış', 'sulh', 3], ['ırmak', 'nehir', 1], ['ev', 'konut', 2], ['dost', 'arkadaş', 0], ['acele', 'telaş', 2],
];
// [kelime, zıt anlamlısı, düzey]
export const ZIT = [
  ['büyük', 'küçük', 0], ['uzun', 'kısa', 0], ['sıcak', 'soğuk', 0], ['açık', 'kapalı', 0], ['hızlı', 'yavaş', 0],
  ['kolay', 'zor', 0], ['eski', 'yeni', 0], ['gece', 'gündüz', 0], ['ileri', 'geri', 0], ['ağır', 'hafif', 1],
  ['ince', 'kalın', 1], ['dolu', 'boş', 0], ['erken', 'geç', 1], ['genç', 'yaşlı', 1], ['aydınlık', 'karanlık', 1],
  ['kuru', 'ıslak', 1], ['cesur', 'korkak', 1], ['temiz', 'kirli', 0], ['yakın', 'uzak', 0], ['ucuz', 'pahalı', 1],
  ['sert', 'yumuşak', 1], ['var', 'yok', 0], ['dar', 'geniş', 1], ['derin', 'sığ', 2], ['kalabalık', 'tenha', 3],
  ['cimri', 'cömert', 2], ['barış', 'savaş', 2], ['kazanmak', 'kaybetmek', 2], ['gelmek', 'gitmek', 1], ['almak', 'vermek', 1],
  ['iniş', 'çıkış', 2], ['başlangıç', 'bitiş', 2], ['tatlı', 'acı', 2], ['alçak', 'yüksek', 1], ['düz', 'eğri', 2],
  ['zengin', 'yoksul', 1], ['çalışkan', 'tembel', 1], ['neşeli', 'üzgün', 1], ['gerçek', 'hayal', 3], ['sabırlı', 'sabırsız', 2],
  ['ön', 'arka', 0], ['iç', 'dış', 0], ['alt', 'üst', 0], ['ölü', 'canlı', 2], ['kâr', 'zarar', 3], ['savunma', 'saldırı', 3],
];
// Bağlam cümleli (uzman) eş anlam soruları
const ES_CUMLE = [
  ['Dedem bize eski bir <u>hatıra</u> anlattı.', 'hatıra', 'anı'],
  ['Bu <u>asır</u> teknolojinin hızla geliştiği bir dönem.', 'asır', 'yüzyıl'],
  ['Yarışmayı kazanan takıma bir <u>mükâfat</u> verildi.', 'mükâfat', 'ödül'],
  ['Annem çarşıya gitmek için <u>müsaade</u> istedi.', 'müsaade', 'izin'],
  ['Öğretmen, sorunun <u>yanıtını</u> tahtaya yazdı.', 'yanıt', 'cevap'],
  ['Akşam bize <u>konuk</u> gelecek.', 'konuk', 'misafir'],
  ['Köprünün altından geniş bir <u>ırmak</u> akıyordu.', 'ırmak', 'nehir'],
  ['Bu <u>öykü</u> çok heyecanlıydı.', 'öykü', 'hikâye'],
  ['Okulda bayram <u>merasimi</u> yapıldı.', 'merasim', 'tören'],
  ['Kardeşim çok <u>yürekli</u> bir çocuktur.', 'yürekli', 'cesur'],
];

// Benzeşim ilişkileri: [ilişki adı, düzey, [[A,B],...]]
export const BENZ = [
  ['yavrusu', 0, [['inek', 'buzağı'], ['koyun', 'kuzu'], ['at', 'tay'], ['keçi', 'oğlak'], ['tavuk', 'civciv'], ['köpek', 'enik'], ['kurbağa', 'iribaş']]],
  ['çıkardığı ses', 0, [['kedi', 'miyavlamak'], ['köpek', 'havlamak'], ['at', 'kişnemek'], ['arı', 'vızıldamak'], ['yılan', 'tıslamak'], ['kurt', 'ulumak'], ['inek', 'böğürmek']]],
  ['rengi', 0, [['limon', 'sarı'], ['kömür', 'siyah'], ['kar', 'beyaz'], ['çimen', 'yeşil'], ['gökyüzü', 'mavi'], ['portakal', 'turuncu']]],
  ['işi', 1, [['kalem', 'yazmak'], ['makas', 'kesmek'], ['fırça', 'boyamak'], ['süpürge', 'süpürmek'], ['çekiç', 'çakmak'], ['iğne', 'dikmek'], ['anahtar', 'açmak'], ['silgi', 'silmek'], ['kürek', 'kazmak']]],
  ['barınağı', 1, [['kuş', 'yuva'], ['arı', 'kovan'], ['at', 'ahır'], ['tavuk', 'kümes'], ['köpek', 'kulübe'], ['koyun', 'ağıl'], ['ayı', 'in'], ['karınca', 'yuva']]],
  ['çalıştığı yer', 1, [['doktor', 'hastane'], ['öğretmen', 'okul'], ['aşçı', 'mutfak'], ['çiftçi', 'tarla'], ['hakem', 'saha'], ['pilot', 'kokpit'], ['kütüphaneci', 'kütüphane']]],
  ['parçası', 2, [['kitap', 'sayfa'], ['ağaç', 'yaprak'], ['araba', 'tekerlek'], ['el', 'parmak'], ['ev', 'oda'], ['kelime', 'harf'], ['cümle', 'kelime'], ['bisiklet', 'pedal']]],
  ['ölçü birimi', 2, [['uzunluk', 'metre'], ['ağırlık', 'kilogram'], ['zaman', 'saat'], ['sıvı', 'litre'], ['sıcaklık', 'derece'], ['para', 'lira']]],
  ['zıttı', 2, [['büyük', 'küçük'], ['sıcak', 'soğuk'], ['gece', 'gündüz'], ['dolu', 'boş'], ['ağır', 'hafif'], ['erken', 'geç'], ['yukarı', 'aşağı']]],
  ['giyildiği yer', 3, [['şapka', 'baş'], ['eldiven', 'el'], ['çorap', 'ayak'], ['atkı', 'boyun'], ['gözlük', 'göz'], ['yüzük', 'parmak']]],
  ['ortaya koyduğu eser', 3, [['yazar', 'kitap'], ['ressam', 'tablo'], ['besteci', 'beste'], ['heykeltıraş', 'heykel'], ['mimar', 'bina'], ['terzi', 'elbise'], ['arı', 'bal']]],
  ['bir önceki aşaması', 3, [['kelebek', 'tırtıl'], ['kurbağa', 'iribaş'], ['tavuk', 'yumurta'], ['ağaç', 'fidan'], ['ekmek', 'hamur'], ['un', 'buğday']]],
];

// Sınıflama: kategori → kelimeler; "aile" yakın kategorileri gösterir
export const KATEGORI = [
  ['meyve', 'yiyecek', ['elma', 'armut', 'kiraz', 'muz', 'üzüm', 'çilek', 'karpuz', 'şeftali', 'kayısı', 'erik', 'incir', 'mandalina']],
  ['sebze', 'yiyecek', ['havuç', 'ıspanak', 'patates', 'pırasa', 'lahana', 'brokoli', 'soğan', 'turp', 'marul', 'kereviz']],
  ['kuş', 'hayvan', ['serçe', 'kartal', 'güvercin', 'baykuş', 'leylek', 'karga', 'papağan', 'martı', 'şahin', 'kanarya']],
  ['böcek', 'hayvan', ['arı', 'karınca', 'kelebek', 'uğur böceği', 'sinek', 'çekirge', 'ateş böceği', 'sivrisinek']],
  ['memeli', 'hayvan', ['inek', 'aslan', 'tavşan', 'fil', 'zürafa', 'sincap', 'kedi', 'ayı', 'yunus', 'yarasa']],
  ['deniz taşıtı', 'taşıt', ['gemi', 'vapur', 'kayık', 'sandal', 'yat', 'feribot', 'denizaltı']],
  ['hava taşıtı', 'taşıt', ['uçak', 'helikopter', 'zeplin', 'sıcak hava balonu', 'planör']],
  ['kara taşıtı', 'taşıt', ['otobüs', 'kamyon', 'bisiklet', 'tren', 'tramvay', 'motosiklet', 'traktör', 'minibüs']],
  ['telli çalgı', 'çalgı', ['bağlama', 'keman', 'gitar', 'kanun', 'ud', 'arp']],
  ['vurmalı çalgı', 'çalgı', ['davul', 'darbuka', 'zil', 'tef', 'bateri', 'ksilofon']],
  ['üflemeli çalgı', 'çalgı', ['flüt', 'ney', 'zurna', 'kaval', 'trompet', 'klarnet']],
  ['gezegen', 'gökyüzü', ['Merkür', 'Venüs', 'Mars', 'Jüpiter', 'Satürn', 'Uranüs', 'Neptün']],
  ['mevsim', 'zaman', ['ilkbahar', 'yaz', 'sonbahar', 'kış']],
  ['ay adı', 'zaman', ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık']],
  ['gün adı', 'zaman', ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar']],
  ['geometrik şekil', 'şekil', ['üçgen', 'kare', 'daire', 'dikdörtgen', 'beşgen', 'altıgen']],
  ['duygu', 'soyut', ['sevinç', 'üzüntü', 'korku', 'merak', 'öfke', 'şaşkınlık', 'özlem']],
  ['meslek', 'insan', ['doktor', 'öğretmen', 'aşçı', 'çiftçi', 'pilot', 'itfaiyeci', 'mimar', 'terzi', 'veteriner']],
  ['organ', 'vücut', ['kalp', 'akciğer', 'mide', 'beyin', 'böbrek', 'karaciğer']],
  ['duyu organı', 'vücut', ['göz', 'kulak', 'burun', 'dil', 'deri']],
];

const cap = (w) => w.charAt(0).toLocaleUpperCase('tr') + w.slice(1);
function relSet(list) {
  const m = new Map();
  for (const [a, b] of list) {
    if (!m.has(a)) m.set(a, new Set()); if (!m.has(b)) m.set(b, new Set());
    m.get(a).add(b); m.get(b).add(a);
  }
  return m;
}
// Eş anlam grupları (geçişli) ve bunlardan türeyen zıtlıklar: “zengin” ↔ “yoksul”, “yoksul” = “fakir”
// ise “zengin” ↔ “fakir” de zıttır. Böylece çeldiricilerde ikinci bir doğru cevap çıkmaz.
function closeSyn(list) {
  const m = relSet(list);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [w, set] of m) for (const x of [...set]) for (const y of m.get(x) || []) {
      if (y !== w && !set.has(y)) { set.add(y); changed = true; }
    }
  }
  return m;
}
export const ES_REL = closeSyn(ES);
const synOf = (w) => new Set([w, ...(ES_REL.get(w) || [])]);
export const ZIT_REL = (() => {
  const m = new Map();
  for (const [a, b] of ZIT) {
    for (const x of synOf(a)) for (const y of synOf(b)) {
      if (!m.has(x)) m.set(x, new Set()); if (!m.has(y)) m.set(y, new Set());
      m.get(x).add(y); m.get(y).add(x);
    }
  }
  return m;
})();

export function anlam(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const mode = L === 3 && r() < 0.5 ? 'cumle' : pick(['es', 'zit'], r);
  if (mode === 'cumle') {
    const [cumle, w, ans] = pick(ES_CUMLE, r);
    const bad = new Set([w, ans, ...(ES_REL.get(w) || []), ...(ES_REL.get(ans) || [])]);
    const dist = [...(ZIT_REL.get(ans) || [])];
    const pool = shuffle(ES.flatMap(([a, b]) => [a, b]).filter((x) => !bad.has(x)), r);
    const opts = [...new Set([...dist, ...pool])].filter((x) => !bad.has(x)).slice(0, 3);
    const item = {
      prompt: 'Cümlede altı çizili sözcüğün yerine anlamı değişmeden hangisi kullanılabilir?',
      stem: `<p class="bz-sentence">${cumle}</p>`,
      explain: `“${w}” ile “${ans}” eş anlamlıdır; cümlede yer değiştirince anlam bozulmaz.`,
      check: (k) => k === 't:' + ans,
      layout: 'words', _rel: 'es', _w: w,
    };
    return finalize(item, [ans, ...opts].map(textOpt), r);
  }
  const src = mode === 'es' ? ES : ZIT;
  const rel = mode === 'es' ? ES_REL : ZIT_REL;
  const other = mode === 'es' ? ZIT_REL : ES_REL;
  const maxL = Math.min(3, L + (L >= 2 ? 1 : 0));
  const pairs = src.filter(([, , d]) => d <= maxL && d >= Math.max(0, L - 1));
  const [a, b] = pick(pairs, r);
  const [w, ans] = r() < 0.5 ? [a, b] : [b, a];
  const bad = new Set([w, ans, ...(rel.get(w) || [])]);
  // tuzak: kelimenin diğer ilişkideki eşi (eş anlam sorusunda zıt anlamlısı)
  const trap = [...(other.get(w) || [])].filter((x) => !bad.has(x));
  const pool = shuffle(src.flatMap(([x, y]) => [x, y]), r).filter((x) => !bad.has(x));
  const opts = [...new Set([...trap, ...pool])].slice(0, 3);
  const item = {
    prompt: mode === 'es' ? `“${w}” sözcüğünün EŞ anlamlısı hangisidir?` : `“${w}” sözcüğünün ZIT anlamlısı hangisidir?`,
    stem: '',
    explain: mode === 'es' ? `“${w}” ile “${ans}” aynı anlama gelir. ${trap.length ? `“${trap[0]}” ise zıt anlamlısıdır; dikkat!` : ''}` : `“${w}” ile “${ans}” birbirinin karşıtıdır. ${trap.length ? `“${trap[0]}” eş anlamlıdır, zıt değil.` : ''}`,
    check: (k) => k === 't:' + ans,
    layout: 'words', _rel: mode, _w: w,
  };
  return finalize(item, [ans, ...opts].map(textOpt), r);
}

export function benzesim(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const rels = BENZ.filter(([, d]) => d === L || (L === 3 && d >= 2));
  for (let g = 0; g < 200; g++) {
    const [name, , pairs] = pick(rels, r);
    const [p1, p2] = sample(pairs, 2, r);
    if (p1[1] === p2[1] || p1[0] === p2[0]) continue;
    const [A, B] = p1, [C, D] = p2;
    // C'nin bu ilişkide başka doğru cevabı olmamalı
    const valid = new Set(pairs.filter(([x]) => x === C).map(([, y]) => y));
    const sameRel = pairs.map(([, y]) => y).filter((y) => !valid.has(y) && y !== B);
    // tuzak: C ile başka ilişkide bağlı kelimeler
    const traps = BENZ.filter(([n]) => n !== name).flatMap(([, , ps]) => ps.filter(([x]) => x === C).map(([, y]) => y)).filter((y) => !valid.has(y));
    const opts = [...new Set([...shuffle(traps, r).slice(0, 1), B, ...shuffle(sameRel, r)])].filter((y) => !valid.has(y) && y !== C).slice(0, 3);
    if (opts.length < 3) continue;
    const item = {
      prompt: `${cap(A)} ile ${B} arasındaki ilişki, ${C} ile hangisi arasında da vardır?`,
      stem: `<div class="bz-analog-words"><span>${escapeHtml(A)}</span><i>→</i><span>${escapeHtml(B)}</span><b>gibi</b><span>${escapeHtml(C)}</span><i>→</i><span class="q">?</span></div>`,
      explain: `İlişki: ${A} → ${B} (${name}). Aynı ilişkiyi kurarız: ${C} → ${D}. İlk çift için kısa bir cümle kur, sonra aynı cümleyi ikinci çifte uygula. Seçeneklerde ${C} ile başka bir yoldan ilgili sözcükler de olabilir; ilişki türü aynı olmalı.`,
      check: (k) => k === 't:' + D,
      layout: 'words', _name: name, _C: C,
    };
    return finalize(item, [D, ...opts].map(textOpt), r);
  }
  throw new Error('benzeşim üretilemedi');
}

export function siniflama(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  for (let g = 0; g < 200; g++) {
    const cat = pick(KATEGORI, r);
    const fam = KATEGORI.filter(([n, f]) => n !== cat[0] && (L >= 1 ? f === cat[1] : f !== cat[1]));
    if (!fam.length) continue;
    const oc = pick(fam, r);
    const variant = L === 3 ? pick(['ortak', 'uyan'], r) : 'uymayan';
    const n = L >= 2 ? 5 : 4;
    if (variant === 'uymayan') {
      const same = sample(cat[2], n - 1, r);
      const odd = pick(oc[2].filter((w) => !cat[2].includes(w)), r);
      if (!odd || same.length < n - 1) continue;
      const opts = [odd, ...same];
      const item = {
        prompt: 'Hangi sözcük diğerleriyle aynı gruba girmez?',
        stem: '',
        explain: `${same.join(', ')} birer ${cat[0]}; “${odd}” ise ${oc[0]}. ${L >= 1 ? 'Gruplar birbirine yakın olduğu için önce tam olarak hangi ortak özelliği taşıdıklarını söylemek gerekir.' : ''}`,
        check: (k) => k === 't:' + odd,
        layout: 'words', _cat: cat[0],
      };
      return finalize(item, opts.map(textOpt), r);
    }
    if (variant === 'uyan') {
      const ex = sample(cat[2], 3, r);
      const ans = pick(cat[2].filter((w) => !ex.includes(w)), r);
      const others = sample(KATEGORI.filter(([nn, f]) => nn !== cat[0] && f === cat[1]).flatMap(([, , ws]) => ws).filter((w) => !cat[2].includes(w)), 3, r);
      if (!ans || others.length < 3) continue;
      const item = {
        prompt: `${ex.join(', ')}… Bu gruba hangisi de katılabilir?`,
        stem: '',
        explain: `${ex.join(', ')} birer ${cat[0]}. Seçeneklerden yalnızca “${ans}” ${cat[0]}; ötekiler yakın ama başka gruptan.`,
        check: (k) => k === 't:' + ans,
        layout: 'words', _cat: cat[0],
      };
      return finalize(item, [ans, ...others].map(textOpt), r);
    }
    // ortak: dört sözcüğün ortak grubu
    const ex = sample(cat[2], 4, r);
    const sibs = KATEGORI.filter(([nn, f]) => nn !== cat[0] && f === cat[1]).map(([nn]) => nn);
    const far = shuffle(KATEGORI.filter(([nn, f]) => f !== cat[1]).map(([nn]) => nn), r);
    const opts = [...sibs, ...far].slice(0, 3);
    if (opts.length < 3) continue;
    const item = {
      prompt: `${ex.join(', ')} — bu sözcüklerin hepsi hangi gruptadır?`,
      stem: '',
      explain: `Dördü de ${cat[0]}. Yakın gruplar (${sibs.slice(0, 2).join(', ') || '—'}) da seçeneklerde olabilir; her sözcüğü tek tek kontrol ederiz.`,
      check: (k) => k === 't:' + cat[0],
      layout: 'words', _cat: cat[0],
    };
    return finalize(item, [cat[0], ...opts].map(textOpt), r);
  }
  throw new Error('sınıflama üretilemedi');
}
