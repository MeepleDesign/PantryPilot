"use client";

import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { AvatarPicture, UserAvatar } from "@/components/avatar-picture";
import { Spinner } from "@/components/spinner";
import { useToast } from "@/components/toast";
import { updateAvatarPhoto, updateAvatarPicture } from "@/lib/actions/settings";
import { AVATAR_PICTURES, type AvatarPictureId } from "@/lib/avatar-pictures";
import { createClient } from "@/lib/supabase/client";

const MAX_SIZE_MB = 5;

export function AvatarUpload({
  userId,
  avatarUrl,
  avatarPicture,
  initials,
}: {
  userId: string;
  avatarUrl: string | null;
  avatarPicture: string | null;
  initials: string;
}) {
  const [url, setUrl] = useState(avatarUrl);
  const [picture, setPicture] = useState(avatarPicture);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const showToast = useToast();

  /** Runs a change, then closes. Problems show in the dialog, which covers toasts. */
  async function change(save: () => Promise<{ url: string | null; picture: string | null }>) {
    setPending(true);
    setError(null);
    try {
      const next = await save();
      setUrl(next.url);
      setPicture(next.picture);
      dialog.current?.close();
      showToast("Profile picture updated");
    } catch {
      setError("Couldn't save that. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  function handleFile(file: File | undefined) {
    if (fileInput.current) fileInput.current.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return setError(`That photo is too large. Choose one under ${MAX_SIZE_MB}MB.`);
    }
    void change(async () => {
      const bucket = createClient().storage.from("avatars");
      const path = `${userId}/${crypto.randomUUID()}.${file.name.split(".").pop() ?? "jpg"}`;
      const { error: uploadError } = await bucket.upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { publicUrl } = bucket.getPublicUrl(path).data;
      await updateAvatarPhoto(publicUrl);
      return { url: publicUrl, picture: null };
    });
  }

  const pick = (id: AvatarPictureId | null) =>
    change(async () => {
      await updateAvatarPicture(id);
      return { url: null, picture: id };
    });

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          dialog.current?.showModal();
        }}
        className="group flex shrink-0 flex-col items-center gap-2 text-sm font-medium text-brand-dark"
      >
        <UserAvatar
          photoUrl={url}
          picture={picture}
          initials={initials}
          className="h-24 w-24 text-3xl shadow-sm transition-transform group-hover:scale-105"
        />
        Change picture
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="avatar-dialog-title"
        onClick={(e) => {
          if (e.target === e.currentTarget && !pending) dialog.current?.close();
        }}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="avatar-dialog-title" className="text-lg font-semibold">
              Choose your picture
            </h2>
            <button
              type="button"
              disabled={pending}
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="-m-2 rounded-lg p-2 text-muted hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {AVATAR_PICTURES.map((p) => {
              const selected = !url && picture === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={pending}
                  onClick={() => pick(p.id)}
                  aria-label={p.label}
                  aria-pressed={selected}
                  title={p.label}
                  className={`aspect-square overflow-hidden rounded-full ring-offset-2 ring-offset-surface transition-transform hover:scale-105 disabled:cursor-wait disabled:opacity-60 ${
                    selected ? "ring-[3px] ring-brand" : ""
                  }`}
                >
                  <AvatarPicture id={p.id} className="h-full w-full" />
                </button>
              );
            })}
          </div>

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => fileInput.current?.click()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-3 py-3 text-sm font-medium text-brand-foreground hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
              Upload a photo
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => pick(null)}
              className="flex-1 rounded-xl border border-border px-3 py-3 text-sm font-medium hover:bg-background disabled:cursor-wait disabled:opacity-60"
            >
              Use my initials
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
