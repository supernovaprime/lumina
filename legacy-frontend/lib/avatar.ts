import { cn } from "@/lib/utils";

export type AvatarStyle =
  | "adventurer"
  | "adventurer-neutral"
  | "avataaars"
  | "avataaars-neutral"
  | "big-ears"
  | "big-ears-neutral"
  | "big-smile"
  | "bottts"
  | "bottts-neutral"
  | "croodles"
  | "croodles-neutral"
  | "fun-emoji"
  | "icons"
  | "identicon"
  | "initials"
  | "lorelei"
  | "lorelei-neutral"
  | "micah"
  | "miniavs"
  | "notionists"
  | "notionists-neutral"
  | "open-peeps"
  | "personas"
  | "pixel-art"
  | "pixel-art-neutral"
  | "shapes"
  | "thumbs";

export interface DicebearOptions {
  style?: AvatarStyle;
  seed?: string;
  size?: number;
  backgroundColor?: string[];
  backgroundType?: "solid" | "gradientLinear" | "gradientRadial";
  backgroundRotation?: number;
  radius?: number;
  scale?: number;
  translateX?: number;
  translateY?: number;
}

const DICEBEAR_BASE_URL = "https://api.dicebear.com/9.x";

export function getDicebearAvatarUrl(
  seed: string,
  options: DicebearOptions = {}
): string {
  const {
    style = "adventurer",
    size = 128,
    backgroundColor,
    backgroundType = "gradientLinear",
    backgroundRotation = 45,
    radius = 50,
    scale = 100,
    translateX = 0,
    translateY = 0,
  } = options;

  const params = new URLSearchParams({
    seed,
    size: size.toString(),
    scale: scale.toString(),
    translateX: translateX.toString(),
    translateY: translateY.toString(),
  });

  if (backgroundColor?.length) {
    params.set("backgroundColor", backgroundColor.join(","));
    params.set("backgroundType", backgroundType);
    params.set("backgroundRotation", backgroundRotation.toString());
    params.set("radius", radius.toString());
  }

  return `${DICEBEAR_BASE_URL}/${style}/svg?${params.toString()}`;
}

export function getAdminAvatarUrl(email: string, size = 96): string {
  const seed = email.toLowerCase().trim();
  return getDicebearAvatarUrl(seed, {
    style: "adventurer",
    size,
  });
}

export function getInitialsFromEmail(email: string): string {
  const [local] = email.split("@");
  const parts = local.split(/[._-]+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return local.slice(0, 2).toUpperCase();
}

export interface AdminAvatarProps {
  email: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  fallbackToInitials?: boolean;
}

export function getAvatarSize(size: AdminAvatarProps["size"] = "md"): number {
  switch (size) {
    case "sm":
      return 32;
    case "md":
      return 40;
    case "lg":
      return 56;
    case "xl":
      return 96;
    default:
      return 40;
  }
}

export function getAvatarClassName(size: AdminAvatarProps["size"] = "md"): string {
  switch (size) {
    case "sm":
      return "size-8";
    case "md":
      return "size-10";
    case "lg":
      return "size-14";
    case "xl":
      return "size-24";
    default:
      return "size-10";
  }
}