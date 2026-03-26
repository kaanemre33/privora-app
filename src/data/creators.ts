import { getCreatorImageSet } from './creatorImages';

export interface Creator {
  id: string;
  name: string;
  username: string;
  city: string;
  bio: string;
  avatar: string;
  banner: string;
  subscriberCount: number;
  monthlyPrice: number;
  isVerified: boolean;
  joinedYear: number;
  age: number;
  gender: 'female' | 'male';
}

function seededRand(seed: number, max: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return Math.floor((x - Math.floor(x)) * max);
}

function normalizeTR(s: string): string {
  return s
    .toLowerCase()
    .replace(/ş/g, 's').replace(/ı/g, 'i').replace(/ğ/g, 'g')
    .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/İ/g, 'i').replace(/Ş/g, 's').replace(/Ğ/g, 'g')
    .replace(/Ü/g, 'u').replace(/Ö/g, 'o').replace(/Ç/g, 'c')
    .replace(/[^a-z0-9]/g, '');
}

const CITIES = [
  'İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya',
  'Adana', 'Konya', 'Kayseri', 'Eskişehir', 'Trabzon',
  'Mersin', 'Gaziantep', 'Bodrum', 'Muğla', 'Alanya',
  'Çeşme', 'Sapanca', 'Edirne', 'Balıkesir', 'Malatya',
  'Samsun', 'Diyarbakır', 'Denizli', 'Şanlıurfa', 'Manisa',
];

const PRICES = [29.99, 39.99, 49.99, 59.99, 79.99, 99.99, 19.99, 44.99, 34.99, 89.99, 24.99, 54.99, 69.99, 149.99];
const SUBSCRIBER_BASES = [
  1200, 3400, 7800, 12000, 25000, 850, 4500, 9200, 18000, 31000,
  500, 2100, 6300, 11500, 22000, 45000, 67000, 88000, 130000, 210000,
  750, 1800, 5600, 8400, 14000, 38000, 52000, 76000, 95000, 180000,
];

