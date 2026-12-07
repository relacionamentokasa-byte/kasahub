/**
 * Web Push (VAPID) client helpers.
 * Safe to import in the browser only.
 */
import { getReadyPWARegistration } from "@/lib/pwa-register";
import {
  getVapidPublicKey,
  removePushSubscription,
  savePushSubscription,
} from "@/lib/push.functions";

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const clean = base64String
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .replace(/\s+/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=+$/, "");

  if (!clean || !/^[A-Za-z0-9+/]*$/.test(clean) || clean.length % 4 === 1) {
    throw new Error("VAPID_PUBLIC_KEY inválida: a chave pública não está em base64 válido.");
  }

  const padding = "=".repeat((4 - (clean.length % 4)) % 4);

  let raw: string;
  try {
    raw = atob(clean + padding);
  } catch {
    throw new Error("VAPID_PUBLIC_KEY inválida: a chave pública não está em base64 válido.");
  }

  if (raw.length !== 65 || raw.charCodeAt(0) !== 4) {
    throw new Error("VAPID_PUBLIC_KEY inválida: esperada uma chave pública P-256 de 65 bytes.");
  }

  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

function bufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function subscriptionUsesApplicationServerKey(
  sub: PushSubscription,
  appServerKey: Uint8Array,
): boolean {
  const current = sub.options?.applicationServerKey;
  if (!current) return false;
  const bytes = new Uint8Array(current as ArrayBuffer);
  if (bytes.length !== appServerKey.length) return false;
  return bytes.every((value, index) => value === appServerKey[index]);
}

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  try {
    const reg = await getReadyPWARegistration();
    return reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToPush(): Promise<PushSubscription> {
  if (!isPushSupported()) throw new Error("Push não suportado neste navegador");

  let perm = Notification.permission;
  if (perm === "default") perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Permissão de notificações negada");

  const reg = await getReadyPWARegistration();

  const { publicKey } = await getVapidPublicKey();
  const appServerKey = urlBase64ToUint8Array(publicKey);
  const appServerKeyBuffer = new Uint8Array(appServerKey).buffer as ArrayBuffer;

  let sub = await reg.pushManager.getSubscription();
  if (sub && !subscriptionUsesApplicationServerKey(sub, appServerKey)) {
    const oldEndpoint = sub.endpoint;
    await sub.unsubscribe().catch(() => {});
    await removePushSubscription({ data: { endpoint: oldEndpoint } }).catch(() => {});
    sub = null;
  }

  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKeyBuffer,
    });
  }

  const json = sub.toJSON() as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };

  await savePushSubscription({
    data: {
      endpoint: json.endpoint ?? sub.endpoint,
      keys: {
        p256dh: json.keys?.p256dh ?? bufferToBase64(sub.getKey("p256dh")),
        auth: json.keys?.auth ?? bufferToBase64(sub.getKey("auth")),
      },
      userAgent: navigator.userAgent.slice(0, 512),
    },
  });

  return sub;
}

export async function unsubscribeFromPush(): Promise<void> {
  const sub = await getCurrentPushSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => {});
  await removePushSubscription({ data: { endpoint } });
}
