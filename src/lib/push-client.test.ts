import { describe, expect, it, vi } from "vitest";

vi.mock("./pwa-register", () => ({
  getReadyPWARegistration: vi.fn(),
}));

vi.mock("./push.functions", () => ({
  getVapidPublicKey: vi.fn(),
  removePushSubscription: vi.fn(),
  savePushSubscription: vi.fn(),
}));

import { urlBase64ToUint8Array } from "./push-client";

function encodeBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function validVapidKey(): Uint8Array {
  const bytes = new Uint8Array(65);
  bytes[0] = 4;
  for (let index = 1; index < bytes.length; index += 1) {
    bytes[index] = (index * 37) % 256;
  }
  return bytes;
}

describe("urlBase64ToUint8Array", () => {
  it("decodes a valid URL-safe VAPID public key", () => {
    const expected = validVapidKey();
    const encoded = encodeBase64(expected)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    expect(urlBase64ToUint8Array(encoded)).toEqual(expected);
  });

  it("accepts whitespace, quotes, and standard base64 padding", () => {
    const expected = validVapidKey();
    const encoded = encodeBase64(expected);

    expect(urlBase64ToUint8Array(` \n  "${encoded}"\t `)).toEqual(expected);
  });

  it("rejects invalid base64 characters", () => {
    expect(() => urlBase64ToUint8Array("not-valid!base64")).toThrow(
      "VAPID_PUBLIC_KEY inválida: a chave pública não está em base64 válido.",
    );
  });

  it("decodes without relying on the native atob function", () => {
    const expected = validVapidKey();
    const encoded = encodeBase64(expected)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    const atobSpy = vi.spyOn(globalThis, "atob").mockImplementation(() => {
      throw new Error("native atob must not be called");
    });

    try {
      expect(urlBase64ToUint8Array(encoded)).toEqual(expected);
    } finally {
      atobSpy.mockRestore();
    }
  });

  it("rejects base64 lengths that cannot be decoded", () => {
    expect(() => urlBase64ToUint8Array("abcde")).toThrow(
      "VAPID_PUBLIC_KEY inválida: a chave pública não está em base64 válido.",
    );
  });

  it("rejects payloads that are not uncompressed P-256 public keys", () => {
    const wrongLength = new Uint8Array(64);
    wrongLength[0] = 4;

    expect(() => urlBase64ToUint8Array(encodeBase64(wrongLength))).toThrow(
      "VAPID_PUBLIC_KEY inválida: esperada uma chave pública P-256 de 65 bytes.",
    );

    const wrongPrefix = validVapidKey();
    wrongPrefix[0] = 3;

    expect(() => urlBase64ToUint8Array(encodeBase64(wrongPrefix))).toThrow(
      "VAPID_PUBLIC_KEY inválida: esperada uma chave pública P-256 de 65 bytes.",
    );
  });
});
