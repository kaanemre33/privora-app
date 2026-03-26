/**
 * ============================================================
 *  PRIVORA — CREATOR PHOTO CONFIG
 * ============================================================
 *
 *  Her creator için avatar + post fotoğraflarını burada tanımla.
 *
 *  FOTOĞRAF EKLEME REHBERİ:
 *  1. public/images/creators/{username}/ klasörü oluştur
 *  2. İçine photo1.jpg, photo2.jpg, ... ekle
 *  3. Aşağıdaki CUSTOM_SETS'e kullanıcı ekle
 *  4. Workflow'u yeniden başlat
 *
 *  Fotoğrafı olmayan creator'lar için otomatik fotoğraf sistemi devreye girer.
 * ============================================================
 */

const B = '/creator-platform/images/';

// ── Ortak görsel havuzu (picsum.photos — mağaza uyumlu) ───────────────────
const LOCAL_POOL = [
  'https://picsum.photos/seed/prv-p01/720/900',
  'https://picsum.photos/seed/prv-p02/720/900',
  'https://picsum.photos/seed/prv-p03/720/900',
  'https://picsum.photos/seed/prv-p04/720/900',
  'https://picsum.photos/seed/prv-p05/720/900',
  'https://picsum.photos/seed/prv-p06/720/900',
  'https://picsum.photos/seed/prv-p07/720/900',
  'https://picsum.photos/seed/prv-p08/720/900',
  'https://picsum.photos/seed/prv-p09/720/900',
  'https://picsum.photos/seed/prv-p10/720/900',
  'https://picsum.photos/seed/prv-p11/720/900',
];

// ── Creator fotoğraf setleri için arayüz ──────────────────────────────────
export interface CreatorImageSet {
  avatar: string;
  posts: string[];
}

// ── Tutarlı post görseli üretici ─────────────────────────────────────────
function buildPostPool(seed: number, count: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const poolIdx = (seed * 7 + i * 3) % LOCAL_POOL.length;
    result.push(LOCAL_POOL[poolIdx]);
  }
  return result;
}

// ── Kadın creator avatarları (randomuser.me döngüsel) ─────────────────────
function getFemaleAvatar(seed: number): string {
  const idx = (seed % 99) + 1; // 1-99
  return `https://randomuser.me/api/portraits/women/${idx}.jpg`;
}

// ── Erkek creator avatarları (randomuser.me döngüsel) ─────────────────────
function getMaleAvatar(seed: number): string {
  const idx = (seed % 99) + 1; // 1-99
  return `https://randomuser.me/api/portraits/men/${idx}.jpg`;
}

// ── El ile tanımlanmış creator fotoğraf setleri ────────────────────────────
// Buraya kendi fotoğraflarını yüklediğin creator'ları ekle
const CUSTOM_SETS: Record<string, CreatorImageSet> = {
  // ── Bot 1: Elif Şahin ──────────────────────────────────────────────────
  elifsahin: {
    avatar: `${B}creators/elifsahin/photo1.jpg`,
    posts: [
      `${B}creators/elifsahin/photo1.jpg`,
      `${B}creators/elifsahin/photo2.jpg`,
      `${B}creators/elifsahin/photo3.jpg`,
      `${B}creators/elifsahin/photo1.jpg`,
      `${B}creators/elifsahin/photo2.jpg`,
      `${B}creators/elifsahin/photo3.jpg`,
      `${B}creators/elifsahin/photo1.jpg`,
      `${B}creators/elifsahin/photo2.jpg`,
      `${B}creators/elifsahin/photo3.jpg`,
      `${B}creators/elifsahin/photo1.jpg`,
      `${B}creators/elifsahin/photo2.jpg`,
      `${B}creators/elifsahin/photo3.jpg`,
      `${B}creators/elifsahin/photo1.jpg`,
      `${B}creators/elifsahin/photo2.jpg`,
      `${B}creators/elifsahin/photo3.jpg`,
    ],
  },
  // Buraya yeni creator'ları aynı formatta ekle:
  // zeynepkaya: {
  //   avatar: `${B}creators/zeynepkaya/photo1.jpg`,
  //   posts: [ `${B}creators/zeynepkaya/photo1.jpg`, ... ],
  // },
};

