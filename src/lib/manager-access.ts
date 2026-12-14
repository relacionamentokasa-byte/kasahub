export const MANAGER_PANEL_EMAIL = "relacionamentokasa@gmail.com";

export function isManagerPanelUser(email?: string | null) {
  return (email || "").trim().toLowerCase() === MANAGER_PANEL_EMAIL;
}

export const MANAGER_PANEL_URL = "/gestao/gestor";

export function filterManagerNavItems<T extends { url: string }>(items: T[], email?: string | null): T[] {
  return items.filter((item) => item.url !== MANAGER_PANEL_URL || isManagerPanelUser(email));
}
