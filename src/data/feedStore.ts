// ─── Privora Feed Store ───────────────────────────────────────────────────────
// All feed data persisted in localStorage.
// Bot posts are generated deterministically and merged at runtime.

export type PostType = 'photo' | 'video' | 'story';
export type PriceTier = 10 | 50 | 100 | 500;

export interface FeedComment {
  id: string;
  username: string;
  displayName: string;
  text: string;
  ts: number;
}

export interface FeedPost {
  id: string;
  author: {
    username: string;
    displayName: string;
    avatarUrl: string;       // loremflickr URL or base64
    verified: boolean;
    city?: string;
  };
  type: PostType;
  mediaUrl?: string;         // loremflickr URL or base64 data URL
  caption: string;
  likes: string[];           // usernames who liked
  comments: FeedComment[];
  locked: boolean;
  price: PriceTier | null;
  unlockedBy: string[];      // usernames who unlocked
  ts: number;                // milliseconds timestamp
  isBot: boolean;
  views: number;
  videoDuration?: number;    // seconds, for video posts
}

// ─── localStorage keys ────────────────────────────────────────────────────────
const USER_POSTS_KEY = 'privora_user_feed_posts';
const INTERACTIONS_KEY = 'privora_feed_interactions'; // { likes, saves, unlocks }

// ─── Read / Write ─────────────────────────────────────────────────────────────
export function getUserPosts(): FeedPost[] {
  try {
    return JSON.parse(localStorage.getItem(USER_POSTS_KEY) || '[]');
  } catch { return []; }
}

function saveUserPosts(posts: FeedPost[]) {
  try { localStorage.setItem(USER_POSTS_KEY, JSON.stringify(posts)); } catch {}
}

export function addUserPost(post: FeedPost): void {
  const posts = getUserPosts();
  posts.unshift(post);
  saveUserPosts(posts.slice(0, 200)); // max 200 user posts
}

export function addComment(postId: string, comment: FeedComment): void {
  const posts = getUserPosts();
  const idx = posts.findIndex(p => p.id === postId);
  if (idx !== -1) {
    posts[idx].comments.push(comment);
    saveUserPosts(posts);
  }
  // For bot posts, store comments separately
  const interactions = getInteractions();
  if (!interactions.comments[postId]) interactions.comments[postId] = [];
  interactions.comments[postId].push(comment);
  saveInteractions(interactions);
}

interface Interactions {
  likes: Record<string, string[]>;   // postId → usernames[]
  saves: Record<string, string[]>;
  unlocks: Record<string, string[]>;
  comments: Record<string, FeedComment[]>;
}

function getInteractions(): Interactions {
  try {
    return JSON.parse(localStorage.getItem(INTERACTIONS_KEY) || '{"likes":{},"saves":{},"unlocks":{},"comments":{}}');
  } catch { return { likes: {}, saves: {}, unlocks: {}, comments: {} }; }
}
function saveInteractions(i: Interactions) {
  try { localStorage.setItem(INTERACTIONS_KEY, JSON.stringify(i)); } catch {}
}

export function toggleLike(postId: string, username: string): boolean {
  const i = getInteractions();
  if (!i.likes[postId]) i.likes[postId] = [];
  const idx = i.likes[postId].indexOf(username);
  let liked: boolean;
  if (idx === -1) { i.likes[postId].push(username); liked = true; }
  else { i.likes[postId].splice(idx, 1); liked = false; }
  saveInteractions(i);
  return liked;
}

export function isLiked(postId: string, username: string): boolean {
  const i = getInteractions();
  return (i.likes[postId] || []).includes(username);
}

export function getLikeCount(postId: string, baseLikes: number, username: string): number {
  const i = getInteractions();
  return baseLikes + (i.likes[postId]?.length || 0);
}

export function toggleSave(postId: string, username: string): boolean {
  const i = getInteractions();
  if (!i.saves[postId]) i.saves[postId] = [];
  const idx = i.saves[postId].indexOf(username);
  if (idx === -1) { i.saves[postId].push(username); saveInteractions(i); return true; }
  i.saves[postId].splice(idx, 1); saveInteractions(i); return false;
}