// ── Mağaza uyumlu picsum fotoğrafları ──────────────────────────────────────
// loremflickr yerine picsum.photos kullanıyoruz (içerik kontrollü)
function getPicsumPost(creatorIdx: number, postIdx: number, _gender: 'female' | 'male'): string {
  const seed = creatorIdx * 20 + postIdx;
  return `https://picsum.photos/seed/creator${seed}/480/854`;
}

function getPicsumAvatar(creatorIdx: number, _gender: 'female' | 'male'): string {
  const seed = creatorIdx * 3 + 7;
  return `https://picsum.photos/seed/av${seed}/200/200`;
}

// ── Ana export fonksiyonu ──────────────────────────────────────────────────
export function getCreatorImageSet(username: string, creatorIdx: number, gender: 'female' | 'male'): CreatorImageSet {
  // Önce özel tanım var mı kontrol et
  if (CUSTOM_SETS[username]) {
    return CUSTOM_SETS[username];
  }

  if (gender === 'male') {
    return {
      avatar: getMaleAvatar(creatorIdx),
      posts: Array.from({ length: 12 }, (_, i) =>
        getPicsumPost(creatorIdx, i, 'male')
      ),
    };
  }

  // Kadın: randomuser.me avatar + picsum post görselleri
  return {
    avatar: getFemaleAvatar(creatorIdx),
    posts: Array.from({ length: 16 }, (_, i) =>
      getPicsumPost(creatorIdx, i, 'female')
    ),
  };
}

/** posts.ts için: creator index (1-400) ve gender'a göre post görsel dizisi döner */
export function getPostImages(creatorIdx: number, gender: 'female' | 'male', username?: string): string[] {
  return getCreatorImageSet(username ?? '', creatorIdx, gender).posts;
}

/**
 * Yüksek kaliteli portre fotoğraf havuzu — picsum belirli ID'leri
 * (Unsplash fotoğrafçılardan, genellikle insan/moda içerikli)
 */
const PORTRAIT_IDS = [
  // Kadın portreleri ve moda
  64, 65, 177, 193, 200, 210, 247, 338, 349, 365,
  388, 411, 433, 446, 462, 493, 543, 570, 574, 586,
  613, 635, 637, 646, 648, 660, 669, 675, 683, 698,
  730, 731, 752, 757, 797, 800, 819, 828, 830, 839,
  848, 854, 882, 893, 905, 915, 918, 947, 1005, 1024,
  1025, 1028, 1043, 1059, 1066, 1074, 175, 252, 309, 421,
];

function getPortraitUrl(id: number): string {
  return `https://picsum.photos/id/${id}/720/1280`;
}

/**
 * Match ekranı için: her creator'a 4 adet yüksek kaliteli portre fotoğrafı döner.
 * randomuser.me avatar + curated picsum portrait IDs.
 */
export function getMatchGallery(username: string, creatorIdx: number, gender: 'female' | 'male'): string[] {
  // Özel set varsa avatar + post'lardan oluştur
  if (CUSTOM_SETS[username]) {
    const s = CUSTOM_SETS[username];
    const all = [s.avatar, ...s.posts].filter(Boolean);
    return all.slice(0, Math.min(4, all.length));
  }

  // Avatar: randomuser.me — gerçek insan yüzü
  const avatarIdx = (creatorIdx % 99) + 1;
  const avatar = gender === 'female'
    ? `https://randomuser.me/api/portraits/women/${avatarIdx}.jpg`
    : `https://randomuser.me/api/portraits/men/${avatarIdx}.jpg`;

  // 3 portrait: curated Unsplash (picsum belirli ID)
  // Her creator için benzersiz 3 farklı ID seçiyoruz
  const poolLen = PORTRAIT_IDS.length;
  const base = ((creatorIdx * 7) + 3) % poolLen;
  const portraits = [0, 1, 2].map(i => {
    const idx = (base + i * 17) % poolLen;
    return getPortraitUrl(PORTRAIT_IDS[idx]);
  });

  return [avatar, ...portraits];
}

export { LOCAL_POOL };
