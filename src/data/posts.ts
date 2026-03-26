import { getPostImages } from './creatorImages';
import { CREATORS } from './creators';

export interface Post {
  id: string;
  creatorId: string;
  type: 'photo' | 'text';
  imageUrl?: string;
  text: string;
  isFree: boolean;
  price: number;
  likes: number;
  comments: number;
  timeAgo: string;
}

const TIME_LABELS = [
  '12 dakika önce', '45 dakika önce', '1 saat önce', '2 saat önce',
  '4 saat önce', '6 saat önce', '8 saat önce', '12 saat önce',
  '1 gün önce', '2 gün önce', '3 gün önce', '5 gün önce',
  '1 hafta önce', '2 hafta önce', '3 hafta önce', '1 ay önce',
];

// ── Kadın creator serbest metin havuzu ──────────────────────────────────────
const FEMALE_FREE = [
  'Günaydın! ☀️ Bugün harika hissediyorum, sizler nasılsınız?',
  'Yeni gün, yeni enerji 🌸 Herkese güzel bir gün diliyorum!',
  'Bu sabah kahvemi aldım, hayat güzel 🫶',
  'Bugün çok mutluyum 💫 Siz de bugün kendinize iyi bakın!',
  'Hafta sonu geldi! 🎉 Planlarınız var mı?',
  'Sevdiğiniz biriyle vakit geçirin 💖 Hayat kısa!',
  'Yeni içerik hazırlıyorum, sabırsızlanıyorum 🎀',
  'Bugün biraz egzersiz yaptım 💪 Kendinize iyi bakın!',
  'İstanbul akşamları başka 🌆 Şehrin bu haline bayılıyorum!',
  'Yeni fotoğraf çekimim oldu 📸 Heyecanlıyım!',
  'Bu güzel havayı özledim 🌅 Doğada olmak huzur veriyor.',
  'Sizi çok seviyorum! 💕 Her zaman yanınızdayım!',
  'Hayat güzel, siz de güzelsiniz ✨ Bunu unutmayın!',
  'Bugün sosyal medyadan biraz uzaklaştım 🌿 Kendim için zaman.',
  'Yeni bir güne başlıyorum enerjik ve mutlu 🌟 Herkese iyi günler!',
  'Akşam çayımı içiyorum ☕ Sakin ve huzurlu...',
  'Bu haftanın en güzel anı bu oldu 🥰 Şanslıyım!',
  'Dinlerim, konuşurum, paylaşırım 💬 Her zaman buradayım!',
  'Küçük mutlulukları yaşayın 🦋 Büyük şeyler için beklemeyin!',
  'Bugün modayı biraz aştım 👗 Kendinizi ifade edin!',
];

// ── Kadın creator kilitli metin havuzu ─────────────────────────────────────
const FEMALE_LOCKED = [
  'Bu çekim için gerçekten çok emek verdim 🌟 Sadece abonelerime özel!',
  'Bu hafta en özel çekimim sizi bekliyor 🎯 Kilidi açmaya hazır mısın?',
  'Premium içerik geldi! Kaçırmayın 👑 Bu ay en çok emek verdiğim içerik!',
  'Bugünkü özel fotoğraflarım sadece burada 🔐 Kimseyle paylaşmayacağım!',
  'Backstage görüntüler 🎬 Sahne arkasından en özel anlar, sadece abonelere!',
  'Gece çekimim geldi 🌙 Karanlık ama çok şık! Kilidi aç gör.',
  'Bu ay en özel içeriğim bu 💎 Çok beğeneceksiniz emin olun!',
  'Sadece en yakınlarıma özel 💌 Seni de aramıza bekliyorum!',
  'Özel mesajım var, sadece sen okuyabilirsin 💫 Kilidi açtıktan sonra...',
  'Tatilden özel kareler 🏖️ Sadece abonelerim görebilir!',
  'Yeni kıyafetleri ilk sen gör 👗 Özel stil içerikleri burada!',
  'Dans videomu sadece burada yayınladım 💃 Kaçırma!',
  'Sabah rutini — ama bu sefer gerçekten özel 🧖 Sürpriz var içinde!',
  'Fitness çekimim hazır 💪 Formumun zirvesindeyken çektirdim!',
  'Bu hafta özel bir şey hazırladım 🌟 Sadece abone ol ve gör!',
  'Makyaj öncesi & sonrası 💄 En samimi halim burada!',
  'Tatil kıyafeti kararı veremedim 🤔 Siz karar verin — kilitli içerikte!',
  'Fotoğraf setinin kamera arkası 📷 Tüm güzel kareler burada!',
  'Bugün gerçekten kendimi aştım ✨ Bu içeriği görmen lazım!',
  'Havuz kenarından özel kareler 🏊 Sadece abonelere özel!',
  'Yeni takipçilerime özel mesajım 💙 Kilidi aç!',
  'Bu ay içerik kalitemizi yükselttik 🎯 Farkı hissedeceksiniz!',
  'Özel davet aldım ve tüm detayları burada 🥂 VIP deneyim!',
  'En çok sorulan soruya cevabım burada 💬 Ama sadece abonelere!',
  'Rutinimden en gizli bölüm 🔮 Bugün sizinle paylaşıyorum!',
];

