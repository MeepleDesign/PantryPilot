import Image from "next/image";
import { FOOD_ART } from "@/components/food-art";
import { AVATAR_PICTURES, findAvatarPicture, type AvatarPictureId } from "@/lib/avatar-pictures";

export function AvatarPicture({ id, className }: { id: AvatarPictureId; className?: string }) {
  const picture = AVATAR_PICTURES.find((p) => p.id === id)!;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <rect width="100" height="100" fill={picture.background} />
      {FOOD_ART[id]}
    </svg>
  );
}

/** A person's photo, chosen picture or initials, filling a round frame. */
export function UserAvatar({
  photoUrl,
  picture,
  initials,
  className,
}: {
  photoUrl?: string | null;
  picture?: string | null;
  initials: string;
  /** Size and text size, e.g. "h-9 w-9 text-sm". */
  className: string;
}) {
  const chosen = findAvatarPicture(picture);
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand font-semibold text-brand-foreground ${className}`}
    >
      {photoUrl ? (
        <Image src={photoUrl} alt="" fill className="object-cover" unoptimized />
      ) : chosen ? (
        <AvatarPicture id={chosen.id} className="h-full w-full" />
      ) : (
        initials
      )}
    </span>
  );
}
