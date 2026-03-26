const BASE_URL = "https://pseudoviperous-marilee-unpermeable.ngrok-free.dev";

function getToken(): string | null {
  return localStorage.getItem("privora_token");
}

function setToken(token: string | null): void {
  if (token) localStorage.setItem("privora_token", token);
  else localStorage.removeItem("privora_token");
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data: any = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(text.slice(0, 200) || "Sunucudan geçersiz cevap geldi");
  }

  if (!res.ok) throw new Error(data.error || "Bir hata oluştu");
  return data as T;
}

export interface AuthUser {
  id: number;
  username: string;
  displayName: string | null;
  handle: string | null;
  bio: string | null;
  avatarUrl: string | null;
  profileComplete: boolean;
  isAdmin: boolean;
  coins: number;
}

export const api = {
  setToken,
  getToken,

  auth: {
    async register(username: string, password: string, email?: string) {
      const data = await req<{ token: string; user: AuthUser }>(
        "POST",
        "/api/auth/register",
        { username, password, email }
      );
      setToken(data.token);
      return data.user;
    },

    async login(username: string, password: string) {
      const data = await req<{ token: string; user: AuthUser }>(
        "POST",
        "/api/auth/login",
        { username, password }
      );
      setToken(data.token);
      return data.user;
    },

    async logout() {
      try {
        await req("POST", "/api/auth/logout");
      } catch {}
      setToken(null);
    },

    async me(): Promise<AuthUser | null> {
      try {
        const data = await req<{ user: AuthUser }>("GET", "/api/auth/me");
        return data.user;
      } catch {
        return null;
      }
    },

    async setupProfile(handle: string, displayName: string, bio?: string) {
      const data = await req<{ user: AuthUser }>(
        "POST",
        "/api/auth/setup-profile",
        { handle, displayName, bio }
      );
      return data.user;
    },
  },
};