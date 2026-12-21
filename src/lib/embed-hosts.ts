// Same list as the server (schultask-backend src/courses/embed-hosts.ts). The server refuses other
// addresses when a block is saved. This check runs again before a frame is drawn.
export const EMBED_HOSTS = ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"];

export function isAllowedEmbedUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && EMBED_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}
