import { getCurrentHousehold } from "@/lib/current-household";
import { ProfileSettingsForm } from "@/components/settings-forms";
import { AvatarUpload } from "@/components/avatar-upload";
import { initialsOf } from "@/lib/avatar-pictures";

export default async function ProfilePage() {
  const { profile, household } = await getCurrentHousehold();
  const name = profile.display_name ?? "You";

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div className="flex items-center gap-5">
        <AvatarUpload
          userId={profile.user_id}
          avatarUrl={profile.avatar_url}
          avatarPicture={profile.avatar_emoji}
          initials={initialsOf(name)}
        />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
          <p className="truncate text-sm text-muted">
            {name} · {household.name}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm">
        <ProfileSettingsForm profile={profile} />
      </section>
    </div>
  );
}
