export { cn } from "cn"

export function dicebearAvatarUrl(seed?: string | null): string {
  const value = seed?.trim() || "lumina-admin"
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(value)}&backgroundColor=eefaff,d8f4ff,b3e9fe&radius=50&size=96`
}
