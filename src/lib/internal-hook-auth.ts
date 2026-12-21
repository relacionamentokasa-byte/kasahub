const INTERNAL_SECRET_HEADER = "x-kasa-hook-secret";

export function requireInternalHookSecret(request: Request): Response | null {
  const expected = process.env.PUSH_HOOK_SECRET;
  const received = request.headers.get(INTERNAL_SECRET_HEADER);

  if (!expected || !received || received !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }

  return null;
}
