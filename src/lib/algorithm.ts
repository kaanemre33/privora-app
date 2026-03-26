// ─── Privora Content Algorithm ────────────────────────────────────────────────
// Lightweight client-side recommendation engine.
// Signals are persisted in localStorage; scoring runs in-memory at feed build time.

const KEY = (u: string) => `privora_algo_${u}`;

export interface AlgoSignals {
  creatorLikes: Record<string, number>;   // handle → like count
  creatorViews: Record<string, number>;   // handle → view count
  unlockedPrices: number[];               // price tiers the user has unlocked
  viewedIds: string[];                    // reel IDs seen (capped at last 200)
  likedIds: string[];                     // reel IDs liked
}

/* ─── Persistence ─────────────────────────────────────────────────────────── */
function loadSignals(username: string): AlgoSignals {
  try {
    const raw = localStorage.getItem(KEY(username));
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    creatorLikes: {},
    creatorViews: {},
    unlockedPrices: [],
    viewedIds: [],
    likedIds: [],
  };
}

function saveSignals(username: string, s: AlgoSignals) {
  try { localStorage.setItem(KEY(username), JSON.stringify(s)); } catch {}
}

/* ─── Signal recorders (called from UI) ───────────────────────────────────── */
export function recordLike(username: string, reelId: string, creatorHandle: string) {
  if (!username) return;
  const s = loadSignals(username);
  s.creatorLikes[creatorHandle] = (s.creatorLikes[creatorHandle] || 0) + 1;
  if (!s.likedIds.includes(reelId)) s.likedIds.push(reelId);
  saveSignals(username, s);
}

export function recordUnlike(username: string, creatorHandle: string) {
  if (!username) return;
  const s = loadSignals(username);
  s.creatorLikes[creatorHandle] = Math.max(0, (s.creatorLikes[creatorHandle] || 1) - 1);
  saveSignals(username, s);
}

export function recordView(username: string, reelId: string, creatorHandle: string) {
  if (!username) return;
  const s = loadSignals(username);
  s.creatorViews[creatorHandle] = (s.creatorViews[creatorHandle] || 0) + 1;
  if (!s.viewedIds.includes(reelId)) {
    s.viewedIds.push(reelId);
    if (s.viewedIds.length > 200) s.viewedIds = s.viewedIds.slice(-200);
  }
  saveSignals(username, s);
}

export function recordUnlock(username: string, price: number) {
  if (!username) return;
  const s = loadSignals(username);
  if (!s.unlockedPrices.includes(price)) s.unlockedPrices.push(price);
  saveSignals(username, s);
}

/* ─── Seeded random (deterministic per reel, varies per session) ──────────── */
function seededRnd(seed: number, salt: number): number {
  const x = Math.sin(seed * 9301 + salt * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/* ─── Score a single reel ─────────────────────────────────────────────────── */
interface ScoredItem {
  index: number;
  score: number;
}

interface ReelLike {
  id: string;
  creator: { handle: string };
  likes: number;
  views: number;
  locked: boolean;
  price: number | null;
}

function scoreReel(
  reel: ReelLike,
  idx: number,
  signals: AlgoSignals,
  sessionSalt: number,
): number {
  let score = 0;

  /* 1. Creator affinity — creator the user likes */
  const likeAffinity = signals.creatorLikes[reel.creator.handle] || 0;
  score += likeAffinity * 30;

  /* 2. Creator familiarity — creators the user has watched */
  const viewAffinity = Math.min(signals.creatorViews[reel.creator.handle] || 0, 10);
  score += viewAffinity * 8;

  /* 3. Prefer price tiers the user has unlocked (they're comfortable with it) */
  if (reel.locked && reel.price !== null && signals.unlockedPrices.includes(reel.price)) {
    score += 15;
  }

  /* 4. Already liked this exact reel — boost it slightly (surface related) */
  if (signals.likedIds.includes(reel.id)) {
    score += 20;
  }

  /* 5. Free content gets a small discovery boost */
  if (!reel.locked) {
    score += 5;
  }

  /* 6. Popularity signal (logarithmic, capped) */
  score += Math.min(Math.log10(reel.likes + 1) * 3, 12);

  /* 7. Freshness — items not yet seen get a discovery bonus */
  const isNew = !signals.viewedIds.includes(reel.id);
  score += isNew ? 18 : 0;

  /* 8. Exploration noise — controlled randomness so feed never feels static */
  //    30% weight toward pure randomness to ensure discovery
  const noise = seededRnd(idx, sessionSalt) * 25;
  score += noise;

  return score;
}

/* ─── Build sorted feed ──────────────────────────────────────────────────── */
export function buildFeed<T extends ReelLike>(
  reels: T[],
  username: string,
  sessionSalt: number,
): T[] {
  if (!username) {
    // Anonymous: pure deterministic order with slight shuffle
    return [...reels].sort((a, b) =>
      seededRnd(reels.indexOf(b), sessionSalt) - seededRnd(reels.indexOf(a), sessionSalt)
    );
  }

  const signals = loadSignals(username);

  // Score every reel
  const scored: ScoredItem[] = reels.map((reel, i) => ({
    index: i,
    score: scoreReel(reel, i, signals, sessionSalt),
  }));

  // Sort descending by score
  scored.sort((a, b) => b.score - a.score);

  // ── Interleave: every 5 "recommended" items, inject 1 fresh/random item ──
  // This prevents filter bubble — user always sees something unexpected.
  const recommended = scored.filter(s => !reels[s.index].locked || signals.unlockedPrices.length > 0);
  const discovery   = [...scored].sort(() => seededRnd(Math.random() * 9999, sessionSalt + 1) - 0.5);

  const blended: ScoredItem[] = [];
  let ri = 0, di = 0;
  while (ri < recommended.length || di < discovery.length) {
    // Add 4 recommended
    for (let k = 0; k < 4 && ri < recommended.length; k++, ri++) {
      blended.push(recommended[ri]);
    }
    // Add 1 discovery (might repeat — dedup below)
    if (di < discovery.length) {
      blended.push(discovery[di++]);
    }
  }

  // Dedup by index (keep first occurrence)
  const seen = new Set<number>();
  const deduped = blended.filter(s => {
    if (seen.has(s.index)) return false;
    seen.add(s.index);
    return true;
  });

  return deduped.map(s => reels[s.index]);
}

/* ─── Get signals (for debug / stats) ────────────────────────────────────── */
export function getSignals(username: string): AlgoSignals {
  return loadSignals(username);
}
