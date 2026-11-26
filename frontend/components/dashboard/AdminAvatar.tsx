"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  getAdminAvatarUrl,
  getAvatarClassName,
  getAvatarSize,
  getInitialsFromEmail,
  type AdminAvatarProps,
} from "@/lib/avatar";

export function AdminAvatar({
  email,
  size = "md",
  className,
  fallbackToInitials = true,
}: AdminAvatarProps) {
  const [imageError, setImageError] = useState(false);

  const avatarUrl = getAdminAvatarUrl(email, getAvatarSize(size));
  const initials = getInitialsFromEmail(email);
  const sizeClass = getAvatarClassName(size);

  if (fallbackToInitials && imageError) {
    return (
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full font-semibold text-foreground",
          sizeClass,
          className
        )}
        aria-label="Admin avatar"
      >
        {initials}
      </span>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt="Admin avatar"
      loading="eager"
      onError={() => setImageError(true)}
      className={cn(
        "shrink-0 rounded-full transition-transform duration-200 hover:scale-[1.02]",
        sizeClass,
        className
      )}
      style={{ objectFit: "cover" }}
    />
  );
}