// ── Erkek creator serbest metin havuzu ─────────────────────────────────────
const MALE_FREE = [
  'Sabah antrenmanı bitti 💪 Kendinize iyi bakın arkadaşlar!',
  'Yeni haftaya enerjik giriyorum 🔥 Hedeflerim belli!',
  'Takipçilerime selam! 👋 Bugün güzel bir gün olsun.',
  'Bu hafta çok verimli geçti 📈 Motivasyonum tam gaz!',
  'Doğada olmak insan ruhunu yeniliyor 🌿 Tavsiye ederim!',
  'Yeni içerik geliyor arkadaşlar, hazır olun 🎬',
  'Bugün kendimi aştım 🏆 Sizler de hedeflerinize ulaşın!',
  'Kahve ve sabah motivasyonu ☕ Günün başı böyle olmalı!',
  'Spor yapmak hayatı değiştirir 💯 Deneyin göreceksiniz!',
  'Günün sonu refleksiyonu 🌙 Her gün bir şeyler öğrenmek lazım.',
];

// ── Erkek creator kilitli metin havuzu ─────────────────────────────────────
const MALE_LOCKED = [
  'Antrenman programımın tam versiyonu burada 💪 Abonelere özel!',
  'Beslenme listemi ve supplement rutinini paylaşıyorum 🥗 Sadece abonelere!',
  'Kamera arkası ve backstage görüntüler 🎬 Abonelere özel erişim!',
  'Bu haftanın özel içeriği hazır 🔥 Kaçırmayın!',
  'En iyi ipuçlarımı bu videoda anlattım 💡 Kilitli ama değer!',
  'Özel soru-cevap seansı 💬 Tüm sorularınızı cevapladım!',
  'Başarı hikayemi paylaşıyorum 📖 İlham verici, izleyin!',
  'Sahne arkası ve özel anlar 🎤 Sadece aboneler görebilir!',
  'Bu ay özel proje 🚀 Detaylar sadece abonelere açık!',
  'Kişisel tavsiyelerimi paylaşıyorum 🎯 Premium içerik!',
  'Ev turu & özel mekan 🏠 Abonelere özel backstage!',
  'Haftalık özel güncelleme 📋 Sadece aboneler takip edebilir!',
];

const PRICES_PER_POST = [10, 10, 50, 50, 50, 100, 100, 500];

function seededRand(seed: number, max: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return Math.floor((x - Math.floor(x)) * max);
}

function seededFloat(seed: number, min: number, max: number): number {
  const x = Math.sin(seed + 2) * 10000;
  const t = x - Math.floor(x);
  return Math.floor(t * (max - min) + min);
}


export const ALL_POSTS: Post[] = [];

const TOTAL_CREATORS = CREATORS.length; // 400

for (let ci = 1; ci <= TOTAL_CREATORS; ci++) {
  const creator = CREATORS[ci - 1];
  const creatorId = creator.id;
  const isFemale = creator.gender === 'female';
  const gender = creator.gender;

  // Post count: women 15-20, men 10-15
  const baseCount = isFemale ? 15 : 10;
  const postCount = baseCount + seededRand(ci * 37, 6);

  const freeTexts = isFemale ? FEMALE_FREE : MALE_FREE;
  const lockedTexts = isFemale ? FEMALE_LOCKED : MALE_LOCKED;

  // Per-creator image pool
  const postImgs = getPostImages(ci, gender, creator.username);

  for (let pi = 0; pi < postCount; pi++) {
    const postSeed = ci * 1000 + pi;

    // ~20% free: first post always free, then ~1 in 5 random
    const isFree = pi === 0 || seededRand(postSeed * 3, 10) < 2;
    const isPhoto = seededRand(postSeed * 7, 10) > 2; // ~70% photo

    // Image: creator'a ait yerel görseller (tutarlı)
    const imageUrl = isPhoto ? postImgs[pi % postImgs.length] : undefined;

    const text = isFree
      ? freeTexts[seededRand(postSeed * 5, freeTexts.length)]
      : lockedTexts[seededRand(postSeed * 11, lockedTexts.length)];

    ALL_POSTS.push({
      id: `post_${ci}_${pi}`,
      creatorId,
      type: isPhoto ? 'photo' : 'text',
      imageUrl,
      text,
      isFree,
      price: isFree ? 0 : PRICES_PER_POST[seededRand(postSeed * 13, PRICES_PER_POST.length)],
      likes: seededFloat(postSeed * 2, 80, isFemale ? 28000 : 12000),
      comments: seededFloat(postSeed * 4, 10, isFemale ? 1200 : 500),
      timeAgo: TIME_LABELS[seededRand(postSeed * 6, TIME_LABELS.length)],
    });
  }
}

export function getPostsByCreator(creatorId: string): Post[] {
  return ALL_POSTS.filter(p => p.creatorId === creatorId);
}

export function getUnlockKey(username: string): string {
  return `cp_unlocked_${username}`;
}

export function getUnlockedPosts(username: string): string[] {
  const stored = localStorage.getItem(getUnlockKey(username));
  return stored ? JSON.parse(stored) : [];
}

export function unlockPost(username: string, postId: string): void {
  const key = getUnlockKey(username);
  const current = getUnlockedPosts(username);
  if (!current.includes(postId)) {
    current.push(postId);
    localStorage.setItem(key, JSON.stringify(current));
  }
}