interface CreatorDef {
  name: string;
  username: string;
  age: number;
  gender: 'female' | 'male';
  bio: string;
  city?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// KADIN İSİM HAVUZU
// ─────────────────────────────────────────────────────────────────────────────
const F_FIRST = [
  'Ayşe','Fatma','Zeynep','Elif','Merve','Büşra','Ceren','Selin','Naz','Pınar',
  'Gizem','Dilan','Esra','Hande','Melike','Tuğba','Cansu','Beren','Şeyma','Leyla',
  'Arzu','Sevgi','Yasemin','Aslı','Ezgi','Derya','Melisa','Aleyna','Irmak','Damla',
  'Şule','Dilek','Nilüfer','Sibel','Sedef','Kübra','Rüya','Duygu','Sevinç','Filiz',
  'Ebru','Gülay','Nur','Petek','Yeliz','Dilara','Bahar','Burcu','Nazan','Gül',
  'Nazlı','Tuba','Gamze','Mehtap','Nesrin','Elçin','Buse','Gülşen','Nuray','Cemre',
  'Havva','Oya','Lale','Mine','Ece','Zehra','Ayla','Nihal','Meral','Miray',
  'Bengü','Deniz','İrem','Seda','Hazal','Funda','Simge','Özge','Yağmur','Seray',
  'Hilal','Reyhan','Gonca','Perla','Şirin','Ceylan','İpek','Lara','Nihan','Beyza',
  'Rüveyda','Sümeyye','Hülya','Sabriye','Selda','Feride','Gönül','Aynur','Nergis','Fulya',
];

const LAST_NAMES = [
  'Yılmaz','Kaya','Demir','Şahin','Çelik','Yıldız','Doğan','Arslan','Koç','Kurt',
  'Aydın','Öztürk','Çetin','Polat','Akın','Bulut','Güneş','Karaman','Tekin','Aslan',
  'Güler','Çakmak','Kaplan','Erdoğan','Şimşek','Uzun','Korkmaz','Kılıç','Özdemir','Bayrak',
  'Ay','Gök','Ateş','Toprak','Taş','Aksu','Başaran','Duman','Erdem','Gültekin',
  'Işık','Kara','Mert','Özcan','Sarı','Sevim','Tok','Tunç','Uçar','Yıldırım',
  'Akkaya','Albayrak','Altın','Avcı','Balcı','Baran','Bozkurt','Budak','Ceylan','Coşkun',
];

// ─────────────────────────────────────────────────────────────────────────────
// ERKEK İSİM HAVUZU
// ─────────────────────────────────────────────────────────────────────────────
const M_FIRST = [
  'Ahmet','Mehmet','Emre','Kerem','Can','Mert','Burak','Serkan','Tolga','Cem',
  'Ozan','Erkan','Alp','Arda','Berkan','Doğan','Furkan','Gürkan','Haluk','İbrahim',
  'Kaan','Levent','Mustafa','Nihat','Onur','Ömer','Polat','Ramazan','Selim','Tarık',
  'Uğur','Volkan','Yusuf','Zafer','Berk','Caner','Deniz','Ercan','Fikret','Hakan',
];

// ─────────────────────────────────────────────────────────────────────────────
// BİO ŞABLONLARI
// ─────────────────────────────────────────────────────────────────────────────
const F_BIO_TEMPLATES = [
  (age: number, city: string) => `${age} yaşında ${city}'lu model 🌸 Özel içeriklerim için abone ol! Her gün yeni içerik.`,
  (age: number, city: string) => `${age} yaşında dansçı ve içerik üreticisi 💃 ${city}'dan canlı! Her gün yeni şeyler.`,
  (age: number, city: string) => `${age}, ${city}. Fitness modeli & yaşam koçu 💪 Premium içerikler burada! Spor & estetik.`,
  (age: number, city: string) => `${age} yaşında fotoğraf sanatçısı 📸 ${city}'dan hayatımın en güzel anları.`,
  (age: number, city: string) => `${age} yaşında influencer ✨ ${city}'dan selamlar! Yeni içerik her gün.`,
  (age: number, city: string) => `${city}'lı aktris ve içerik üreticisi 🎬 Sadece burada! ${age} yaşında VIP içerikler.`,
  (age: number, city: string) => `${age} yaşında moda bloggeri 👗 ${city}'dan özel stil içerikleri!`,
  (age: number, city: string) => `${age} yaşında içerik üreticisi 🔥 ${city}'dan canlı paylaşımlar! Genç & enerjik.`,
  (age: number, city: string) => `${age}, ${city}. Yoga & meditasyon 🧘 Huzur dolu paylaşımlar. Ruh ve beden.`,
  (age: number, city: string) => `${age} yaşında güzellik uzmanı 💄 ${city}'dan makyaj sırları & özel içerikler!`,
  (age: number, city: string) => `${age}, ${city}. Plaj & deniz sevdalısı 🏖️ Aktif ve enerjik içerikler!`,
  (age: number, city: string) => `${age} yaşında moda & lifestyle 🍽️ ${city}'dan yaşamın güzel tarafları!`,
  (age: number, city: string) => `${age} yaşında seyahat içerikçisi ✈️ ${city}'dan Türkiye'nin dört bir yanı!`,
  (age: number, city: string) => `${age}, ${city}. Lifestyle & moda ⭐ Farklı bir bakış açısı! Premium içerikler.`,
  (age: number, city: string) => `${age} yaşında müzisyen & şarkıcı 🎵 ${city}'dan müzik ve özel anlar!`,
  (age: number, city: string) => `${age} yaşında tasarımcı adayı 👒 ${city}'dan kendi stilimi yaratıyorum!`,
  (age: number, city: string) => `${age} yaşında spor & fitness tutkunu 🏋️ ${city}'dan sağlıklı yaşam içerikleri!`,
  (age: number, city: string) => `${age} yaşında fotomodel 📷 ${city}'dan profesyonel çekimler!`,
  (age: number, city: string) => `${age}, ${city}. Wellness & sağlıklı yaşam koçu 🥗 Beslenme sırlarım burada!`,
  (age: number, city: string) => `${age} yaşında sanat öğrencisi 🎨 ${city}'dan yaratıcılığımı paylaşıyorum!`,
  (age: number, city: string) => `${age}, ${city}. Girişimci & influencer 💼 Her gün yeni içerik!`,
  (age: number, city: string) => `${age} yaşında oyuncu & içerik üreticisi 🎭 ${city}'dan sahnedeki hayat!`,
  (age: number, city: string) => `${age}, ${city}. Doğa aşığı & fotoğrafçı 🌿 Doğa & yaşam içerikleri!`,
  (age: number, city: string) => `${age} yaşında medya yöneticisi ☕ ${city}'dan kahve & sohbet içerikleri!`,
  (age: number, city: string) => `${age}, ${city}. Surf tutkunu 🏄 Deniz kokan içerikler! Aktif & enerjik.`,
  (age: number, city: string) => `${age} yaşında marka elçisi ⭐ ${city}'dan yeni içerikler her gün! Premium.`,
  (age: number, city: string) => `${age}, ${city}. Pilates & wellness uzmanı 🧘 Sağlıklı yaşam & motivasyon!`,
  (age: number, city: string) => `${age} yaşında trend takipçisi 🌸 ${city}'dan kawaii vibes! Her gün aktif.`,
  (age: number, city: string) => `${age} yaşında kreatif yönetmen 🎯 ${city}'dan içerik ve estetik bir arada!`,
  (age: number, city: string) => `${age} yaşında canlı yayın içerikçisi 👑 ${city}'dan her gece seninle!`,
  (age: number, city: string) => `${age}, ${city}. Güzellik & stil uzmanı 💅 Stil sırlarımı paylaşıyorum!`,
  (age: number, city: string) => `${age} yaşında dans & müzik aşığı 🎶 ${city}'dan ritim dolu içerikler!`,
  (age: number, city: string) => `${age}, ${city}. Premium yaşam tarzı içerikleri 💎 Abone ol, kaçırma!`,
  (age: number, city: string) => `${age} yaşında viral içerik üreticisi 🔥 ${city}'dan günlük hayatım!`,
  (age: number, city: string) => `${age}, ${city}. Şık & sofistike 🌍 Özel ve benzersiz içerikler burada!`,
  (age: number, city: string) => `${age} yaşında sosyal medya fenomeni 💫 ${city}'dan ilham verici içerikler!`,
  (age: number, city: string) => `${age}, ${city}. Saç & makyaj sanatçısı 💇 Dönüşüm videolarım burada!`,
  (age: number, city: string) => `${age} yaşında gece hayatı & eğlence içerikçisi 🌃 ${city}'dan canlı anlar!`,
  (age: number, city: string) => `${age}, ${city}. Yemek & mutfak tutkunu 🍳 Tariflerim ve özel içeriklerim!`,
  (age: number, city: string) => `${age} yaşında kitap & kültür sayfası 📚 ${city}'dan entelektüel içerikler!`,
];

const M_BIO_TEMPLATES = [
  (age: number, city: string) => `${age} yaşında fitness koçu & sporcu 💪 ${city}'dan güçlü içerikler!`,
  (age: number, city: string) => `${age}, ${city}. Moto yarışçısı & adrenalin bağımlısı 🏍️ Sınırları zorluyorum!`,
  (age: number, city: string) => `${age} yaşında DJ & müzik prodüktörü 🎧 ${city}'dan elektronik sesler!`,
  (age: number, city: string) => `${age}, ${city}. Deneyimli girişimci 📈 Başarı formülüm burada!`,
  (age: number, city: string) => `${age} yaşında oyuncu & content creator 🎮 ${city}'dan gaming & lifestyle!`,
  (age: number, city: string) => `${age}, ${city}. Genç mimar & tasarımcı 🏗️ Estetik ve yaratıcılık!`,
  (age: number, city: string) => `${age} yaşında spor koçu 🏋️ ${city}'dan antrenman sırlarım!`,
  (age: number, city: string) => `${age}, ${city}. Şef & food content creator 👨‍🍳 Türk mutfağını seviyorum!`,
  (age: number, city: string) => `${age} yaşında seyahat yazarı & fotoğrafçı 📷 ${city}'dan güzellikleri!`,
  (age: number, city: string) => `${age}, ${city}. Motivasyon koçu 🚀 Hedeflerine ulaşmanı sağlarım!`,
  (age: number, city: string) => `${age} yaşında model & erkek influencer 😎 ${city}'dan şık içerikler!`,
  (age: number, city: string) => `${age}, ${city}. Fotoğrafçı & sanatçı 🎨 Estetik bakış açım!`,
  (age: number, city: string) => `${age} yaşında yaşam tarzı içerikçisi 🌴 ${city}'dan premium içerikler!`,
  (age: number, city: string) => `${age}, ${city}. Girişimci & beyfendi 🎩 Başarılı erkek içerikleri!`,
  (age: number, city: string) => `${age} yaşında lüks yaşam içerikçisi 🚗 ${city}'dan hayat böyle yaşanır!`,
];

// ─────────────────────────────────────────────────────────────────────────────
// EL İLE TANIMLANMIŞ 50 CREATOR (mevcut liste)
// ─────────────────────────────────────────────────────────────────────────────
const MANUAL_DEFS: CreatorDef[] = [
  // KADINLAR (40)
  { name:'Elif Şahin',    username:'elifsahin',    age:24, gender:'female', city:'İstanbul',  bio:'24 yaşında İstanbullu model 🌸 Özel içeriklerim için abone ol! Her gün yeni içerik.' },
  { name:'Zeynep Kaya',   username:'zeynepkaya',   age:22, gender:'female', city:'Ankara',    bio:'22 yaşında dansçı ve içerik üreticisi 💃 Her gün yeni şeyler! Ankara\'dan canlı!' },
  { name:'Ceren Arslan',  username:'cerenarslan',  age:26, gender:'female', city:'İzmir',     bio:'26, İzmir. Fitness modeli & yaşam koçu 💪 Premium içerikler burada! Spor & estetik.' },
  { name:'Derya Yıldız',  username:'deryayildiz',  age:28, gender:'female', city:'İstanbul',  bio:'28 yaşında fotoğraf sanatçısı 📸 Hayatımın en güzel anları. İstanbul\'dan merhaba!' },
  { name:'Melis Çelik',   username:'meliscelik',   age:23, gender:'female', city:'Ankara',    bio:'23 yaşında üniversite öğrencisi & influencer ✨ Ankara\'dan selamlar! Yeni içerik her gün!' },
  { name:'Selin Doğan',   username:'selindogan',   age:25, gender:'female', city:'Bursa',     bio:'Selin, 25. Bursa\'lı aktris ve içerik üreticisi 🎬 Sadece burada! VIP içerikler sizi bekliyor.' },
  { name:'Büşra Aydın',   username:'busraaydin',   age:27, gender:'female', city:'İstanbul',  bio:'27 yaşında moda bloggeri 👗 İstanbul\'dan özel stil içerikleri! Kendi markamı yaratıyorum.' },
  { name:'Naz Demir',     username:'nazdemir',     age:21, gender:'female', city:'Antalya',   bio:'21 yaşında yeni nesil içerik üreticisi 🔥 Antalya\'dan canlı paylaşımlar! Genç & enerjik.' },
  { name:'Pınar Şimşek',  username:'pinarsimsek',  age:29, gender:'female', city:'İzmir',     bio:'Pınar, 29. Yoga & meditasyon içerikleri 🧘 İzmir\'den huzur dolu paylaşımlar.' },
  { name:'Gizem Yılmaz',  username:'gizemyilmaz',  age:23, gender:'female', city:'İstanbul',  bio:'23 yaşında güzellik & cilt bakım uzmanı 💄 İstanbul\'dan makyaj sırlarım & özel içeriklerim!' },
  { name:'Ece Aktaş',     username:'eceaktas',     age:22, gender:'female', city:'Bodrum',    bio:'22, Bodrum. Plaj yaşantısı ve özel içerikler 🏖️ Yaz boyunca aktifim! Deniz & güneş.' },
  { name:'Tuğba Çetin',   username:'tugbacetin',   age:26, gender:'female', city:'İstanbul',  bio:'Tuğba, 26. İstanbul\'dan moda & lifestyle 🍽️ Yaşamın güzel taraflarını paylaşıyorum.' },
  { name:'Merve Koç',     username:'mervekoç',     age:25, gender:'female', city:'İstanbul',  bio:'25 yaşında seyahat içerik üreticisi ✈️ İstanbul\'dan Türkiye\'nin dört bir yanını geziyorum!' },
  { name:'Aslı Güneş',    username:'asligunes',    age:28, gender:'female', city:'İzmir',     bio:'Aslı, 28. İzmir\'den lifestyle & moda içerikçisi ⭐ Farklı bir bakış açısı! Premium içerikler.' },
  { name:'Simge Erdoğan', username:'simgeerdogan', age:24, gender:'female', city:'İstanbul',  bio:'24 yaşında müzisyen & şarkıcı 🎵 İstanbul\'dan müzik ve özel anlarım! Sahne & backstage.' },
  { name:'Cansu Özer',    username:'cansuozer',    age:21, gender:'female', city:'İstanbul',  bio:'21 yaşında moda tasarımcısı adayı 👒 Kendi stilimi yaratıyorum! İstanbul\'dan.' },
  { name:'Burcu Yıldırım', username:'burcuyildirim', age:27, gender:'female', city:'Ankara',  bio:'Burcu, 27. Ankara\'dan spor & fitness tutkunu 🏋️ Sağlıklı yaşam içerikleri! Enerjimi paylaşıyorum.' },
  { name:'Hazal Demirci', username:'hazaldemirci', age:23, gender:'female', city:'İstanbul',  bio:'23 yaşında fotomodel & içerik üreticisi 📷 İstanbul\'dan merhaba! Profesyonel çekimler.' },
  { name:'Seda Polat',    username:'sedapolat',    age:26, gender:'female', city:'İzmir',     bio:'Seda, 26. İzmir\'den wellness & sağlıklı yaşam koçu 🥗 Beslenme sırlarım burada!' },
  { name:'İpek Kaplan',   username:'ipekkaplan',   age:22, gender:'female', city:'Ankara',    bio:'22 yaşında sanat öğrencisi & dijital içerikçi 🎨 Yaratıcılığımı paylaşıyorum! Ankara.' },
  { name:'Dilara Kılıç',  username:'dilarakilic',  age:25, gender:'female', city:'Eskişehir', bio:'Dilara, 25. Genç girişimci & influencer 💼 Her gün yeni içerik! Eskişehir\'den selamlar.' },
  { name:'Ebru Güler',    username:'ebruguler',    age:29, gender:'female', city:'İstanbul',  bio:'29 yaşında oyuncu & içerik üreticisi 🎭 İstanbul\'dan sahnedeki ve özel hayatımdan kareler!' },
  { name:'Yağmur Aslan',  username:'yagmuraslan',  age:24, gender:'female', city:'Trabzon',   bio:'Yağmur, 24. Doğa aşığı & fotoğrafçı 🌿 Trabzon\'dan doğa & yaşam içerikleri!' },
  { name:'Leyla Akkaya',  username:'leylaakkaya',  age:27, gender:'female', city:'İzmir',     bio:'27 yaşında medya yöneticisi & lifestyle blogger ☕ Kahve & sohbet. İzmir\'den.' },
  { name:'Seray Çakır',   username:'seraycakir',   age:22, gender:'female', city:'Muğla',     bio:'Seray, 22. Plaj & surf tutkunu 🏄 Muğla\'dan deniz kokan içerikler! Aktif & enerjik.' },
  { name:'Funda Öztürk',  username:'fundaozturk',  age:26, gender:'female', city:'Antalya',   bio:'26 yaşında marka elçisi & sosyal medya yıldızı ⭐ Antalya\'dan yeni içerikler her gün!' },
  { name:'Sevgi Çelik',   username:'sevgicelik',   age:28, gender:'female', city:'İstanbul',  bio:'Sevgi, 28. İstanbul\'dan lifestyle & moda içerik üreticisi 🌍 Şık & sofistike içerikler!' },
  { name:'Dilan Şahin',   username:'dilansahin',   age:23, gender:'female', city:'İstanbul',  bio:'23 yaşında trend takipçisi & influencer 🌸 İstanbul\'dan kawaii vibes! Her gün aktif.' },
  { name:'Kübra Doğan',   username:'kubradogan',   age:25, gender:'female', city:'Bursa',     bio:'Kübra, 25. Bursa\'dan pilates & wellness uzmanı 🧘 Sağlıklı yaşam & motivasyon içerikleri!' },
  { name:'Rüya Yılmaz',   username:'ruyayilmaz',   age:21, gender:'female', city:'İstanbul',  bio:'21 yaşında genç & dinamik içerik üreticisi 🏆 İstanbul\'dan taze ve özgün içerikler!' },
  { name:'Sena Arslan',   username:'senaarslan',   age:24, gender:'female', city:'Bursa',     bio:'Sena, 24. Güzellik & stil uzmanı 💅 Bursa\'dan stil sırlarımı paylaşıyorum!' },
  { name:'Hilal Koç',     username:'hilalkoc',     age:27, gender:'female', city:'Ankara',    bio:'27 yaşında kreatif yönetmen & içerik üreticisi 🎯 Ankara\'dan içerik ve estetik bir arada!' },
  { name:'Nilüfer Demir', username:'niluferdemir', age:29, gender:'female', city:'İzmir',     bio:'Nilüfer, 29. İzmir\'de yaşayan başarılı girişimci 💎 Premium yaşam tarzı içerikleri!' },
  { name:'Aleyna Güneş',  username:'aleynagunes',  age:22, gender:'female', city:'İstanbul',  bio:'22 yaşında dans içerikçisi & sosyal medya fenomeni 💃 İstanbul\'dan viral danslar burada!' },
  { name:'Tuba Yıldız',   username:'tubayildiz',   age:26, gender:'female', city:'Adana',     bio:'Tuba, 26. Spor & fitness modeli 🏋️ Adana\'dan her gün yeni antrenman içerikleri!' },
  { name:'Özge Aktaş',    username:'ozgeaktas',    age:24, gender:'female', city:'İstanbul',  bio:'24 yaşında sanat & kültür içerik üreticisi 📚 İstanbul\'dan kültür, sanat, güzellik & yaşam!' },
  { name:'Deniz Çetin',   username:'denizcetin',   age:23, gender:'female', city:'Alanya',    bio:'Deniz, 23. Alanya\'dan sörf ve yaz sevdalısı 🌊 Güneşli ve özgür içerikler!' },
  { name:'Esra Polat',    username:'esrapolat',    age:28, gender:'female', city:'İstanbul',  bio:'28 yaşında uluslararası model & gezgin ✈️ İstanbul\'dan dünyayı gezerken içerik üretiyorum!' },
  { name:'Beren Kaplan',  username:'berenkaplan',  age:25, gender:'female', city:'Ankara',    bio:'Beren, 25. Ankara\'dan karizmatik içerik üreticisi ⭐ Zeki & özgün içerikler!' },
  { name:'Şeyma Korkmaz', username:'seymakorkmaz', age:26, gender:'female', city:'İstanbul',  bio:'26 yaşında canlı yayın kraliçesi 👑 İstanbul\'dan her gece seninle buluşmak için buradayım!' },
  // ERKEKLER (10)
  { name:'Emre Yılmaz',   username:'emreyilmaz',  age:27, gender:'male', city:'İstanbul',  bio:'27 yaşında fitness koçu & sporcu 💪 İstanbul\'dan güçlü içerikler! Antrenman & beslenme.' },
  { name:'Burak Şahin',   username:'buraksahin',  age:29, gender:'male', city:'Ankara',    bio:'Burak, 29. Ankara\'dan moto yarışçısı & adrenalin bağımlısı 🏍️ Sınırları zorluyorum!' },
  { name:'Mert Kaya',     username:'mertkaya',    age:25, gender:'male', city:'İzmir',     bio:'25 yaşında DJ & müzik prodüktörü 🎧 İzmir\'den elektronik sesler & sahne anları!' },
  { name:'Ahmet Arslan',  username:'ahmetarslan', age:32, gender:'male', city:'İstanbul',  bio:'Ahmet, 32. İstanbul\'dan deneyimli girişimci & iş dünyası içerikçisi 📈 Başarı formülüm burada!' },
  { name:'Kerem Öztürk',  username:'keremozturk', age:26, gender:'male', city:'Ankara',    bio:'26 yaşında oyuncu & content creator 🎮 Ankara\'dan gaming, lifestyle ve yaşam içerikleri!' },
  { name:'Can Demir',     username:'candemir',    age:24, gender:'male', city:'Ankara',    bio:'Can, 24. Ankara\'dan genç mimar & tasarımcı 🏗️ Estetik ve yaratıcılık bir arada!' },
  { name:'Arda Çelik',    username:'ardacelik',   age:28, gender:'male', city:'İstanbul',  bio:'28 yaşında spor koçu & atletizm antrenörü ⚽ İstanbul\'dan antrenman sırlarım burada!' },
  { name:'Tolga Yıldız',  username:'tolgayildiz', age:31, gender:'male', city:'İstanbul',  bio:'Tolga, 31. İstanbul\'dan şef & food content creator 👨‍🍳 Türk mutfağını dünyaya tanıtıyorum!' },
  { name:'Serkan Doğan',  username:'serkandogan', age:27, gender:'male', city:'Antalya',   bio:'27 yaşında seyahat yazarı & fotoğrafçı 📷 Antalya\'dan Türkiye\'nin güzelliklerini keşfediyorum!' },
  { name:'Berk Aydın',    username:'berkaydin',   age:23, gender:'male', city:'Trabzon',   bio:'Berk, 23. Trabzon\'dan genç girişimci & motivasyon koçu 🚀 Hedeflerine ulaş!' },
];

// ─────────────────────────────────────────────────────────────────────────────
// ÜRETILEN 350 CREATOR (330 kadın + 20 erkek)
// ─────────────────────────────────────────────────────────────────────────────
const usedUsernames = new Set(MANUAL_DEFS.map(d => d.username));

function buildGenerated(): CreatorDef[] {
  const result: CreatorDef[] = [];
  const seedBase = 1000;

  // 330 kadın
  let fIdx = 0;
  for (let i = 0; i < 330; i++) {
    const seed = seedBase + i;
    const firstIdx = (fIdx) % F_FIRST.length;
    const lastIdx = seededRand(seed * 13, LAST_NAMES.length);
    const firstName = F_FIRST[firstIdx];
    const lastName = LAST_NAMES[lastIdx];
    fIdx++;
    // farklı bir soy ismi dene eğer aynı kombinasyon çıktıysa
    const rawUsername = normalizeTR(firstName) + normalizeTR(lastName);
    let username = rawUsername;
    let suffix = 2;
    while (usedUsernames.has(username)) {
      username = rawUsername + suffix;
      suffix++;
    }
    usedUsernames.add(username);

    const age = 18 + seededRand(seed * 7, 13); // 18-30
    const cityIdx = seededRand(seed * 3, CITIES.length);
    const city = CITIES[cityIdx];
    const bioTemplate = F_BIO_TEMPLATES[seededRand(seed * 11, F_BIO_TEMPLATES.length)];

    result.push({
      name: `${firstName} ${lastName}`,
      username,
      age,
      gender: 'female',
      city,
      bio: bioTemplate(age, city),
    });
  }

  // 20 erkek
  let mIdx = 0;
  for (let i = 0; i < 20; i++) {
    const seed = seedBase + 400 + i;
    const firstName = M_FIRST[mIdx % M_FIRST.length];
    mIdx++;
    const lastIdx = seededRand(seed * 17, LAST_NAMES.length);
    const lastName = LAST_NAMES[lastIdx];

    const rawUsername = normalizeTR(firstName) + normalizeTR(lastName);
    let username = rawUsername;
    let suffix = 2;
    while (usedUsernames.has(username)) {
      username = rawUsername + suffix;
      suffix++;
    }
    usedUsernames.add(username);

    const age = 22 + seededRand(seed * 9, 12); // 22-33
    const cityIdx = seededRand(seed * 5, CITIES.length);
    const city = CITIES[cityIdx];
    const bioTemplate = M_BIO_TEMPLATES[seededRand(seed * 13, M_BIO_TEMPLATES.length)];

    result.push({
      name: `${firstName} ${lastName}`,
      username,
      age,
      gender: 'male',
      city,
      bio: bioTemplate(age, city),
    });
  }

  return result;
}

const GENERATED_DEFS = buildGenerated();

// Tüm 400 creator defs (50 manual + 350 generated)
const ALL_DEFS: CreatorDef[] = [...MANUAL_DEFS, ...GENERATED_DEFS];

// ─────────────────────────────────────────────────────────────────────────────
// CREATOR ARRAY OLUŞTURMA
// ─────────────────────────────────────────────────────────────────────────────
export const CREATORS: Creator[] = ALL_DEFS.map((def, i) => {
  const seed = i + 1;
  const imgSet = getCreatorImageSet(def.username, seed, def.gender);

  return {
    id: `creator_${i + 1}`,
    name: def.name,
    username: def.username,
    age: def.age,
    gender: def.gender,
    city: def.city ?? CITIES[seededRand(seed * 7, CITIES.length)],
    bio: def.bio,
    avatar: imgSet.avatar,
    banner: `https://picsum.photos/seed/${def.username}banner/800/250`,
    subscriberCount: SUBSCRIBER_BASES[seededRand(seed * 3, SUBSCRIBER_BASES.length)],
    monthlyPrice: PRICES[seededRand(seed * 11, PRICES.length)],
    isVerified: seededRand(seed * 5, 10) > 5,
    joinedYear: 2019 + seededRand(seed * 2, 6),
  };
});

export function getCreatorById(id: string): Creator | undefined {
  return CREATORS.find(c => c.id === id);
}

export function formatCount(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}
