import { Capacitor } from '@capacitor/core';

export function isNativeAndroid(): boolean {
  return Capacitor.getPlatform() === 'android';
}

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

export interface NativeGoogleUser {
  idToken: string;
  accessToken?: string;
  email?: string;
  displayName?: string;
  avatarUrl?: string;
}

let _GoogleAuth: any = null;

async function getGoogleAuth(): Promise<any | null> {
  if (_GoogleAuth) return _GoogleAuth;
  if (!isNativePlatform()) return null;
  try {
    const mod = await import('@codetrix-studio/capacitor-google-auth');
    _GoogleAuth = mod.GoogleAuth;
    return _GoogleAuth;
  } catch {
    return null;
  }
}

export async function initGoogleAuth(): Promise<void> {
  const GA = await getGoogleAuth();
  if (!GA) return;
  try {
    await GA.initialize();
  } catch {
    /* already initialized */
  }
}

export async function nativeGoogleSignIn(): Promise<NativeGoogleUser> {
  const GA = await getGoogleAuth();
  if (!GA) {
    throw new Error('Native Google Sign-In bu platformda desteklenmiyor');
  }

  const result = await GA.signIn();

  const idToken =
    result?.authentication?.idToken ??
    result?.idToken ??
    null;

  const accessToken =
    result?.authentication?.accessToken ??
    result?.accessToken ??
    null;

  if (!idToken && !accessToken) {
    throw new Error('Google Sign-In token alınamadı');
  }

  return {
    idToken: idToken ?? '',
    accessToken: accessToken ?? undefined,
    email: result?.email ?? undefined,
    displayName: result?.name ?? result?.displayName ?? undefined,
    avatarUrl: result?.imageUrl ?? undefined,
  };
}

export async function nativeGoogleSignOut(): Promise<void> {
  const GA = await getGoogleAuth();
  if (!GA) return;
  try {
    await GA.signOut();
  } catch { /* ignore */ }
}
