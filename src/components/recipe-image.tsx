"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { RecipePlaceholder } from "@/components/recipe-placeholder";

type RecipeImageProps = Omit<ImageProps, "src" | "alt" | "onError"> & {
  src: string | null | undefined;
  name: string;
  placeholderSize?: "xs" | "sm" | "md";
};

export function RecipeImage({
  src,
  name,
  placeholderSize = "md",
  className,
  ...imageProps
}: RecipeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <RecipePlaceholder name={name} size={placeholderSize} className={className} />;
  }

  return (
    <Image
      src={src}
      alt={name}
      className={className}
      onError={() => setFailed(true)}
      // Only our own files go through the image optimiser.
      unoptimized={!src.startsWith("/")}
      {...imageProps}
    />
  );
}
