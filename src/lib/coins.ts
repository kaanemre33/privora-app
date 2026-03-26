// ─── Jeton (Coin) Sistemi ────────────────────────────────────────────────────
// Tüm veriler localStorage'da tutulur

const key = (username: string) => `privora_coins_${username}`;
const histKey = (username: string) => `privora_coin_history_${username}`;
const BONUS_FLAG = (username: string) => `privora_welcome_bonus_v4_${username}`;
const FIRST_PURCHASE_FLAG = (username: string) => `privora_first_purchase_${username}`;

/** Başlangıçta her kullanıcıya verilecek jeton */
export const WELCOME_BONUS = 400;

/** Her mesaj gönderiminde düşülen jeton */
export const MSG_COST = 20;

/** Günlük giriş ödülü */
export const DAILY_BONUS = 20;

export interface CoinTransaction {
  id: string;
  type: 'earn' | 'spend';
  amount: number;
  reason: string;
  ts: number;
}

export interface CoinStats {
  balance: number;
  totalEarned: number;
  totalSpent: number;
  msgSentCount: number;
}

/**
 * Kullanıcı ilk girişinde 400 jeton hoş geldin bonusu verir.
 * v4 flag'i ile önceki versiyonları sıfırlar.
 */
export function applyWelcomeBonus(username: string, isAdmin: boolean): void {
  if (!username || isAdmin) return;
  if (localStorage.getItem(BONUS_FLAG(username))) return;

  localStorage.removeItem(key(username));
  localStorage.removeItem(histKey(username));

  localStorage.setItem(key(username), String(WELCOME_BONUS));
  const firstTx: CoinTransaction = {
    id: `welcome_${Date.now()}`,
    type: 'earn',
    amount: WELCOME_BONUS,
    reason: `Başlangıç bonusu 🎁 ${WELCOME_BONUS} jeton hediye!`,
    ts: Date.now(),
  };
  localStorage.setItem(histKey(username), JSON.stringify([firstTx]));
  localStorage.setItem(BONUS_FLAG(username), '1');
}

export function getBalance(username: string): number {
  if (!username) return 0;
  const raw = localStorage.getItem(key(username));
  if (raw === null) {
    localStorage.setItem(key(username), '0');
    return 0;
  }
  return parseInt(raw, 10) || 0;
}

export function addCoins(username: string, amount: number, reason: string): number {
  const current = getBalance(username);
  const newBalance = current + amount;
  localStorage.setItem(key(username), String(newBalance));
  addTransaction(username, 'earn', amount, reason);
  return newBalance;
}

export function spendCoins(username: string, amount: number, reason: string): boolean {
  const current = getBalance(username);
  if (current < amount) return false;
  const newBalance = current - amount;
  localStorage.setItem(key(username), String(newBalance));
  addTransaction(username, 'spend', amount, reason);
  return true;
}

/** İlk satın alım bonusu: +%20 jeton */
export function isFirstPurchase(username: string): boolean {
  return !localStorage.getItem(FIRST_PURCHASE_FLAG(username));
}

export function markFirstPurchase(username: string): void {
  localStorage.setItem(FIRST_PURCHASE_FLAG(username), '1');
}

function addTransaction(username: string, type: 'earn' | 'spend', amount: number, reason: string) {
  const hist = getHistory(username);
  hist.unshift({ id: `${Date.now()}_${Math.random()}`, type, amount, reason, ts: Date.now() });
  localStorage.setItem(histKey(username), JSON.stringify(hist.slice(0, 100)));
}

export function getHistory(username: string): CoinTransaction[] {
  try {
    const raw = localStorage.getItem(histKey(username));
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function getCoinStats(username: string): CoinStats {
  const hist = getHistory(username);
  const balance = getBalance(username);
  const totalEarned = hist.filter(t => t.type === 'earn').reduce((s, t) => s + t.amount, 0);
  const totalSpent = hist.filter(t => t.type === 'spend').reduce((s, t) => s + t.amount, 0);
  const msgSentCount = hist.filter(t => t.type === 'spend' && t.reason.includes('mesaj')).length;
  return { balance, totalEarned, totalSpent, msgSentCount };
}

// ─── Jeton Paketleri (TL fiyatları) ─────────────────────────────────────────
export const COIN_PACKAGES = [
  { id: 'p100',   coins: 100,   bonus: 0,  price: 34.99,   label: 'Başlangıç',   tier: 'small', color: '#22c55e',  emoji: '🟢' },
  { id: 'p250',   coins: 250,   bonus: 0,  price: 69.99,   label: 'Ekonomik',    tier: 'small', color: '#22c55e',  emoji: '🟢' },
  { id: 'p500',   coins: 500,   bonus: 0,  price: 119.99,  label: 'Standart',    tier: 'small', color: '#22c55e',  emoji: '🟢' },
  { id: 'p1000',  coins: 1000,  bonus: 0,  price: 209.99,  label: 'Popüler',     tier: 'mid',   color: '#E91E8C',  emoji: '🔵', popular: true },
  { id: 'p2500',  coins: 2500,  bonus: 0,  price: 449.99,  label: 'Değerli',     tier: 'mid',   color: '#E91E8C',  emoji: '🔵' },
  { id: 'p5000',  coins: 5000,  bonus: 0,  price: 799.99,  label: 'Avantajlı',   tier: 'mid',   color: '#E91E8C',  emoji: '🔵' },
  { id: 'p10000', coins: 10000, bonus: 0,  price: 1399.99, label: 'Büyük Paket', tier: 'large', color: '#9B27AF',  emoji: '🟣' },
  { id: 'p25000', coins: 25000, bonus: 0,  price: 3149.99, label: 'Mega Paket',  tier: 'large', color: '#9B27AF',  emoji: '🟣' },
  { id: 'p50000', coins: 50000, bonus: 0,  price: 5599.99, label: 'VIP Ultra',   tier: 'ultra', color: '#f59e0b',  emoji: '⭐' },
] as const;

export const UNLOCK_COST = MSG_COST;
