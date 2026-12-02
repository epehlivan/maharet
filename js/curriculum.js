/**
 * MEB’e yaslanan ünite ve konu haritası (1–8. sınıf) ile merak alanları.
 * 3. ve 4. sınıflar daha zengin tutulmuştur. Resmi kazanım kodu iddia edilmez;
 * ünite adları ve sıra, yaygın ilkokul–ortaokul programına göredir.
 */
import { UNITS3 } from './curriculum3.js';

export const SUBJECTS = [
  { id: 'turkce', name: 'Türkçe', grades: [1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'matematik', name: 'Matematik', grades: [1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'hayat', name: 'Hayat Bilgisi', grades: [1, 2, 3] },
  { id: 'sosyal', name: 'Sosyal Bilgiler', grades: [4, 5, 6, 7, 8] },
  { id: 'fen', name: 'Fen Bilimleri', grades: [3, 4, 5, 6, 7, 8] },
  { id: 'ingilizce', name: 'İngilizce', grades: [1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'din', name: 'Din Kültürü', grades: [4, 5, 6, 7, 8] },
];

export const MERAK = [
  { id: 'uzay', name: 'Uzay' },
  { id: 'doga', name: 'Doğa' },
  { id: 'hayvanlar', name: 'Hayvanlar' },
  { id: 'satranc', name: 'Satranç' },
  { id: 'kodlama', name: 'Kodlama' },
  { id: 'muzik', name: 'Müzik' },
  { id: 'resim', name: 'Resim & Sanat' },
  { id: 'spor', name: 'Spor' },
  { id: 'masallar', name: 'Masallar & Hikâyeler' },
];

export function subjectsForGrade(grade) {
  const g = Number(grade);
  return SUBJECTS.filter((s) => s.grades.includes(g));
}

export function subjectById(id) {
  return SUBJECTS.find((s) => s.id === id) || MERAK.find((s) => s.id === id) || { id, name: id };
}

export function unitsKey(grade, subjectId, merak = false) {
  return merak || subjectId.startsWith('merak') || MERAK.some((m) => m.id === subjectId)
    ? `merak-${subjectId.replace(/^merak-/, '')}`
    : `${grade}-${subjectId}`;
}

export function getUnits(grade, subjectId) {
  const key = unitsKey(grade, subjectId);
  return UNITS[key] || [];
}

export function topicKey(grade, subjectId, unitId, topicId) {
  const merak = MERAK.some((m) => m.id === subjectId);
  if (merak) return `merak-${subjectId}-${unitId}-${topicId}`;
  return `${grade}-${subjectId}-${unitId}-${topicId}`;
}

export function allTopicIds(grade, subjectId) {
  const units = getUnits(grade, subjectId);
  const ids = [];
  for (const u of units) {
    for (const t of u.topics) ids.push(topicKey(grade, subjectId, u.id, t.id));
  }
  return ids;
}

export function findTopic(grade, subjectId, unitId, topicId) {
  const u = getUnits(grade, subjectId).find((x) => x.id === unitId);
  if (!u) return null;
  const t = u.topics.find((x) => x.id === topicId);
  if (!t) return null;
  return { unit: u, topic: t, key: topicKey(grade, subjectId, unitId, topicId) };
}

export const UNITS = 
{
  "1-matematik": [
    {
      "id": "u1",
      "title": "Doğal Sayılar (20’ye kadar ve sonrası)",
      "topics": [
        {
          "id": "t1",
          "title": "Sayıları tanıma ve sayma",
          "summary": "1. sınıfta nesneleri birer birer sayarak sayıları tanırız. Her sayının bir sırası vardır. 0 ‘hiç yok’ anlamına gelir. Ritmik saymalar (2’şer) oyunun parçasıdır.",
          "example": "3 elma ve 1 elma daha: 4 elma. Beş parmak, 5 sayısını gösterir.",
          "questions": [
            {
              "q": "2 + 1 kaçtır?",
              "choices": [
                "2",
                "3",
                "4"
              ],
              "answer": 1,
              "explain": "2’nin bir fazlası 3’tür."
            },
            {
              "q": "Hiç bilye yoksa bunu hangi sayı söyler?",
              "choices": [
                "0",
                "1",
                "10"
              ],
              "answer": 0,
              "explain": "0, yokluğu gösterir."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Karşılaştırma: daha çok, daha az",
          "summary": "İki grubun nesnelerini eşleştirerek hangisinin daha çok olduğunu anlarız. ‘>’ ve ‘<’ işaretleri ileride bu karşılaştırmayı yazar.",
          "example": "5 balon, 3 balondan daha çoktur.",
          "questions": [
            {
              "q": "7 ve 4 sayılarının hangisi daha büyüktür?",
              "choices": [
                "7",
                "4",
                "Eşit"
              ],
              "answer": 0,
              "explain": "7, 4’ten büyüktür."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Toplama ve Çıkarma",
      "topics": [
        {
          "id": "t1",
          "title": "Toplama anlamı",
          "summary": "Toplama, bir araya getirmektir. ‘+’ işareti ‘ve, daha’ anlamı taşır. Toplam, ‘hepsi kaç?’ sorusunun yanıtıdır.",
          "example": "2 kırmızı, 3 mavi kalem: 2+3=5 kalem.",
          "questions": [
            {
              "q": "4 + 2 kaçtır?",
              "choices": [
                "6",
                "5",
                "2"
              ],
              "answer": 0,
              "explain": "4’ün iki fazlası 6’dır."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Çıkarma anlamı",
          "summary": "Çıkarma, bir gruptan bir kısmını ayırmaktır. ‘−’ işareti ‘eksildi, gitti’ anlamındadır.",
          "example": "5 kuş vardı, 2’si uçtu: 5−2=3 kuş kaldı.",
          "questions": [
            {
              "q": "6 − 1 kaçtır?",
              "choices": [
                "5",
                "7",
                "6"
              ],
              "answer": 0,
              "explain": "6’dan 1 eksilince 5 kalır."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "Geometri ve Ölçme",
      "topics": [
        {
          "id": "t1",
          "title": "Şekilleri tanıma",
          "summary": "Üçgen, kare, dikdörtgen ve daire temel düzlem şekilleridir. Kenar ve köşe sayıları onları ayırır.",
          "example": "Dairenin köşesi yoktur; karenin 4 eşit kenarı vardır.",
          "questions": [
            {
              "q": "Hangisinin köşesi yoktur?",
              "choices": [
                "Üçgen",
                "Daire",
                "Kare"
              ],
              "answer": 1,
              "explain": "Daire yuvarlaktır, köşesi yoktur."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Uzunluk ve zamanın ilk adımları",
          "summary": "Nesneleri ‘uzun-kısa’, ‘ağır-hafif’ diye karşılaştırırız. Saat başlarını (tam saat) okumaya başlarız. Haftanın günleri sırayla ezberlenir.",
          "example": "Sabah kalkınca, akşam yatınca günün bölümlerini ayırırız. Saat 3’ü gösterdiğinde akrep 3’tedir.",
          "questions": [
            {
              "q": "Bir gün kaç saattir? (bilgi)",
              "choices": [
                "12",
                "24",
                "60"
              ],
              "answer": 1,
              "explain": "Bir gün 24 saattir."
            }
          ]
        }
      ]
    }
  ],
  "1-turkce": [
    {
      "id": "u1",
      "title": "Okuma Yazma ve Anlama",
      "topics": [
        {
          "id": "t1",
          "title": "Harfler, heceler ve kelimeler",
          "summary": "Sesler birleşerek hece, heceler birleşerek sözcük olur. Cümle büyük harfle başlar, nokta ile biter. Anladığını anlatmak, okumanın amacıdır.",
          "example": "‘e-l-m-a’ sesleri ‘elma’ sözcüğünü kurar.",
          "questions": [
            {
              "q": "Cümle hangi harfle başlar?",
              "choices": [
                "Küçük harfle",
                "Büyük harfle",
                "Sayıyla zorunlu"
              ],
              "answer": 1,
              "explain": "Cümleler büyük harfle başlar."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Dinleme ve sözlü anlatım",
          "summary": "Söz kesilmeden dinlemek, sırasını beklemek ve net cümle kurmak iletişimdir. Kısa bir olayı sırayla anlatmak anlatımı güçlendirir.",
          "example": "‘Önce parka gittik, sonra evimize döndük.’ cümlesi olay sırasını verir.",
          "questions": [
            {
              "q": "Arkadaşın konuşurken ne yapmak doğrudur?",
              "choices": [
                "Sözünü kesmek",
                "Dinlemek ve sıranı beklemek",
                "Bağırmak"
              ],
              "answer": 1,
              "explain": "Dinlemek iletişimin temelidir."
            }
          ]
        }
      ]
    }
  ],
  "1-hayat": [
    {
      "id": "u1",
      "title": "Okulumuzda Hayat",
      "topics": [
        {
          "id": "t1",
          "title": "Okulu tanıyalım",
          "summary": "Sınıf, bahçe, koridor ve tuvaletlerin güvenli ve temiz kullanımı öğrenilir. Öğretmeni ve arkadaşları dinlemek, teneffüs kurallarına uymak ilk sorumluluklardandır.",
          "example": "Zil çalınca sıraya girmek, bahçede koşarken birbirine dikkat etmek okul yaşamıdır.",
          "questions": [
            {
              "q": "Teneffüste merdivenlerde ne yapmak daha güvenlidir?",
              "choices": [
                "Koşmak",
                "Yavaş ve sıralı inmek",
                "Kayarak inmek"
              ],
              "answer": 1,
              "explain": "Merdivenlerde yürümek kazayı önler."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Evimizde Hayat",
      "topics": [
        {
          "id": "t1",
          "title": "Ailem ve evim",
          "summary": "Aile bireylerinin adlarını, ev adresinin temel bilgilerini ve evde basit iş bölümünü öğreniriz. Kendi yatağını toplamak, oyuncakları yerine koymak katkıdır.",
          "example": "Annesine, babasına veya bakımını üstlenen kişiye teşekkür etmek iletişimi güçlendirir.",
          "questions": [
            {
              "q": "Oyuncakları oynamayı bitince ne yapmak iyidir?",
              "choices": [
                "Yerde bırakmak",
                "Yerine koymak",
                "Pencereye atmak"
              ],
              "answer": 1,
              "explain": "Toplamak ev düzenine yardımdır."
            }
          ]
        }
      ]
    }
  ],
  "1-ingilizce": [
    {
      "id": "u1",
      "title": "Hello!",
      "topics": [
        {
          "id": "t1",
          "title": "Hello, goodbye ve renkler",
          "summary": "Hello, goodbye, yes, no, please, thank you ilk sözcüklerdir. Renkler: red, blue, yellow, green. ‘What’s your name?’ — ‘I’m … / My name is …’",
          "example": "Hello! My name is Ece. A red balloon.",
          "questions": [
            {
              "q": "‘Thank you’ ne demektir?",
              "choices": [
                "Lütfen",
                "Teşekkür ederim",
                "Hoşça kal"
              ],
              "answer": 1,
              "explain": "Thank you: teşekkürler."
            },
            {
              "q": "‘Blue’ hangi renktir?",
              "choices": [
                "Mavi",
                "Sarı",
                "Kırmızı"
              ],
              "answer": 0,
              "explain": "Blue: mavi."
            }
          ]
        }
      ]
    }
  ],
  "2-matematik": [
    {
      "id": "u1",
      "title": "Doğal Sayılar (100 ve 1000’e doğru)",
      "topics": [
        {
          "id": "t1",
          "title": "İki ve üç basamaklı sayılar",
          "summary": "Onluk ve birlik, sonra yüzlük kavramı pekişir. 47 = 4 onluk 7 birliktir. Ritmik sayma 2, 5, 10’ar yapılır. Sayı doğrusu sıralamayı gösterir.",
          "example": "83, 8 onluk ve 3 birliktir. 100, 10 onluktur.",
          "questions": [
            {
              "q": "56 sayısında kaç onluk vardır?",
              "choices": [
                "5",
                "6",
                "56"
              ],
              "answer": 0,
              "explain": "5 onluk 6 birlik."
            },
            {
              "q": "10’ar ritmik saymada 40’tan sonra ne gelir?",
              "choices": [
                "41",
                "50",
                "30"
              ],
              "answer": 1,
              "explain": "40 + 10 = 50."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Toplama, Çıkarma ve Çarpma",
      "topics": [
        {
          "id": "t1",
          "title": "Elde ve onluk bozma",
          "summary": "İki basamaklı toplamada birler toplanıp 10’u aşarsa elde oluşur. Çıkarmada üstteki rakam küçükse onluk bozulur.",
          "example": "38 + 27 = 65 (birler 15, elde 1). 52 − 18 = 34.",
          "questions": [
            {
              "q": "29 + 14 kaçtır?",
              "choices": [
                "33",
                "43",
                "13"
              ],
              "answer": 1,
              "explain": "29 + 14 = 43."
            },
            {
              "q": "40 − 8 kaçtır?",
              "choices": [
                "32",
                "48",
                "30"
              ],
              "answer": 0,
              "explain": "Onluk bozularak 32 bulunur."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Çarpma ve paylaştırmaya giriş",
          "summary": "Çarpma tekrarlı toplamadır: 5 × 2 = 5 + 5. Çarpım tablosunun küçük çarpanları ezberlenmeye başlar. Eşit paylaştırma bölmenin temelidir.",
          "example": "3 kutu, her birinde 4 bilye: 3 × 4 = 12. 12 bilye 3 çocuğa: her biri 4.",
          "questions": [
            {
              "q": "6 + 6 hangisine eşittir?",
              "choices": [
                "6 × 1",
                "6 × 2",
                "2 × 2"
              ],
              "answer": 1,
              "explain": "6’nın iki kez toplamı 6 × 2’dir."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "Geometri, Kesir ve Ölçme",
      "topics": [
        {
          "id": "t1",
          "title": "Yarım, çeyrek ve şekiller",
          "summary": "Bir bütün ikiye bölünürse yarım, dörde bölünürse çeyrek oluşur. Şekillerin kenar ve köşeleri sayılır. Çevre, kenarları toplamakla bulunur.",
          "example": "Bir elmanın yarısı 1/2’dir. Kenarı 4 cm olan karenin çevresi 16 cm’dir.",
          "questions": [
            {
              "q": "Bir bütünün dört eşit parçasından biri nedir?",
              "choices": [
                "Yarım",
                "Çeyrek",
                "İki bütün"
              ],
              "answer": 1,
              "explain": "Çeyrek 1/4’tür."
            }
          ]
        }
      ]
    }
  ],
  "2-turkce": [
    {
      "id": "u1",
      "title": "Okuma, Yazma ve Dil Bilgisi",
      "topics": [
        {
          "id": "t1",
          "title": "Metni anlama ve anlatma",
          "summary": "Kısa metinlerde kahraman, yer ve olay bulunur. Başlık ile içerik ilişkilendirilir. Yazarken nokta, soru işareti ve büyük harf kullanılır.",
          "example": "‘Kedi bahçede uyudu.’ cümlesinde kahraman kedi, yer bahçedir.",
          "questions": [
            {
              "q": "‘Adın ne?’ cümlesinin sonunda hangi işaret olur?",
              "choices": [
                ".",
                "?",
                "! zorunlu değil; soru işareti"
              ],
              "answer": 1,
              "explain": "Soru cümlesi soru işareti ister."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Sıfat ve eş-zıt anlamlı sözcükler",
          "summary": "Sıfat ismi niteler: küçük ev, kırmızı top. Büyük-küçük, uzun-kısa zıt; güzel-hoş eş anlama yakındır.",
          "example": "‘Minik kuş’ ifadesinde minik bir sıfattır.",
          "questions": [
            {
              "q": "‘Sıcak’ sözcüğünün zıt anlamlısı hangisidir?",
              "choices": [
                "Ilık",
                "Soğuk",
                "Yaz"
              ],
              "answer": 1,
              "explain": "Sıcak × soğuk."
            }
          ]
        }
      ]
    }
  ],
  "2-hayat": [
    {
      "id": "u1",
      "title": "Okul, Ev ve Doğa",
      "topics": [
        {
          "id": "t1",
          "title": "Güvenli yaşam ve doğa sevgisi",
          "summary": "Trafikte elini vermek değil, büyüklerle yaya geçidinden geçmek güvenlidir. Bitki ve hayvanlara zarar vermemek, suyu boşa akıtmamak doğa sevgisidir. Acil durumlarda 112 aranır.",
          "example": "Kırmızı ışıkta bekler, yeşil yanınca bakarız ve geçeriz.",
          "questions": [
            {
              "q": "Acil yardım için hangi numara aranır?",
              "choices": [
                "112",
                "1000",
                "11"
              ],
              "answer": 0,
              "explain": "112 acil çağrı merkezidir."
            }
          ]
        }
      ]
    }
  ],
  "2-ingilizce": [
    {
      "id": "u1",
      "title": "At School and My Family",
      "topics": [
        {
          "id": "t1",
          "title": "Aile, sayılar ve okul",
          "summary": "Mother, father, sister, brother; one–ten; book, pencil, bag. ‘This is my bag.’ ‘I have two sisters.’",
          "example": "This is my mother. I have a blue bag.",
          "questions": [
            {
              "q": "‘Father’ kime denir?",
              "choices": [
                "Baba",
                "Anne",
                "Kardeş"
              ],
              "answer": 0,
              "explain": "Father: baba."
            },
            {
              "q": "‘Pencil’ nedir?",
              "choices": [
                "Çanta",
                "Kalem",
                "Kitap"
              ],
              "answer": 1,
              "explain": "Pencil: kalem."
            }
          ]
        }
      ]
    }
  ],
  "3-matematik": UNITS3["3-matematik"],
  "3-turkce": UNITS3["3-turkce"],
  "3-hayat": UNITS3["3-hayat"],
  "3-fen": UNITS3["3-fen"],
  "3-ingilizce": UNITS3["3-ingilizce"],
  "4-matematik": [
    {
      "id": "u1",
      "title": "Doğal Sayılar",
      "topics": [
        {
          "id": "t1",
          "title": "En çok altı basamaklı sayılar",
          "summary": "4. sınıfta sayılar 1 000 000’a kadar okunur ve yazılır. Sınıf ayrımı (yüzler, binler, yüz binler) virgül veya boşlukla okumayı kolaylaştırır. Basamak ve sayı değeri ayrımı sürer.",
          "example": "325 047: 3 yüz bin, 2 on bin, 5 bin, 0 yüz, 4 on, 7 bir. Sayı değeri olarak 300 000 + 20 000 + 5 000 + 40 + 7.",
          "questions": [
            {
              "q": "450 302 sayısında on binler basamağındaki rakam hangisidir?",
              "choices": [
                "4",
                "5",
                "3"
              ],
              "answer": 1,
              "explain": "On binler, yüz binlerden sonraki basamaktır: 5."
            },
            {
              "q": "1 milyon kaç bindir?",
              "choices": [
                "100",
                "1000",
                "10"
              ],
              "answer": 1,
              "explain": "1 000 000 = 1000 bin."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Yuvarlama, tahmin ve örüntüler",
          "summary": "Sayılar 10, 100, 1000, 10 000 ve 100 000’lik dilimlere yuvarlanabilir. İşlem sonucu tahmin etmek kontrolü güçlendirir. Sayı örüntüleri bir kurala göre ilerler.",
          "example": "47 860’ı en yakın bine yuvarlamak 48 000 eder. Örüntü 5, 10, 15, 20… 5’er artar.",
          "questions": [
            {
              "q": "12 499 en yakın bine yuvarlanırsa kaç olur?",
              "choices": [
                "12 000",
                "12 500",
                "13 000"
              ],
              "answer": 0,
              "explain": "Yüzler 4 olduğu için 12 000’e yuvarlanır."
            },
            {
              "q": "3, 6, 9, 12, … örüntüsünün kuralı nedir?",
              "choices": [
                "2’şer artar",
                "3’er artar",
                "3 katına çıkar"
              ],
              "answer": 1,
              "explain": "Her adımda 3 eklenir."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Doğal Sayılarla İşlemler",
      "topics": [
        {
          "id": "t1",
          "title": "Toplama, çıkarma ve dört işlem problemleri",
          "summary": "Dört işlem problemlerinde önce soru cümlesi okunur: ne isteniyor, hangi bilgiler var, hangi işlem veya işlemler uygun? Tahmin, işlem, kontrol sırası izlenir. Parantez henüz sınırlıdır; işlem sırası problem cümlesinden çıkarılır.",
          "example": "Bir depoda 2450 kutu vardı, 380 kutu geldi, 615 kutu çıktı. Kalan: 2450 + 380 − 615 = 2215.",
          "questions": [
            {
              "q": "1800 + 250 − 100 işleminin sonucu kaçtır?",
              "choices": [
                "1950",
                "2150",
                "1550"
              ],
              "answer": 0,
              "explain": "1800+250=2050, 2050−100=1950."
            },
            {
              "q": "Problem çözerken ilk adım hangisi olmalıdır?",
              "choices": [
                "Hemen çarpma yapmak",
                "Nenin sorulduğunu anlamak",
                "Sonucu yuvarlamadan yazmamak"
              ],
              "answer": 1,
              "explain": "Önce ‘ne isteniyor?’ netleşir."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Çarpma ve bölme (üç basamaklıya giriş)",
          "summary": "Üç basamaklı bir sayı bir basamaklı bir sayıyla çarpılabilir; 10, 100, 1000 ile çarpma ve bölme pratik kurallara dayanır. Bölmede adım adım bölüm, çarpma, çıkarma, indirme izlenir. Kalan, bölenden küçük olmalıdır.",
          "example": "214 × 3 = 642. 3600 ÷ 100 = 36. 85 ÷ 4 = 21 kalan 1.",
          "questions": [
            {
              "q": "125 × 4 kaçtır?",
              "choices": [
                "500",
                "425",
                "129"
              ],
              "answer": 0,
              "explain": "125 × 4 = 500."
            },
            {
              "q": "480 ÷ 10 kaçtır?",
              "choices": [
                "48",
                "4800",
                "470"
              ],
              "answer": 0,
              "explain": "Bir sayı 10’a bölünürse sağdaki sıfır kalkar (tam bölünüyorsa)."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "Kesirler",
      "topics": [
        {
          "id": "t1",
          "title": "Kesir türleri ve birim kesirlerle karşılaştırma",
          "summary": "Birim kesir, basit kesir (pay paydaydan küçük), birim olmayan kesirler tanınır. Paydaları eşit kesirler paylarına göre, payları 1 olan kesirler paydalarına göre (payda büyüdükçe parça küçülür) karşılaştırılır.",
          "example": "1/8, 1/3’ten küçüktür çünkü bütün daha çok parçaya bölünmüştür. 3/5, 1/5’ten büyüktür.",
          "questions": [
            {
              "q": "Hangisi daha büyüktür?",
              "choices": [
                "1/2",
                "1/8",
                "1/10"
              ],
              "answer": 0,
              "explain": "Pay 1 iken payda küçüldükçe kesir büyür; yarım en büyüğüdür."
            },
            {
              "q": "Payı paydasından küçük olan kesre ne denir?",
              "choices": [
                "Basit kesir",
                "Birim olmayan doğal sayı",
                "Tam sayı"
              ],
              "answer": 0,
              "explain": "Pay < payda ise basit kesirdir."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Kesir kadarını bulma",
          "summary": "Bir çokluğun birim kesir kadarını bulmak, o çokluğu paydaya bölmek demektir. 1/4’ü 12’nin: 12 ÷ 4 = 3’tür. Bu, problemlerde ‘kaç tanesi?’ sorusuna cevap verir.",
          "example": "20 elmanın 1/5’i 4 elmadır.",
          "questions": [
            {
              "q": "16’nın 1/4’ü kaçtır?",
              "choices": [
                "4",
                "8",
                "12"
              ],
              "answer": 0,
              "explain": "16 ÷ 4 = 4."
            },
            {
              "q": "Bir şeridin 1/2’si 9 cm ise şeridin tamamı kaç cm’dir?",
              "choices": [
                "18",
                "9",
                "4,5"
              ],
              "answer": 0,
              "explain": "Yarım 9 ise bütün 18’dir."
            }
          ]
        }
      ]
    },
    {
      "id": "u4",
      "title": "Geometri",
      "topics": [
        {
          "id": "t1",
          "title": "Açılar ve çokgenler",
          "summary": "Açılar dar (90’dan küçük), dik (90), geniş (90 ile 180 arası) olarak sınıflanır. Üçgen, kare, dikdörtgen, köşegen kavramları pekişir. İsimlendirme köşe harfleriyle yapılır.",
          "example": "Bir dik üçgende bir açı 90 derecedir. Karenin köşegenleri birbirine eşittir.",
          "questions": [
            {
              "q": "120 derecelik bir açı hangi türdedir?",
              "choices": [
                "Dar",
                "Dik",
                "Geniş"
              ],
              "answer": 2,
              "explain": "90 ile 180 arası geniş açıdır."
            },
            {
              "q": "Bir üçgenin kaç iç açısı vardır?",
              "choices": [
                "2",
                "3",
                "4"
              ],
              "answer": 1,
              "explain": "Üçgenin 3 iç açısı vardır."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Çevre ve alan",
          "summary": "Çevre, kenarların toplamıdır. Alan, bir yüzeyin kapladığı yerdir; dikdörtgende uzun kenar × kısa kenar, karede kenar × kenar ile bulunur. Birim karelerle de alan sayılabilir.",
          "example": "5 cm’ye 3 cm’lik dikdörtgenin çevresi 16 cm, alanı 15 cm²’dir.",
          "questions": [
            {
              "q": "Kenarı 6 cm olan karenin alanı kaç cm²’dir?",
              "choices": [
                "24",
                "36",
                "12"
              ],
              "answer": 1,
              "explain": "6 × 6 = 36."
            },
            {
              "q": "Uzun kenarı 8, kısa kenarı 2 olan dikdörtgenin çevresi kaçtır?",
              "choices": [
                "16",
                "20",
                "10"
              ],
              "answer": 1,
              "explain": "8+2+8+2=20."
            }
          ]
        }
      ]
    },
    {
      "id": "u5",
      "title": "Ölçme ve Veri",
      "topics": [
        {
          "id": "t1",
          "title": "Uzunluk, zaman, sıvı ve tartı",
          "summary": "km, m, cm, mm ilişkileri; saat-dakika-saniye; litre-mililitre; kilogram-gram birimleri kullanılır ve birbirine çevrilir. 1 km = 1000 m, 1 kg = 1000 g, 1 L = 1000 mL.",
          "example": "2 kg 300 g = 2300 g. 3 saat 20 dakika = 200 dakikadır.",
          "questions": [
            {
              "q": "3 kilogram kaç gramdır?",
              "choices": [
                "300",
                "3000",
                "30"
              ],
              "answer": 1,
              "explain": "1 kg = 1000 g, 3 kg = 3000 g."
            },
            {
              "q": "2 litre 250 mililitre kaç mL’dir?",
              "choices": [
                "2250",
                "2502",
                "4250"
              ],
              "answer": 0,
              "explain": "2000 + 250 = 2250 mL."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Sütun grafiği ve sıklık tablosu",
          "summary": "Veriler sıklık tablosuna işlenir, sütun grafiğine aktarılır. En çok, en az, fark ve toplam soruları grafikten okunur. Uygun başlık ve eksen adı grafik okumayı kolaylaştırır.",
          "example": "Pazartesi 12, salı 8 kitap okunmuşsa pazartesi 4 kitap fazladır; iki günde 20 kitap okunmuştur.",
          "questions": [
            {
              "q": "Bir grafikte en yüksek sütun neyi gösterir?",
              "choices": [
                "En az tercih edileni",
                "En çok olan değeri",
                "Ortalama rengi"
              ],
              "answer": 1,
              "explain": "En yüksek sütun en büyük niceliktir."
            }
          ]
        }
      ]
    }
  ],
  "4-turkce": [
    {
      "id": "u1",
      "title": "Okuma ve Anlama",
      "topics": [
        {
          "id": "t1",
          "title": "Ana fikir, yardımcı fikir ve özet",
          "summary": "Metnin ana fikri, yazarın asıl iletisidir. Yardımcı fikirler bunu örnek ve gerekçeyle destekler. Özet; başı, gelişmeyi ve sonucu kısa, kendi cümlelerimizle verir. Başlık çoğu kez ana fikre ipucu olur.",
          "example": "Bir metin ‘Yardımlaşmanın hayatı kolaylaştırdığını’ anlatıyorsa örnek olaylar yardımcı fikirdir.",
          "questions": [
            {
              "q": "Özet yazarken ne yapılır?",
              "choices": [
                "Metin olduğu gibi kopyalanır",
                "Önemli bölümler kısaca, kendi sözcüklerimizle yazılır",
                "Sadece alıntı tırnağı konur"
              ],
              "answer": 1,
              "explain": "Özet özgün ve kısadır."
            },
            {
              "q": "Yardımcı fikir ne işe yarar?",
              "choices": [
                "Ana fikri destekler",
                "Noktalama öğretir",
                "Yazarı değiştirir"
              ],
              "answer": 0,
              "explain": "Yardımcı fikir ana fikri taşır."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Sözcük türlerine giriş",
          "summary": "İsim (ad), sıfat (niteleme ve belirtme), zamir (o, bu, ben), fiil (iş, oluş, kılış) 4. sınıfta daha bilinçli ayrılır. Noktalama: tırnak, iki nokta, virgül kullanımı pekişir.",
          "example": "‘Küçük kedi bahçede koştu.’ cümlesinde küçük sıfat, kedi isim, koştu fiildir.",
          "questions": [
            {
              "q": "‘Koştu’ sözcüğü hangi türdedir?",
              "choices": [
                "İsim",
                "Fiil",
                "Sıfat"
              ],
              "answer": 1,
              "explain": "Koşmak bir eylemdir, fiildir."
            },
            {
              "q": "‘Bu’ sözcüğü çoğu kez hangi görevde kullanılır?",
              "choices": [
                "Zamir veya işaret",
                "Fiil",
                "Bağlaç zorunlu"
              ],
              "answer": 0,
              "explain": "Bu, işaret zamiri/sıfatı olarak kullanılır."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Millî Kültür ve Atatürk",
      "topics": [
        {
          "id": "t1",
          "title": "Millî Mücadele’den Cumhuriyet’e",
          "summary": "Millî Mücadele, vatanın bağımsızlığı için verilen süreçtir. 30 Ağustos 1922 Başkomutanlık Meydan Muharebesi’nin zaferidir. 29 Ekim 1923’te Cumhuriyet ilan edilmiş, Atatürk ilk cumhurbaşkanı olmuştur. İnkılaplar toplumsal hayatı yenilemiştir.",
          "example": "Harf inkılabı, yeni Türk harflerinin kabulüyle okuma yazmayı yaygınlaştırmayı amaçlamıştır.",
          "questions": [
            {
              "q": "30 Ağustos hangi zaferle anılır?",
              "choices": [
                "Çanakkale deniz zaferi",
                "Başkomutanlık Meydan Muharebesi",
                "İstanbul’un fethi"
              ],
              "answer": 1,
              "explain": "30 Ağustos 1922 zaferidir."
            },
            {
              "q": "Cumhuriyet’in ilk cumhurbaşkanı kimdir?",
              "choices": [
                "Mustafa Kemal Atatürk",
                "İsmet İnönü ilk günden",
                "Fatih Sultan Mehmet"
              ],
              "answer": 0,
              "explain": "Atatürk ilk cumhurbaşkanıdır."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "Anlatım ve Yazma",
      "topics": [
        {
          "id": "t1",
          "title": "Olay yazısı ve duygu bildirimi",
          "summary": "Olay yazısında yer, zaman, kişiler ve olay sırası açık olmalıdır. Giriş-gelişme-sonuç planı okumayı kolaylaştırır. Duygu ve düşünce yazılarında gerekçe vermek metni güçlendirir.",
          "example": "‘Dün sabah parkta …’ diye başlayan bir paragraf, zaman ve yer bildirerek olayı kurar.",
          "questions": [
            {
              "q": "Bir olay yazısının sonunda genelde ne olur?",
              "choices": [
                "Olayın sonucu veya öğrenilen ders",
                "Sadece virgül",
                "Konu değişmesi zorunlu değildir ama sonuç iyidir"
              ],
              "answer": 0,
              "explain": "Sonuç, olayı bağlar."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Deyim ve atasözüne giriş",
          "summary": "Atasözleri uzun deneyimden süzülmüş, öğüt veren kalıplaşmış sözlerdir. Deyimler genellikle gerçek anlamının dışında, mecaz bir durum anlatır. Her ikisi de bağlam içinde anlaşılır.",
          "example": "‘Damlaya damlaya göl olur’ bir atasözüdür; birikmenin gücünü anlatır. ‘Eli açık’ cömert anlamında bir deyimdir.",
          "questions": [
            {
              "q": "‘Damlaya damlaya göl olur’ ne anlatır?",
              "choices": [
                "Suyun boşa aktığını",
                "Küçük birikimlerin zamanla büyük sonuç doğurduğunu",
                "Gölün tehlikeli olduğunu"
              ],
              "answer": 1,
              "explain": "Birikme ve sabrı vurgular."
            }
          ]
        }
      ]
    }
  ],
  "4-sosyal": [
    {
      "id": "u1",
      "title": "Birey ve Toplum",
      "topics": [
        {
          "id": "t1",
          "title": "Kimlik, aidiyet ve birlikte yaşama",
          "summary": "Kimliğimiz adımız, ailemiz, yaşadığımız yer, dilimiz ve kültürümüzle oluşur. Toplumda haklar ve sorumluluklar birliktedir. Farklı kültürlerden insanlarla saygı içinde yaşamak toplumsal barışı destekler.",
          "example": "Bir öğrencinin hem ailesine hem okuluna hem yaşadığı kente aidiyeti olabilir.",
          "questions": [
            {
              "q": "Bir hakkın yanında genelde ne bulunur?",
              "choices": [
                "Sorumluluk",
                "Cezanın kendisi",
                "Sessizlik zorunluluğu"
              ],
              "answer": 0,
              "explain": "Hak ve sorumluluk birlikte düşünülür."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Kültür ve Miras",
      "topics": [
        {
          "id": "t1",
          "title": "Somut ve somut olmayan miras",
          "summary": "Camiler, köprüler, evler somut kültürel mirastır. Türküler, masallar, el sanatları, bayram gelenekleri somut olmayan mirastır. Koruma, gelecek kuşaklara aktarmak demektir.",
          "example": "Ayasofya somut; Nevruz kutlamaları veya bir yöre türküsü somut olmayan miras örneğidir.",
          "questions": [
            {
              "q": "Hangisi somut kültürel mirasa örnektir?",
              "choices": [
                "Bir türkü",
                "Tarihî bir köprü",
                "Bir masal anlatımı"
              ],
              "answer": 1,
              "explain": "Köprü fiziksel, somut bir yapıdır."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "İnsanlar, Yerler ve Çevreler",
      "topics": [
        {
          "id": "t1",
          "title": "Harita, yön ve yer şekilleri",
          "summary": "Haritalarda kuzey genelde üsttedir. Ölçek, haritadaki uzunluğun gerçekte kaç birime denk geldiğini gösterir. Dağ, ova, plato, vadi yer şekilleridir. Türkiye’nin dağları, ovaları ve kıyıları yaşamı etkiler.",
          "example": "İstanbul’un kuzeyinde Karadeniz, güneyinde Marmara Denizi vardır.",
          "questions": [
            {
              "q": "Haritada genelde üst yön hangisidir?",
              "choices": [
                "Güney",
                "Kuzey",
                "Batı"
              ],
              "answer": 1,
              "explain": "Geleneksel olarak üst kuzeydir."
            },
            {
              "q": "İstanbul’un güneyindeki deniz hangisidir?",
              "choices": [
                "Karadeniz",
                "Marmara Denizi",
                "Akdeniz"
              ],
              "answer": 1,
              "explain": "Güneyde Marmara vardır."
            }
          ]
        }
      ]
    },
    {
      "id": "u4",
      "title": "Bilim, Teknoloji ve Toplum",
      "topics": [
        {
          "id": "t1",
          "title": "Teknolojiyi bilinçli kullanmak",
          "summary": "Teknoloji hayatı kolaylaştırır ancak süre, içerik ve güvenlik sınırları gerekir. Bilginin kaynağını sorgulamak, başkasının izni olmadan fotoğraf paylaşmamak dijital vatandaşlığın parçasıdır.",
          "example": "Ödev için güvenilir bir kaynaktan yararlanmak, tanımadığı siteden gelen bağlantıya tıklamamayı da içerir.",
          "questions": [
            {
              "q": "İnternette başkasının fotoğrafını paylaşmadan önce ne yapılmalıdır?",
              "choices": [
                "İzni alınmalıdır",
                "Filtre eklemek yeter",
                "Hemen herkese açık paylaşılmalıdır"
              ],
              "answer": 0,
              "explain": "İzin, kişilik haklarının temelidir."
            }
          ]
        }
      ]
    }
  ],
  "4-fen": [
    {
      "id": "u1",
      "title": "Yer Kabuğu ve Dünya’mızın Hareketleri",
      "topics": [
        {
          "id": "t1",
          "title": "Yer kabuğu, kayaçlar ve fosiller",
          "summary": "Yer kabuğu kayaçlardan oluşur. Kayaçlar zamanla aşınır, kırılır, toprak oluşumuna katkı sağlar. Fosiller, geçmiş canlıların kalıntılarıdır ve yer tarihine ışık tutar. Deprem, yer kabuğundaki hareketlerle ilgilidir; güvenli davranış öğrenilir.",
          "example": "Çamur içinde kalan bir yaprak izi, zamanla taşlaşırsa fosile dönüşebilir.",
          "questions": [
            {
              "q": "Fosil nedir?",
              "choices": [
                "Yalnızca canlı bir bitki",
                "Geçmiş canlılara ait kalıntı veya iz",
                "Yeni yağmur suyu"
              ],
              "answer": 1,
              "explain": "Fosiller geçmiş yaşamın izleridir."
            },
            {
              "q": "Deprem anında güvenli davranış hangisidir?",
              "choices": [
                "Asansöre binmek",
                "Sağlam bir eşyanın yanına çök-kapan-tutun",
                "Balkonuna çıkmak"
              ],
              "answer": 1,
              "explain": "Çök-kapan-tutun temel güvenlik hareketidir."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Dünya’nın hareketleri ve etkileri",
          "summary": "Dünya’nın kendi ekseni etrafında dönmesi gece-gündüzü, Güneş çevresinde dolanması (ve eksen eğikliği) mevsimleri etkiler. Mevsimler tarımı, giyimi ve gündelik hayatı değiştirir.",
          "example": "Yazın Güneş ışınları yöremize daha dik gelir, günler uzar; kışın tersi olur.",
          "questions": [
            {
              "q": "Mevsimlerin oluşumunda etkili temel durum hangisidir?",
              "choices": [
                "Ay’ın evreleri tek başına",
                "Dünya’nın Güneş çevresindeki dolanması ve eksen eğikliği",
                "Sadece rüzgâr"
              ],
              "answer": 1,
              "explain": "Dolanma ve eksen eğikliği mevsimleri belirler."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Besinlerimiz ve İnsan",
      "topics": [
        {
          "id": "t1",
          "title": "Besin grupları ve sindirime giriş",
          "summary": "Besinler vücuda enerji, büyüme ve onarım sağlar. Protein, vitamin, mineral ve su farklı görevler üstlenir. Aşırı şeker ve tuz tüketimi sakıncalı olabilir. Diş sağlığı ve yıkama, sindirimin ilk basamağı olan ağızla başlar.",
          "example": "Süt ve yoğurt kemikler için önemli mineraller içerir; meyve-sebze vitamin kaynağıdır.",
          "questions": [
            {
              "q": "Kemik gelişimi için sık önerilen besin grubu hangisidir?",
              "choices": [
                "Süt ve ürünleri",
                "Sadece şeker",
                "Gazlı içecek"
              ],
              "answer": 0,
              "explain": "Süt ürünleri kalsiyum açısından zengindir."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "Kuvvetin Etkileri",
      "topics": [
        {
          "id": "t1",
          "title": "Kuvvet, şekil değiştirme ve manyetizma",
          "summary": "Kuvvet cisimleri hareket ettirebilir, durdurabilir, yön değiştirebilir veya şeklini değiştirebilir (ör. hamuru sıkmak). Sürtünme, hareketi zorlaştırabilir; kimi zaman (yürümek) gereklidir. Mıknatısların kutupları vardır; aynı kutuplar iter, zıt kutuplar çeker.",
          "example": "Bir arabanın durması sürtünmeyle ilişkilidir. İki mıknatısın aynı kutupları yaklaştırılınca birbirini iter.",
          "questions": [
            {
              "q": "Aynı manyetik kutuplar birbirine yaklaşınca ne olur?",
              "choices": [
                "Çekerler",
                "Iterler",
                "Işık çıkarırlar zorunlu"
              ],
              "answer": 1,
              "explain": "Aynı kutuplar iter, zıtlar çeker."
            },
            {
              "q": "Hamuru sıkınca şeklinin değişmesi neyi gösterir?",
              "choices": [
                "Kuvvetin şekil değiştirebileceğini",
                "Hamurun canlı olduğunu",
                "Kuvvetin hiç etkisi olmadığını"
              ],
              "answer": 0,
              "explain": "Kuvvet biçim de değiştirebilir."
            }
          ]
        }
      ]
    },
    {
      "id": "u4",
      "title": "Maddenin Özellikleri ve Işık-Ses",
      "topics": [
        {
          "id": "t1",
          "title": "Erime, donma, kaynama, buharlaşma",
          "summary": "Isı alan madde eriyebilir veya buharlaşabilir; ısı veren madde donabilir. Kaynama, sıvının belirli bir sıcaklıkta hızlı buharlaşmasıdır. Bu değişimler maddenin tanınmasında kullanılır.",
          "example": "Suyun 0 °C civarında donması, 100 °C’de (standart basınçta) kaynaması klasik örneklerdir.",
          "questions": [
            {
              "q": "Sıvının katıya dönüşmesine ne denir?",
              "choices": [
                "Erime",
                "Donma",
                "Kaynama"
              ],
              "answer": 1,
              "explain": "Donma: sıvı → katı."
            },
            {
              "q": "Çamaşırların kuruması hangi olaya daha yakındır?",
              "choices": [
                "Buharlaşma",
                "Donma",
                "Yoğuşmanın tersi değil; buharlaşma"
              ],
              "answer": 0,
              "explain": "Sudan gaza geçiş buharlaşmadır."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Aydınlatma ve ses",
          "summary": "Işık kaynakları doğal veya yapay olabilir. Saydam maddeler ışığı geçirir, saydam olmayanlar gölge oluşturur. Ses bir titreşimdir, kulağımızla algılanır; çok yüksek ses işitmeye zarar verebilir.",
          "example": "Cam saydamdır; karton ışığı geçirmez ve gölge yapar. Fısıltı düşük, klakson yüksek şiddette bir sestir.",
          "questions": [
            {
              "q": "Hangisi ışığı daha iyi geçirir?",
              "choices": [
                "Karton",
                "Cam",
                "Tahta kapı"
              ],
              "answer": 1,
              "explain": "Cam saydam bir maddedir."
            }
          ]
        }
      ]
    },
    {
      "id": "u5",
      "title": "İnsan, Çevre ve Basit Elektrik",
      "topics": [
        {
          "id": "t1",
          "title": "Çevre kirliliği ve geri dönüşüm",
          "summary": "Hava, su ve toprak kirliliği canlıları etkiler. Atıkları azaltmak, yeniden kullanmak ve geri dönüştürmek (üç R’ye yakın düşünce) çevreyi korur. Işık ve ses kirliliği de birer çevre sorunudur.",
          "example": "Pilleri evsel çöpe değil, toplanma kutularına atmak toprağı ve suyu korur.",
          "questions": [
            {
              "q": "Kullanılmış piller nereye atılmalıdır?",
              "choices": [
                "Bahçeye",
                "Özel toplanma / geri dönüşüm kutusuna",
                "Dereye"
              ],
              "answer": 1,
              "explain": "Piller ayrı toplanmalıdır."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Basit elektrik devresi",
          "summary": "Basit bir devrede kaynak (pil), iletken tel ve bir alıcı (lamba) bulunur. Devre açıksa lamba yanmaz, kapalıysa (yol tamamsa) yanar. Bazı maddeler elektriği iletir (metal), bazıları iletmez (plastik, lastik).",
          "example": "Anahtar, devreyi açıp kapatarak lambayı kontrol eder.",
          "questions": [
            {
              "q": "Lamba yanmıyorsa olası neden hangisidir?",
              "choices": [
                "Devre açıktır veya kopuktur",
                "Metal tel her zaman kopuktur diyemeyiz; açık devre yeter",
                "Pil her zaman boştur zorunlu değil; açık devre de yeter"
              ],
              "answer": 0,
              "explain": "Yol tamam değilse akım dolaşmaz."
            },
            {
              "q": "Hangisi iyi bir yalıtkandır (elektriği iletmez)?",
              "choices": [
                "Bakır tel",
                "Plastik sap",
                "Demir çivi"
              ],
              "answer": 1,
              "explain": "Plastik genellikle yalıtkandır."
            }
          ]
        }
      ]
    }
  ],
  "4-ingilizce": [
    {
      "id": "u1",
      "title": "Classroom, Days and Weather",
      "topics": [
        {
          "id": "t1",
          "title": "Günler, aylar ve hava",
          "summary": "Days: Monday–Sunday. Weather: sunny, rainy, cloudy, windy, snowy, hot, cold. ‘What’s the weather like?’ — ‘It’s sunny.’ Months ve mevsim sözcükleri (spring, summer, autumn, winter) eklenir.",
          "example": "Today is Tuesday. It’s cloudy and cool.",
          "questions": [
            {
              "q": "‘It’s rainy.’ ne demektir?",
              "choices": [
                "Hava yağmurlu",
                "Hava sıcak",
                "Hava rüzgârlı"
              ],
              "answer": 0,
              "explain": "Rainy: yağmurlu."
            },
            {
              "q": "‘Sunday’ hangi gündür?",
              "choices": [
                "Pazartesi",
                "Pazar",
                "Cuma"
              ],
              "answer": 1,
              "explain": "Sunday: pazar."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Daily Routines and Food",
      "topics": [
        {
          "id": "t1",
          "title": "Günlük işler ve sevdiğim yiyecekler",
          "summary": "I get up, I have breakfast, I go to school, I do my homework, I go to bed. Saatlerle birlikte ‘at eight o’clock’ kullanılır. Yiyeceklerde I like / I don’t like yapıları pekişir.",
          "example": "I get up at seven o’clock. I like cheese, but I don’t like olives.",
          "questions": [
            {
              "q": "‘I get up’ ne demektir?",
              "choices": [
                "Yatarım",
                "Kalkarım",
                "Yemek yerim"
              ],
              "answer": 1,
              "explain": "Get up: kalkmak."
            },
            {
              "q": "‘I don’t like milk.’ cümlesi ne anlatır?",
              "choices": [
                "Süt severim",
                "Sütü sevmem",
                "Sütüm yok mutlaka"
              ],
              "answer": 1,
              "explain": "Don’t like: sevmem."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "Places and Ability",
      "topics": [
        {
          "id": "t1",
          "title": "Yerler ve can (yapabilmek)",
          "summary": "School, park, library, zoo, market, home sık kullanılan yerlerdir. ‘I can swim.’ yetenek; ‘I can’t fly.’ olumsuz yetenektir. ‘Where is the park?’ yer sorusudur.",
          "example": "I can ride a bike in the park. I can’t drive a car.",
          "questions": [
            {
              "q": "‘I can swim.’ ne demektir?",
              "choices": [
                "Yüzebilirim",
                "Yüzemem",
                "Yüzmek istemem"
              ],
              "answer": 0,
              "explain": "Can: yapabilmek."
            },
            {
              "q": "‘Library’ nedir?",
              "choices": [
                "Kütüphane",
                "Market",
                "Havuz"
              ],
              "answer": 0,
              "explain": "Library: kütüphane."
            }
          ]
        }
      ]
    }
  ],
  "4-din": [
    {
      "id": "u1",
      "title": "Günlük Hayatta İnanç ve İbadet",
      "topics": [
        {
          "id": "t1",
          "title": "Temel kavramlar ve güzel ahlak",
          "summary": "Din Kültürü dersinde inanç, ibadet ve ahlak konuları, farklı inançlara saygıyla birlikte işlenir. Doğruluk, merhamet, paylaşmak ve selamlaşmak güzel ahlak örnekleridir. Temizlik, birçok inanç geleneğinde önemsenir.",
          "example": "Bir arkadaşının inancına saygı göstermek, kendi inancını yaşarken başkasını incitmemek temel bir ilkedir.",
          "questions": [
            {
              "q": "Farklı inançlardan insanlara nasıl yaklaşmak doğrudur?",
              "choices": [
                "Alay ederek",
                "Saygı ve hoşgörüyle",
                "Konuşmayı tamamen yasaklayarak"
              ],
              "answer": 1,
              "explain": "Saygı, birlikte yaşamın temelidir."
            },
            {
              "q": "Hangisi güzel ahlaka örnektir?",
              "choices": [
                "Yalan söylemek",
                "Muhtaç olana yardım etmek",
                "Alay etmek"
              ],
              "answer": 1,
              "explain": "Yardımlaşma güzel ahlaktır."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Birlikte Barış İçinde Yaşamak",
      "topics": [
        {
          "id": "t1",
          "title": "Yardımlaşma ve kardeşlik",
          "summary": "Toplumda yardımlaşma, komşuluk ve iyilik temporer değil süreklidir. Paylaşmak sadece mal değil, zaman ve ilgiyi de kapsar. Barış, farklılıkları yok etmek değil, onlarla güven içinde yaşamaktır.",
          "example": "Hasta bir komşuya yemek götürmek hem komşuluk hem merhamet örneğidir.",
          "questions": [
            {
              "q": "Barış içinde yaşamak neyi gerektirir?",
              "choices": [
                "Herkesin aynı olması",
                "Farklılıklara saygı",
                "Sadece kendi grubunu düşünmek"
              ],
              "answer": 1,
              "explain": "Saygı, barışın temelidir."
            }
          ]
        }
      ]
    }
  ],
  "5-matematik": [
    {
      "id": "u1",
      "title": "Doğal Sayılar ve İşlemler",
      "topics": [
        {
          "id": "t1",
          "title": "Çok basamaklı sayılar ve işlem özellikleri",
          "summary": "5. sınıfta çok büyük doğal sayılar okunur, işlem özellikleri (değişme, birleşme, dağılma) bilinçli kullanılır. Parantez ve işlem sırası problem çözümünü etkiler.",
          "example": "3 × (4 + 6) = 30, oysa 3 × 4 + 6 = 18’dir. İşlem sırası sonucu değiştirir.",
          "questions": [
            {
              "q": "3 × (2 + 5) kaçtır?",
              "choices": [
                "21",
                "11",
                "13"
              ],
              "answer": 0,
              "explain": "Önce parantez: 7, sonra 21."
            },
            {
              "q": "Hangisi değişme özelliğini gösterir?",
              "choices": [
                "7 + 5 = 5 + 7",
                "7 − 5 = 5 − 7",
                "7 ÷ 5 = 5 ÷ 7"
              ],
              "answer": 0,
              "explain": "Toplamada sıra değişebilir."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Kesirler ve Ondalık Gösterim",
      "topics": [
        {
          "id": "t1",
          "title": "Kesirlerle işlem ve ondalık",
          "summary": "Paydaları eşit veya eşitleyerek kesirler toplanır, çıkarılır. Ondalık gösterim, kesirlerin 10, 100 tabanında yazılmasıdır: 3/10 = 0,3.",
          "example": "1/5 + 2/5 = 3/5. 0,25 ile 1/4 aynı niceliği gösterir.",
          "questions": [
            {
              "q": "1/8 + 3/8 kaçtır?",
              "choices": [
                "4/8",
                "4/16",
                "3/8"
              ],
              "answer": 0,
              "explain": "Paydalar eşitse paylar toplanır: 4/8."
            },
            {
              "q": "0,5 kesir olarak hangisine eşittir?",
              "choices": [
                "1/5",
                "1/2",
                "5/1"
              ],
              "answer": 1,
              "explain": "0,5 = 5/10 = 1/2."
            }
          ]
        }
      ]
    },
    {
      "id": "u3",
      "title": "Geometri ve Ölçme",
      "topics": [
        {
          "id": "t1",
          "title": "Üçgenler, dikdörtgenler ve hacme giriş",
          "summary": "Üçgenler kenar ve açılara göre sınıflanır. Dikdörtgenler prizmasının hacmi, taban alanı × yükseklik fikrine dayanır. Açılar ölçülür, çizilir.",
          "example": "Kenarları 2, 3, 4 cm olan üçgen çeşitkenardır. Bir prizmanın içine sığan birim küpler hacmi verir.",
          "questions": [
            {
              "q": "Üç kenarı da farklı uzunlukta olan üçgen hangisidir?",
              "choices": [
                "Eşkenar",
                "Çeşitkenar",
                "İkizkenar zorunlu değil"
              ],
              "answer": 1,
              "explain": "Çeşitkenarın üç kenarı da farklıdır."
            }
          ]
        }
      ]
    }
  ],
  "5-turkce": [
    {
      "id": "u1",
      "title": "Anlama ve Anlatma",
      "topics": [
        {
          "id": "t1",
          "title": "Metin türleri ve noktalama",
          "summary": "Hikâye, şiir, haber, tiyatro metni farklı yapılara sahiptir. 5. sınıfta fiilimsi, zarf ve edatlara giriş yapılır; noktalama (noktalı virgül, tırnak) pekişir.",
          "example": "Haber metninde 5N1K (kim, ne, nerede, ne zaman, nasıl, neden) aranır.",
          "questions": [
            {
              "q": "5N1K hangi metin türünde özellikle işe yarar?",
              "choices": [
                "Haber",
                "Tekerleme yalnızca",
                "Bilmece yalnızca"
              ],
              "answer": 0,
              "explain": "Haberin temel ögeleri 5N1K ile taranır."
            }
          ]
        }
      ]
    }
  ],
  "5-sosyal": [
    {
      "id": "u1",
      "title": "Şehrimizi ve Ülkemizi Tanıyalım",
      "topics": [
        {
          "id": "t1",
          "title": "Harita, iklim ve üretim",
          "summary": "Türkiye’nin bölgelerinde iklim, yer şekilleri ve ekonomik faaliyetler birbirini etkiler. Harita ve grafik okuma, nüfus ve üretim bilgilerini yorumlatır.",
          "example": "Karadeniz’de yağışın fazla olması çay ve fındık tarımını destekler.",
          "questions": [
            {
              "q": "Türkiye’nin güneyindeki deniz hangisidir?",
              "choices": [
                "Karadeniz",
                "Akdeniz",
                "Marmara"
              ],
              "answer": 1,
              "explain": "Güney kıyısı Akdeniz’dir."
            }
          ]
        }
      ]
    }
  ],
  "5-fen": [
    {
      "id": "u1",
      "title": "Güneş, Dünya ve Ay; Madde ve Değişim",
      "topics": [
        {
          "id": "t1",
          "title": "Gök cisimleri ve madde",
          "summary": "Güneş bir yıldızdır, Dünya gezegen, Ay uydudur. Ay’ın evreleri, Güneş ve Ay tutulmaları modelle açıklanır. Maddenin tanecikli yapısına giriş, hâl değişimleri ve ısı-sıcaklık ayrımı işlenir.",
          "example": "Sıcaklık bir ölçüdür (termometre); ısı ise enerji aktarımına karşılık gelir.",
          "questions": [
            {
              "q": "Güneş hangisidir?",
              "choices": [
                "Gezegen",
                "Yıldız",
                "Uydu"
              ],
              "answer": 1,
              "explain": "Güneş bir yıldızdır."
            },
            {
              "q": "Termometre neyi ölçer?",
              "choices": [
                "Isı miktarının kendisini doğrudan her zaman",
                "Sıcaklığı",
                "Kütleyi"
              ],
              "answer": 1,
              "explain": "Termometre sıcaklığı ölçer."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Canlılar ve Işık",
      "topics": [
        {
          "id": "t1",
          "title": "Hücreye giriş ve ışığın yayılması",
          "summary": "Canlılar hücrelerden oluşur. Bitki ve hayvan hücreleri bazı organeller yönünden ayrılır. Işık doğrusal yayılır; tam gölge ve yarı gölge modellerle görülür.",
          "example": "Soğan zarı hücresi mikroskopla incelenerek duvarlı bir bitki hücresi gözlenebilir.",
          "questions": [
            {
              "q": "Canlıların temel yapı birimi nedir?",
              "choices": [
                "Doku sadece",
                "Hücre",
                "Organ yalnızca"
              ],
              "answer": 1,
              "explain": "Hücre temel birimdir."
            }
          ]
        }
      ]
    }
  ],
  "5-ingilizce": [
    {
      "id": "u1",
      "title": "Health, Emotions and School Life",
      "topics": [
        {
          "id": "t1",
          "title": "Duygular, sağlık ve okul hayatı",
          "summary": "How do you feel? Happy, sad, angry, scared, tired. Should / shouldn’t ile sağlık önerileri: You should drink water. School subjects: maths, science, art, P.E.",
          "example": "I feel tired. You should sleep early. My favourite subject is science.",
          "questions": [
            {
              "q": "‘Happy’ ne demektir?",
              "choices": [
                "Üzgün",
                "Mutlu",
                "Kızgın"
              ],
              "answer": 1,
              "explain": "Happy: mutlu."
            },
            {
              "q": "‘You should drink water.’ cümlesi nedir?",
              "choices": [
                "Bir öneri / tavsiye",
                "Bir yasak mutlaka",
                "Geçmiş zaman"
              ],
              "answer": 0,
              "explain": "Should tavsiye bildirir."
            }
          ]
        }
      ]
    }
  ],
  "5-din": [
    {
      "id": "u1",
      "title": "İnanç, İbadet ve Ahlak",
      "topics": [
        {
          "id": "t1",
          "title": "Temel inanç esaslarına saygılı bakış",
          "summary": "İnanç, ibadet ve ahlak konuları kendi geleneği içinde tanıtılır; farklı inançlara saygı vurgulanır. Yardımlaşma, doğru sözlülük ve kul hakkı gibi evrensel ahlak ilkeleri öne çıkar.",
          "example": "Bir communitenin ibadetine saygı, kendi inancını yaşama hakkı ile birlikte düşünülür.",
          "questions": [
            {
              "q": "Başka bir inanca nasıl yaklaşılır?",
              "choices": [
                "Alay ederek",
                "Saygı duyarak",
                "Yok sayarak zorunlu"
              ],
              "answer": 1,
              "explain": "Saygı temel ilkedir."
            }
          ]
        }
      ]
    }
  ],
  "6-matematik": [
    {
      "id": "u1",
      "title": "Tam Sayılar ve Çarpanlar",
      "topics": [
        {
          "id": "t1",
          "title": "Tam sayılar ve işlemler",
          "summary": "Tam sayılar …, −2, −1, 0, 1, 2, … kümesidir. Sayı doğrusunda sola gidildikçe değer küçülür. Toplama, çıkarma, çarpma ve bölme kuralları işaretlerle birlikte uygulanır.",
          "example": "(−3) + 5 = 2. (−2) × (−4) = 8. İki negatif sayının çarpımı pozitiftir.",
          "questions": [
            {
              "q": "(-4) + 6 kaçtır?",
              "choices": [
                "2",
                "−10",
                "−2"
              ],
              "answer": 0,
              "explain": "6, 4’ten 2 fazladır."
            },
            {
              "q": "(-3) × (-2) kaçtır?",
              "choices": [
                "-6",
                "6",
                "5"
              ],
              "answer": 1,
              "explain": "Eksi çarpı eksi artı eder."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Cebirsel İfadeler ve Oran",
      "topics": [
        {
          "id": "t1",
          "title": "Cebire giriş, oran ve yüzde",
          "summary": "Harfler bilinmeyen veya değişkeni gösterir: 3x + 2. Oran iki niceliği karşılaştırır; yüzde, 100 üzerinden orandır. Problemlerde birim fiyat ve karışım oranları kullanılır.",
          "example": "x = 4 iken 3x + 2 = 14’tür. 20’nin %25’i 5’tir.",
          "questions": [
            {
              "q": "x=3 iken 2x kaçtır?",
              "choices": [
                "5",
                "6",
                "23"
              ],
              "answer": 1,
              "explain": "2 × 3 = 6."
            },
            {
              "q": "40’ın %10’u kaçtır?",
              "choices": [
                "4",
                "10",
                "30"
              ],
              "answer": 0,
              "explain": "40 × 10/100 = 4."
            }
          ]
        }
      ]
    }
  ],
  "6-turkce": [
    {
      "id": "u1",
      "title": "Metin ve Dil Bilgisi",
      "topics": [
        {
          "id": "t1",
          "title": "Cümlenin ögeleri ve anlatım teknikleri",
          "summary": "Özne, yüklem, nesne, dolaylı tümleç ve zarf tümleci 6. sınıfta sistemli aranır. Betimleme, öyküleme, açıklama teknikleri metin türüne göre seçilir.",
          "example": "‘Çocuk parkta top oynadı.’ cümlesinde özne çocuk, yüklem oynadı, yer tümleci parkta’dır.",
          "questions": [
            {
              "q": "Yüklem genellikle hangi türdendir?",
              "choices": [
                "Fiil veya ek fiil almış sözcük",
                "Sadece edat",
                "Sadece bağlaç"
              ],
              "answer": 0,
              "explain": "Yüklem cümlenin temel yargısıdır."
            }
          ]
        }
      ]
    }
  ],
  "6-sosyal": [
    {
      "id": "u1",
      "title": "İpek Yolu’ndan Osmanlı’ya",
      "topics": [
        {
          "id": "t1",
          "title": "Orta Asya’dan Anadolu’ya göç ve kültür",
          "summary": "İlk Türk devletleri, göçler, İslamiyet’in kabulü ve Anadolu’nun Türkleşmesi süreçleri mekân ve zaman içinde okunur. İpek Yolu ticaretin ve kültürün köprüsüdür.",
          "example": "Tarihî İpek Yolu, Çin’den Akdeniz’e uzanan ticaret yolları ağıdır.",
          "questions": [
            {
              "q": "İpek Yolu asıl olarak neyi bağlamıştır?",
              "choices": [
                "Ticaret ve kültür yollarını",
                "Sadece bir nehri",
                "Yalnızca demiryolunu"
              ],
              "answer": 0,
              "explain": "İpek Yolu bir ticaret ve kültür ağıdır."
            }
          ]
        }
      ]
    }
  ],
  "6-fen": [
    {
      "id": "u1",
      "title": "Güneş Sistemi, Isı ve Dolaşım",
      "topics": [
        {
          "id": "t1",
          "title": "Güneş sistemi ve ısı iletimi",
          "summary": "Gezegenlerin sırası, uydu ve kuyruklu yıldız gibi cisimler tanınır. Isı iletim, konveksiyon ve ışınım yollarıyla yayılır. Destek ve hareket, dolaşım sistemlerine giriş yapılır.",
          "example": "Güneş’e en yakın gezegen Merkür’dür. Metal kaşığın ısınması iletimdir.",
          "questions": [
            {
              "q": "Güneş’e en yakın gezegen hangisidir?",
              "choices": [
                "Dünya",
                "Merkür",
                "Neptün"
              ],
              "answer": 1,
              "explain": "Merkür en yakındır."
            },
            {
              "q": "Katı maddelerde ısının yayılması daha çok hangi yolla olur?",
              "choices": [
                "İletim",
                "Konveksiyon zorunlu",
                "Ses"
              ],
              "answer": 0,
              "explain": "Katılarda iletim öne çıkar."
            }
          ]
        }
      ]
    }
  ],
  "6-ingilizce": [
    {
      "id": "u1",
      "title": "Life, Nature and Plans",
      "topics": [
        {
          "id": "t1",
          "title": "Şimdiki zaman, plan ve doğa",
          "summary": "Present continuous (I am reading) ile şimdi yapılan iş; be going to ile plan anlatılır. Doğa ve çevre sözcüğü (forest, recycle, pollution) okuma metinlerinde geçer.",
          "example": "I am studying maths now. We are going to visit the museum tomorrow.",
          "questions": [
            {
              "q": "‘I am cooking’ hangi zamanı anlatır?",
              "choices": [
                "Şimdi yapılan iş",
                "Dün yapılan iş",
                "Genel alışkanlık yalnızca"
              ],
              "answer": 0,
              "explain": "Present continuous: şu anda olan."
            },
            {
              "q": "‘Recycle’ ne demeye yakındır?",
              "choices": [
                "Geri dönüştürmek",
                "Kirletmek",
                "Kesmek"
              ],
              "answer": 0,
              "explain": "Recycle: geri dönüştürmek."
            }
          ]
        }
      ]
    }
  ],
  "6-din": [
    {
      "id": "u1",
      "title": "Peygamberler ve Ahlak",
      "topics": [
        {
          "id": "t1",
          "title": "Doğruluk ve merhamet örnekleri",
          "summary": "Peygamber kıssaları ve ahlak ilkeleri, başkasının hakkına riayet ve merhamet ekseninde okunur. Zorbalığa karşı durmak, sözünde durmak evrensel değerlerdir.",
          "example": "Yolunu kaybetmiş birine doğru tarifi vermek, merhamet ve dürüstlüğün gündelik hâlidir.",
          "questions": [
            {
              "q": "Sözünde durmak hangi değere daha yakındır?",
              "choices": [
                "Dürüstlük",
                "Kıskançlık",
                "Tembellik"
              ],
              "answer": 0,
              "explain": "Ahde vefa dürüstlüktür."
            }
          ]
        }
      ]
    }
  ],
  "7-matematik": [
    {
      "id": "u1",
      "title": "Rasyonel Sayılar ve Cebir",
      "topics": [
        {
          "id": "t1",
          "title": "Rasyonel sayılar ve denklemler",
          "summary": "Rasyonel sayılar a/b (b ≠ 0) biçiminde yazılabilen sayılardır. Birinci dereceden bir bilinmeyenli denklemler eşitliğin her iki yanına aynı işlemi uygulayarak çözülür. Oran-orantı ve yüzde problemleri devam eder.",
          "example": "2x + 3 = 11 ise 2x = 8, x = 4’tür. −0,5 = −1/2 bir rasyonel sayıdır.",
          "questions": [
            {
              "q": "2x = 10 ise x kaçtır?",
              "choices": [
                "5",
                "8",
                "12"
              ],
              "answer": 0,
              "explain": "Her iki yan 2’ye bölünür: 5."
            },
            {
              "q": "Hangisi rasyonel sayıdır?",
              "choices": [
                "1/3",
                "Sadece sonsuz tekrarlayan tanımsız",
                "Tanımsız /0"
              ],
              "answer": 0,
              "explain": "1/3 rasyoneldir."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Oran, Doğrular ve Veri",
      "topics": [
        {
          "id": "t1",
          "title": "Doğrusal denklemler ve veri analizi",
          "summary": "Doğrunun eğimi ve grafiği 7. sınıfta başlar. Açılar, çokgenlerin iç açıları, çemberde temel kavramlar işlenir. Merkezî eğilim ölçüleri (ortalama, medyan, tepe değer) veriyi özetler.",
          "example": "3, 5, 5, 7 dizisinin tepe değeri 5, ortalaması 5’tir.",
          "questions": [
            {
              "q": "2, 4, 6 sayılarının ortalaması kaçtır?",
              "choices": [
                "4",
                "6",
                "12"
              ],
              "answer": 0,
              "explain": "(2+4+6)/3 = 4."
            }
          ]
        }
      ]
    }
  ],
  "7-turkce": [
    {
      "id": "u1",
      "title": "Anlam ve Söz Sanatı",
      "topics": [
        {
          "id": "t1",
          "title": "Sözcükte anlam, fiilde çatıya giriş",
          "summary": "Gerçek, mecaz, terim, deyim ve atasözü anlamları metin içinde ayrılır. Fiilde çatı (etken-edilgen) ve cümle türleri (olumlu, olumsuz, soru) incelenir. Eleştirel okuma başlar.",
          "example": "‘Yüzü asıldı’ deyiminde yüzün gerçekten inmesi değil, üzüntü anlatılır.",
          "questions": [
            {
              "q": "‘Yüzü asıldı’ ifadesi hangi anlamda kullanılmıştır?",
              "choices": [
                "Mecaz / deyim",
                "Sadece terim",
                "Yalnızca özel ad"
              ],
              "answer": 0,
              "explain": "Deyim mecaz anlam taşır."
            }
          ]
        }
      ]
    }
  ],
  "7-sosyal": [
    {
      "id": "u1",
      "title": "Osmanlı’dan Coğrafyaya",
      "topics": [
        {
          "id": "t1",
          "title": "Osmanlı toplum yapısı ve Türkiye’nin coğrafi konumu",
          "summary": "Osmanlı’da millet sistemi, ekonomi ve kültür ele alınır. Türkiye’nin mutlak ve özel konumu, yer şekilleri, iklim tipleri ve nüfus özellikleri 7. sınıfta derinleşir.",
          "example": "Türkiye, Asya ile Avrupa arasında geçiş konumundadır; üç yanı denizlerle çevrilidir.",
          "questions": [
            {
              "q": "Türkiye’nin kuzeyindeki deniz hangisidir?",
              "choices": [
                "Akdeniz",
                "Karadeniz",
                "Kızıldeniz"
              ],
              "answer": 1,
              "explain": "Kuzeyde Karadeniz vardır."
            }
          ]
        }
      ]
    }
  ],
  "7-fen": [
    {
      "id": "u1",
      "title": "Güneş Sistemi ve Ötesi; Kuvvet ve Enerji",
      "topics": [
        {
          "id": "t1",
          "title": "Uzay araştırmaları, kuvvet ve enerji dönüşümü",
          "summary": "Yıldız, takımyıldız, ışık yılı kavramları; uzay teknolojileri tanıtılır. Kuvvet, sürtünme, iş ve enerji (kinetik-potansiyel) arasındaki ilişki kurulur. Saf madde-karışım, ayrıştırma yöntemleri pekişir.",
          "example": "Bir merdivenden inen çocuğun potansiyel enerjisi kinetik enerjiye dönüşür.",
          "questions": [
            {
              "q": "Işık yılı nedir?",
              "choices": [
                "Bir yıl süren bir tatil",
                "Işığın bir yılda aldığı yol",
                "Bir gezegenin adı"
              ],
              "answer": 1,
              "explain": "Işık yılı bir uzunluk birimidir."
            }
          ]
        }
      ]
    }
  ],
  "7-ingilizce": [
    {
      "id": "u1",
      "title": "Appearances, Sports and Biographies",
      "topics": [
        {
          "id": "t1",
          "title": "Tasvir, geçmiş zaman ve sporseverlik",
          "summary": "Kişileri ‘tall, slim, curly hair’ ile tasvir ederiz. Past simple (was/were, regular-irregular) biyografi ve dün olan olaylar için kullanılır. Sports: play football, go swimming, do karate.",
          "example": "She was born in 2010. He played tennis yesterday. I go swimming at weekends.",
          "questions": [
            {
              "q": "‘She was born in 2010.’ hangi zamanı kullanır?",
              "choices": [
                "Geçmiş zaman",
                "Gelecek zaman",
                "Emir kipi"
              ],
              "answer": 0,
              "explain": "Was born: geçmiş."
            },
            {
              "q": "Hangisi doğrudur?",
              "choices": [
                "do football",
                "play football",
                "go football zorunlu"
              ],
              "answer": 1,
              "explain": "Play football kalıplaşmıştır."
            }
          ]
        }
      ]
    }
  ],
  "7-din": [
    {
      "id": "u1",
      "title": "Hac, Zekât ve Ahlaki Tutumlar",
      "topics": [
        {
          "id": "t1",
          "title": "Paylaşma ve kötü alışkanlıklara karşı duruş",
          "summary": "Zekât ve sadaka paylaşmayı; hac bir arada yaşamayı hatırlatır. Zararlı alışkanlıklara karşı bilinç, öz saygı ve aile iletişimiyle güçlenir.",
          "example": "İhtiyacı olana yardım etmek, ibadetin toplumsal yönünü görünür kılar.",
          "questions": [
            {
              "q": "Zekâtın toplumsal anlamı neye yakındır?",
              "choices": [
                "Paylaşma ve dayanışma",
                "Yarış",
                "Gizlilik zorunluluğu yalnızca"
              ],
              "answer": 0,
              "explain": "Zekât dayanışmayı büyütür."
            }
          ]
        }
      ]
    }
  ],
  "8-matematik": [
    {
      "id": "u1",
      "title": "Çarpanlar, Üslü ve Köklü İfadeler",
      "topics": [
        {
          "id": "t1",
          "title": "Üslü ifadeler ve kareköklere giriş",
          "summary": "Üslü sayılarda çarpma, bölme ve üs alma kuralları uygulanır. Pozitif tam kareler ve karekök ilişkisi kurulur. Çarpanlara ayırma, 8. sınıf cebirinin temelidir.",
          "example": "2⁴ = 16. √49 = 7 çünkü 7² = 49. 3² × 3³ = 3⁵.",
          "questions": [
            {
              "q": "2³ kaçtır?",
              "choices": [
                "6",
                "8",
                "9"
              ],
              "answer": 1,
              "explain": "2×2×2=8."
            },
            {
              "q": "√81 kaçtır?",
              "choices": [
                "8",
                "9",
                "18"
              ],
              "answer": 1,
              "explain": "9 × 9 = 81."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Doğrusal Denklemler, Eşitsizlik ve Veri",
      "topics": [
        {
          "id": "t1",
          "title": "Doğrusal ilişkiler ve merkezi eğilim",
          "summary": "y = mx + n biçimindeki doğrusal ilişkiler grafik ve tabloyla okunur. Eşitsizlikler sayı doğrusunda gösterilir. Veri analizinde ortalama, medyan, tepe değer ve olası yanıltıcı yorumlar tartışılır.",
          "example": "y = 2x + 1 doğrusunda x=3 iken y=7’dir.",
          "questions": [
            {
              "q": "y = 2x ve x=4 iken y kaçtır?",
              "choices": [
                "6",
                "8",
                "2"
              ],
              "answer": 1,
              "explain": "2×4=8."
            }
          ]
        }
      ]
    }
  ],
  "8-turkce": [
    {
      "id": "u1",
      "title": "Eleştirel Okuma ve Anlatım",
      "topics": [
        {
          "id": "t1",
          "title": "Tartışmacı anlatım ve cümle yorumu",
          "summary": "Tartışmacı metinde tez, gerekçe ve karşı görüş aranır. Cümlenin ögeleri, fiilde çatı ve anlam incelikleri 8. sınıfta yorum sorularına taşınır. Kaynak gösterme ve özet-alıntı ayrımı önem kazanır.",
          "example": "Bir yazının tezi, yazarın savunduğu temel yargıdır; örnekler gerekçeyi destekler.",
          "questions": [
            {
              "q": "Tez nedir?",
              "choices": [
                "Yazarın savunduğu temel düşünce",
                "Sadece bir alıntı",
                "Noktalama işareti"
              ],
              "answer": 0,
              "explain": "Tez, savunu omurgasıdır."
            }
          ]
        }
      ]
    }
  ],
  "8-sosyal": [
    {
      "id": "u1",
      "title": "Milli Mücadele ve Cumhuriyet",
      "topics": [
        {
          "id": "t1",
          "title": "Millî Mücadele süreci ve Atatürk ilke ve inkılapları",
          "summary": "Mondros’tan TBMM’ye, cephelerden Cumhuriyet’in ilanına uzanan süreç neden-sonuç içinde okunur. Atatürk ilkeleri (cumhuriyetçilik, milliyetçilik, halkçılık, devletçilik, laiklik, inkılapçılık) ve inkılapların toplumsal etkileri işlenir.",
          "example": "29 Ekim 1923’te Cumhuriyet’in ilanı, egemenliğin millete ait olduğu bir yönetim biçimini pekiştirmiştir.",
          "questions": [
            {
              "q": "Cumhuriyet hangi tarihte ilan edilmiştir?",
              "choices": [
                "23 Nisan 1920",
                "29 Ekim 1923",
                "30 Ağustos 1922"
              ],
              "answer": 1,
              "explain": "29 Ekim 1923."
            },
            {
              "q": "TBMM hangi tarihte açılmıştır?",
              "choices": [
                "23 Nisan 1920",
                "19 Mayıs 1919",
                "1 Kasım 1922"
              ],
              "answer": 0,
              "explain": "23 Nisan 1920."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Coğrafya ve Demokrasi",
      "topics": [
        {
          "id": "t1",
          "title": "Türkiye’nin ekonomik coğrafyası ve demokratik hayat",
          "summary": "Tarım, sanayi, turizm ve enerji faaliyetleri bölgelere göre değişir. Anayasa, temel hak ve özgürlükler, seçme-seçilme hakkı demokratik hayatın çerçevesidir.",
          "example": "Turizm özellikle kıyı bölgelerinde önemli bir ekonomik faaliyettir.",
          "questions": [
            {
              "q": "Seçme ve seçilme hakkı hangi yönetimin temel özelliğidir?",
              "choices": [
                "Demokrasinin",
                "Tek kişinin sonsuz yetkisinin",
                "Kuralsızlığın"
              ],
              "answer": 0,
              "explain": "Demokraside millet temsilcilerini seçer."
            }
          ]
        }
      ]
    }
  ],
  "8-fen": [
    {
      "id": "u1",
      "title": "Mevsimler, Basınç ve Enerji",
      "topics": [
        {
          "id": "t1",
          "title": "Mevsimler, basınç ve enerji dönüşümleri",
          "summary": "Mevsimlerin oluşumu eksen eğikliği ve yıllık dolanımla açıklanır. Katı, sıvı, gaz basıncı günlük örneklerle bağlanır. Enerji dönüşümleri, basit makineler ve elektrik (özdirenç, elektrik enerjisi) 8. sınıfın omurgasıdır.",
          "example": "Barajlarda suyun potansiyel enerjisi elektrik enerjisine dönüşür.",
          "questions": [
            {
              "q": "Mevsimlerin temel nedeni hangisidir?",
              "choices": [
                "Sadece rüzgâr",
                "Eksen eğikliği ve Dünya’nın Güneş çevresinde dolanması",
                "Ay’ın evreleri"
              ],
              "answer": 1,
              "explain": "Eksen eğikliği ve dolanım asıl etkendir."
            }
          ]
        }
      ]
    },
    {
      "id": "u2",
      "title": "Canlılar ve Enerji İlişkileri",
      "topics": [
        {
          "id": "t1",
          "title": "Fotosentez, solunum ve besin zinciri",
          "summary": "Fotosentez, bitkilerin ışık enerjisiyle besin ve oksijen üretmesidir. Solunum, besindeki enerjiyi kullanılabilir hâle getirir. Besin zinciri ve enerji akışı ekosistemi birlikte tutar. DNA ve mitoz-mayoz kavramlarına giriş yapılır.",
          "example": "Ot → tavşan → tilki zincirinde enerji yeşil bitkiden başlar.",
          "questions": [
            {
              "q": "Fotosentezde bitkiler ne üretir?",
              "choices": [
                "Sadece toprak",
                "Besin ve oksijen",
                "Sadece karbondioksit"
              ],
              "answer": 1,
              "explain": "Fotosentez besin ve oksijen üretir."
            }
          ]
        }
      ]
    }
  ],
  "8-ingilizce": [
    {
      "id": "u1",
      "title": "Friendship, Internet and Adventures",
      "topics": [
        {
          "id": "t1",
          "title": "Sıfat cümlecikleri, öneri ve dijital hayat",
          "summary": "Who / which / that ile kişi ve nesneler tanımlanır. Should, had better, why don’t we öneri getirir. Internet safety: password, personal information, cyberbullying.",
          "example": "This is the book which I like. You should not share your password.",
          "questions": [
            {
              "q": "‘You should not share your password.’ ne öğütler?",
              "choices": [
                "Şifreyi herkesle paylaşmayı",
                "Şifreyi paylaşmamayı",
                "Şifreyi silmeyi zorunlu"
              ],
              "answer": 1,
              "explain": "Should not: yapmama önerisi."
            },
            {
              "q": "‘Who’ genellikle neyi tanımlar?",
              "choices": [
                "Kişiyi",
                "Sadece zamanı",
                "Sadece yeri"
              ],
              "answer": 0,
              "explain": "Who kişiler için kullanılır."
            }
          ]
        }
      ]
    }
  ],
  "8-din": [
    {
      "id": "u1",
      "title": "Kader, Hz. Muhammed ve İslam Medeniyeti",
      "topics": [
        {
          "id": "t1",
          "title": "Sorumluluk, örnek ahlak ve medeniyet mirası",
          "summary": "İnsanın iradesi ve sorumluluğu, ‘kader’ konusunun doğru anlaşılmasıyla birlikte işlenir. Hz. Muhammed’in ahlakı, bilim ve sanatın İslam medeniyetindeki yeri, farklı inançlarla bir arada yaşama kültürü 8. sınıfta pekişir.",
          "example": "Bir işin sonucunu düşünerek karar vermek, sorumluluk bilincinin parçasıdır.",
          "questions": [
            {
              "q": "Sorumluluk neyi içerir?",
              "choices": [
                "Kararların sonucunu üstlenmeyi",
                "Hep başkasını suçlamayı",
                "Hiç karar vermemeyi"
              ],
              "answer": 0,
              "explain": "Sorumluluk, tercihinin sonucunu taşımaktır."
            }
          ]
        }
      ]
    }
  ],
  "merak-uzay": [
    {
      "id": "u1",
      "title": "Gökyüzünü Okumak",
      "topics": [
        {
          "id": "t1",
          "title": "Yıldız, gezegen, uydu",
          "summary": "Yıldızlar kendi ışığını üretir; gezegenler bir yıldızın çevresinde dolanır ve ışığını yansıtır. Uydu, bir gezegenin çevresinde dolanan cisimdir. Ay, Dünya’nın doğal uydusudur.",
          "example": "Güneş bir yıldız, Dünya bir gezegen, Ay bir uydudur.",
          "questions": [
            {
              "q": "Kendi ışığını üreten gök cismi hangisidir?",
              "choices": [
                "Gezegen",
                "Yıldız",
                "Doğal uydu"
              ],
              "answer": 1,
              "explain": "Yıldızlar ışık üretir."
            },
            {
              "q": "Ay, Dünya’ya göre nedir?",
              "choices": [
                "Yıldız",
                "Doğal uydu",
                "Başka bir galaksi"
              ],
              "answer": 1,
              "explain": "Ay Dünya’nın uydusudur."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Güneş sistemi ve keşif",
          "summary": "Sekiz gezegen Güneş’in çevresinde dolanır. Merkür en yakın gezegendir. Teleskop ve uzay araçları keşfi büyütür. Işık yılı, uzaydaki uzaklığı anlatmak için kullanılır.",
          "example": "Mars, ‘kızıl gezegen’ olarak anılır ve Dünya’dan sonra Güneş’e dördüncü gezegendir.",
          "questions": [
            {
              "q": "Güneş sisteminin merkezinde ne vardır?",
              "choices": [
                "Ay",
                "Güneş",
                "Jüpiter"
              ],
              "answer": 1,
              "explain": "Merkezde Güneş vardır."
            }
          ]
        }
      ]
    }
  ],
  "merak-doga": [
    {
      "id": "u1",
      "title": "Doğanın Döngüleri",
      "topics": [
        {
          "id": "t1",
          "title": "Mevsimler, su döngüsü ve orman",
          "summary": "Su; buharlaşır, bulut olur, yağış olarak yere döner. Ormanlar havayı temizler, canlılara yuva olur. Mevsimler bitkilerin ve hayvanların ritmini değiştirir.",
          "example": "Göldeki su güneşte buharlaşır, yağmur olup yine göle dönebilir.",
          "questions": [
            {
              "q": "Yağmur, su döngüsünün hangi basamağına yakındır?",
              "choices": [
                "Yağış",
                "Sadece donma",
                "Maden erimesi"
              ],
              "answer": 0,
              "explain": "Yağış, suyun yere dönüşüdür."
            },
            {
              "q": "Ormanlar için hangisi doğrudur?",
              "choices": [
                "Canlılara yaşam alanı sağlar",
                "Sadece taş üretir",
                "Havayı kirletmek zorundadır"
              ],
              "answer": 0,
              "explain": "Ormanlar yaşam alanıdır."
            }
          ]
        }
      ]
    }
  ],
  "merak-hayvanlar": [
    {
      "id": "u1",
      "title": "Hayvanları Tanıyalım",
      "topics": [
        {
          "id": "t1",
          "title": "Beslenme ve yaşam alanı",
          "summary": "Otçul, etçil, hepçil ayrımı; kara, sucul ve her iki ortamda yaşayan hayvanlar incelenir. Göç, kış uykusu ve kamuflaj birer uyum örneğidir.",
          "example": "Kırlangıçlar mevsimle göç eder; bazı ayılar kış uykusuna yatabilir.",
          "questions": [
            {
              "q": "Yalnızca etle beslenen hayvana ne denir?",
              "choices": [
                "Otçul",
                "Etçil",
                "Hepçil"
              ],
              "answer": 1,
              "explain": "Etçil, etle beslenir."
            },
            {
              "q": "Kamuflaj ne işe yarar?",
              "choices": [
                "Hayvanın ortamda gizlenmesine",
                "Uçmasını mutlaka sağlar",
                "Sadece şarkı söyletir"
              ],
              "answer": 0,
              "explain": "Kamuflaj gizlenmeye yardımdır."
            }
          ]
        }
      ]
    }
  ],
  "merak-satranc": [
    {
      "id": "u1",
      "title": "Taşlar ve Hamleler",
      "topics": [
        {
          "id": "t1",
          "title": "Tahta, taşlar ve amaç",
          "summary": "64 karelik tahtada her oyuncunun 16 taşı vardır. Amaç rakip şahı mat etmektir. Piyon ileri gider, çapraz yer; kale dikine ve yatay; fil çapraz; at L çizer; vezir kale+fil gibi; şah bir kare yürür.",
          "example": "Oyun başında at, iki kare ileri bir kare yana (L) sıçrayarak çıkar.",
          "questions": [
            {
              "q": "Satrancın amacı nedir?",
              "choices": [
                "Tüm piyonları kaybetmek",
                "Rakip şahı mat etmek",
                "Sadece veziri saklamak"
              ],
              "answer": 1,
              "explain": "Amaç mattır."
            },
            {
              "q": "L şeklinde hareket eden taş hangisidir?",
              "choices": [
                "Kale",
                "At",
                "Fil"
              ],
              "answer": 1,
              "explain": "At L çizer."
            }
          ]
        },
        {
          "id": "t2",
          "title": "Şahı korumak",
          "summary": "Şah tehdit altındaysa ‘şah’ denir; kaçmalı, kapatmalı veya tehdit eden taş alınmalıdır. Rok, şah ve kaleyi bir arada güvenli hâle getiren özel bir harekettir. Taş değişiminde değerleri düşünmek gerekir.",
          "example": "Şahın önüne bir taş koymak, tehdit çizgisini kapatmanın yollarından biridir.",
          "questions": [
            {
              "q": "Şah tehdit altındayken ne yapılmalıdır?",
              "choices": [
                "Hiçbir şey",
                "Kaçmak, kapatmak veya tehdidi almak",
                "Oyunu hemen bırakmak zorunlu"
              ],
              "answer": 1,
              "explain": "Üç yasal yol vardır."
            }
          ]
        }
      ]
    }
  ],
  "merak-kodlama": [
    {
      "id": "u1",
      "title": "Adım Adım Düşünmek",
      "topics": [
        {
          "id": "t1",
          "title": "Algoritma ve döngü",
          "summary": "Algoritma, bir işi adımlarla anlatmaktır. Sıra, karar (eğer-ise) ve döngü (tekrar) üç temel yapıdır. Hata ayıklama, adımları tek tek denemek demektir.",
          "example": "Diş fırçalama: fırçayı al, macun sık, fırçala, yıka, bırak. ‘Eksik macun varsa sık’ bir karardır.",
          "questions": [
            {
              "q": "Algoritma nedir?",
              "choices": [
                "Rastgele deneme",
                "Bir işi açık adımlarla anlatan sıra",
                "Sadece bilgisayar ekranı"
              ],
              "answer": 1,
              "explain": "Algoritma adım adım yoldur."
            },
            {
              "q": "Aynı işi birçok kez yinelemek hangi yapıya yakındır?",
              "choices": [
                "Döngü",
                "Sadece bir kez durmak",
                "Rastgele sıçrama"
              ],
              "answer": 0,
              "explain": "Döngü tekrardır."
            }
          ]
        }
      ]
    }
  ],
  "merak-muzik": [
    {
      "id": "u1",
      "title": "Ses, Ritim ve Nota",
      "topics": [
        {
          "id": "t1",
          "title": "Ritim, nota ve müzik zevki",
          "summary": "Ses; yükseklik, süre ve şiddet ile ayrılır. Ritim, zamanın düzenli bölünmesidir. Notalar sesleri yazıya döker. Birlikte söylemek ve dinlemek müzik kültürünü büyütür.",
          "example": "Alkışla 1-2-3-4 saymak basit bir ritimdir. Do-re-mi nota adlarındandır.",
          "questions": [
            {
              "q": "Ritim neyi düzenler?",
              "choices": [
                "Zamanın müzikteki bölünmesini",
                "Sadece rengi",
                "Sadece enstrüman fiyatını"
              ],
              "answer": 0,
              "explain": "Ritim zaman düzenidir."
            }
          ]
        }
      ]
    }
  ],
  "merak-resim": [
    {
      "id": "u1",
      "title": "Çizgi, Renk ve Kompozisyon",
      "topics": [
        {
          "id": "t1",
          "title": "Temel görsel elemanlar",
          "summary": "Çizgi, leke, renk ve doku bir resmi kurar. Ana renkler kırmızı, sarı, mavidir; karışımları ara renkleri doğurur. Kompozisyon, öğelerin kâğıt üzerindeki düzenidir.",
          "example": "Sarı ile mavi karışınca yeşile yaklaşır. Konuyu sayfanın ortasına veya bir yanına yerleştirmek kompozisyon kararıdır.",
          "questions": [
            {
              "q": "Hangisi bir ana renktir?",
              "choices": [
                "Yeşil",
                "Mavi",
                "Turuncu"
              ],
              "answer": 1,
              "explain": "Kırmızı, sarı, mavi ana renklerdir."
            },
            {
              "q": "Sarı ile mavi karışınca hangi renge yaklaşılır?",
              "choices": [
                "Yeşil",
                "Mor",
                "Turuncu"
              ],
              "answer": 0,
              "explain": "Sarı + mavi ≈ yeşil."
            }
          ]
        }
      ]
    }
  ],
  "merak-spor": [
    {
      "id": "u1",
      "title": "Hareket, Oyun ve Fair Play",
      "topics": [
        {
          "id": "t1",
          "title": "Isınma, kural ve sportmenlik",
          "summary": "Isınma, bedeni oyuna hazırlar ve sakatlanmayı azaltır. Her oyunun kuralı vardır; hakeme ve rakibe saygı ‘fair play’dir. Düzenli hareket, kalp sağlığını ve dikkati destekler.",
          "example": "Kısa bir koşu ve esneme, maçtan önceki iyi bir ısınmadır. Yenince el sıkışmak sportmenliktir.",
          "questions": [
            {
              "q": "Fair play neyi öne çıkarır?",
              "choices": [
                "Kazanmak için her yol mubahtır",
                "Kurallara ve rakibe saygıyı",
                "Sadece hızı"
              ],
              "answer": 1,
              "explain": "Fair play adil oyundur."
            },
            {
              "q": "Isınmanın bir amacı nedir?",
              "choices": [
                "Sakatlanma riskini azaltmak",
                "Oyunu hiç oynamamak",
                "Kuralları silmek"
              ],
              "answer": 0,
              "explain": "Isınma bedeni hazırlar."
            }
          ]
        }
      ]
    }
  ],
  "merak-masallar": [
    {
      "id": "u1",
      "title": "Masal ve Hikâye Atölyesi",
      "topics": [
        {
          "id": "t1",
          "title": "Masalın iskeleti",
          "summary": "Masalda kalıplaşmış giriş, olağanüstü ögeler, iyiliğin sınanması ve ders vardır. Hikâyede olay daha gerçekçi olabilir. Kendi masalını yazarken kahraman, yer, sorun ve çözüm planlanır.",
          "example": "‘Bir varmış bir yokmuş, evvel zaman içinde’ klasik bir masal kapısıdır.",
          "questions": [
            {
              "q": "Masalların sık kullanılan girişi hangisidir?",
              "choices": [
                "Bir varmış bir yokmuş",
                "Sayın yetkili",
                "Sonuç olarak"
              ],
              "answer": 0,
              "explain": "Bu kalıp masala özgüdür."
            },
            {
              "q": "Bir hikâye planında genelde ne bulunur?",
              "choices": [
                "Kahraman, sorun ve çözüm",
                "Sadece noktalama listesi",
                "Yalnızca tarihî belge"
              ],
              "answer": 0,
              "explain": "Olay bir sorun ve çözüm etrafında kurulur."
            }
          ]
        }
      ]
    }
  ]
};