export function isSaved(postId: string, username: string): boolean {
  const i = getInteractions();
  return (i.saves[postId] || []).includes(username);
}

export function unlockContent(postId: string, username: string): void {
  const i = getInteractions();
  if (!i.unlocks[postId]) i.unlocks[postId] = [];
  if (!i.unlocks[postId].includes(username)) i.unlocks[postId].push(username);
  saveInteractions(i);
}

export function isUnlocked(postId: string, username: string): boolean {
  const i = getInteractions();
  return (i.unlocks[postId] || []).includes(username);
}

export function getPostComments(postId: string): FeedComment[] {
  const i = getInteractions();
  return i.comments[postId] || [];
}

// ─── Bot posts (generated deterministically) ─────────────────────────────────
function sv(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const BOT_AUTHORS = [
  { username: 'zeyneparslan',  displayName: 'Zeynep Arslan',  avatarSeed: 11, city: 'İstanbul', verified: true },
  { username: 'selincelik',    displayName: 'Selin Çelik',    avatarSeed: 27, city: 'Antalya',  verified: true },
  { username: 'elifkaya',      displayName: 'Elif Kaya',      avatarSeed: 55, city: 'İzmir',    verified: true },
  { username: 'aysedemiir',    displayName: 'Ayşe Demir',     avatarSeed: 34, city: 'Bodrum',   verified: false },
  { username: 'cerenyildiz_',  displayName: 'Ceren Yıldız',   avatarSeed: 72, city: 'Çeşme',    verified: true },
  { username: 'mervesahin34',  displayName: 'Merve Şahin',    avatarSeed: 18, city: 'İstanbul', verified: true },
  { username: 'burcuaydin',    displayName: 'Burcu Aydın',    avatarSeed: 45, city: 'Muğla',    verified: true },
  { username: 'tugcepolat',    displayName: 'Tuğçe Polat',    avatarSeed: 83, city: 'Ankara',   verified: true },
  { username: 'nazerdogan',    displayName: 'Naz Erdoğan',    avatarSeed: 60, city: 'Alanya',   verified: false },
  { username: 'larasen_',      displayName: 'Lara Şen',       avatarSeed: 90, city: 'İzmir',    verified: true },
  { username: 'pinarkocc',     displayName: 'Pınar Koç',      avatarSeed: 38, city: 'Bodrum',   verified: false },
  { username: 'denizyilmaz',   displayName: 'Deniz Yılmaz',   avatarSeed: 22, city: 'Trabzon',  verified: true },
];

// Mağaza uyumlu içerik kategorileri — loremflickr yerine picsum.photos kullanılıyor
const PHOTO_TAGS = [
  'city,travel', 'nature,outdoor', 'lifestyle,fashion',
  'portrait,photography', 'travel,adventure', 'fitness,sport',
  'food,cooking', 'art,creative', 'music,entertainment',
  'technology,modern', 'architecture,design', 'nature,landscape',
];

const CAPTIONS = [
  'Bodrum günleri 🌊☀️ bu hafta sonu kaçmak lazım buraya',
  'Güzel bir gün 💦✨ huzurlu bir öğleden sonra',
  'Deniz, kum, güneş 🐚 İzmir\'den selamlar 🌅',
  'Gün batımı saatleri benim için ayrı bir his 🌇💜',
  'Doğa içinde bir gün 🏖️🌿 huzur var burada',
  'Yaz modası 🌸 renk renk bir mevsim olsun',
  'Mavi gökyüzü, taze hava ✨ Muğla\'dan selamlar',
  'Ankara\'dan kaçış planım hazır ✈️☀️',
  'Akşam keyfi 🌙 Yeni içerik geliyor',
  'Trabzon Karadeniz ✨ denizin serin sesi',
  'Güneşin altında huzur 🌞',
  'Premium içerik 💎 Yeni serim başladı',
  'Good vibes only ✨🌊', 'Creator life 🏖️💕',
  'Sabah rutini 💪☕ Güne böyle başlanır',
  'Yaz renkleri 🌺 Favori sezonumu yaşıyorum',
  'Tatil planım var 🏝️ Hepinizi bekliyorum!',
  'Deniz sesi, güneş ışığı 🌊🌞',
  'Weekend mood 🥂✨', 'Çeşme\'den merhaba 🌊💙',
];

const BOT_COMMENTS_POOL = [
  '😍 Çok güzelsin!', 'Harika! 🔥', 'Mükemmel 💯',
  'Çok tatlısın 🌸', 'Wow 😮', 'Güzel ✨',
  'Beğendim 👏', 'Super! 🌟', 'Loving this 💕',
  'Fire 🔥🔥', 'Incredible 😍', 'Seni seviyorum ❤️',
];

function generateBotComments(postId: string, count: number): FeedComment[] {
  return Array.from({ length: count }, (_, j) => ({
    id: `bot_c_${postId}_${j}`,
    username: BOT_AUTHORS[j % BOT_AUTHORS.length].username,
    displayName: BOT_AUTHORS[j % BOT_AUTHORS.length].displayName,
    text: BOT_COMMENTS_POOL[(parseInt(postId.replace(/\D/g, '')) + j * 3) % BOT_COMMENTS_POOL.length],
    ts: Date.now() - (count - j) * 300_000,
  }));
}

let _botPosts: FeedPost[] | null = null;

export function getBotPosts(): FeedPost[] {
  if (_botPosts) return _botPosts;

  const now = Date.now();
  const posts: FeedPost[] = [];

  for (let i = 0; i < 40; i++) {
    const authorData = BOT_AUTHORS[i % BOT_AUTHORS.length];
    const tag = PHOTO_TAGS[i % PHOTO_TAGS.length];
    const seedBase = i + 10;
    const isLocked = sv(i * 7 + 1) < 0.3;
    const priceOpts: PriceTier[] = [10, 50, 100, 500];
    const price: PriceTier | null = isLocked ? priceOpts[Math.floor(sv(i * 3) * 4)] : null;
    const isVideo = sv(i * 11 + 5) < 0.25; // 25% are video posts
    const isStory = false; // stories only in story bar, not in main feed

    const commentCount = Math.floor(sv(i * 5 + 2) * 12) + 1;

    posts.push({
      id: `bot_${i}`,
      author: {
        username: authorData.username,
        displayName: authorData.displayName,
        avatarUrl: `https://randomuser.me/api/portraits/women/${(authorData.avatarSeed % 99) + 1}.jpg`,
        verified: authorData.verified,
        city: authorData.city,
      },
      type: isVideo ? 'video' : 'photo',
      mediaUrl: isVideo
        ? `https://picsum.photos/seed/botv${seedBase}/1080/1350`
        : `https://picsum.photos/seed/botp${seedBase}/1080/1350`,
      caption: CAPTIONS[i % CAPTIONS.length],
      likes: [],
      comments: generateBotComments(`bot_${i}`, commentCount),
      locked: isLocked,
      price,
      unlockedBy: [],
      ts: now - i * 1_800_000 - Math.floor(sv(i * 13) * 600_000),
      isBot: true,
      views: Math.floor(sv(i * 7 + 4) * 200_000) + 1000,
      videoDuration: isVideo ? Math.floor(sv(i * 9) * 50) + 8 : undefined,
    });
  }

  _botPosts = posts;
  return posts;
}

export function getMergedFeed(username: string): FeedPost[] {
  const userPosts = getUserPosts();
  const botPosts = getBotPosts();
  const all = [...userPosts, ...botPosts];
  // Chronological sort (newest first)
  return all.sort((a, b) => b.ts - a.ts);
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60_000);
  const hr = Math.floor(diff / 3_600_000);
  const day = Math.floor(diff / 86_400_000);
  if (min < 1) return 'Az önce';
  if (min < 60) return `${min} dakika`;
  if (hr < 24) return `${hr} saat`;
  if (day < 7) return `${day} gün`;
  return `${Math.floor(day / 7)} hafta`;
}
