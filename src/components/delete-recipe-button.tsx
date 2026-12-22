"use client";

import { useTransition } from "react";
import { Spinner } from "@/components/spinner";
import { deleteRecipe } from "@/lib/actions/recipes";

export function DeleteRecipeButton({ recipeId }: { recipeId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm("Delete this recipe? This cannot be undone.")) return;
        startTransition(() => deleteRecipe(recipeId));
      }}
      className="flex items-center gap-1.5 font-medium text-danger disabled:cursor-wait disabled:opacity-60"
    >
      {pending && <Spinner className="h-3.5 w-3.5" />}
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
