import { getCurrentHousehold } from "@/lib/current-household";
import { getAccountHouseholds } from "@/lib/account-households";
import { createClient } from "@/lib/supabase/server";
import { DeleteAccount } from "@/components/delete-account";
import { ProfileSettingsForm } from "@/components/settings-forms";
import { AvatarUpload } from "@/components/avatar-upload";
import { initialsOf } from "@/lib/avatar-pictures";

export default async function ProfilePage() {
  const { profile, household } = await getCurrentHousehold();
  const households = await getAccountHouseholds(await createClient(), profile.user_id);
  const own = households.filter((h) => !h.shared);
  const shared = households.filter((h) => h.shared);
  const hasPaidPlan = (list: typeof households) =>
    list.some((h) => h.plan_status === "active" || h.plan_status === "past_due");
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

      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm">
        <h2 className="mb-3 font-medium">Delete account</h2>
        <DeleteAccount
          ownHouseholds={own.map((h) => h.name)}
          sharedHouseholds={shared.map((h) => h.name)}
          cancelsPlan={hasPaidPlan(own)}
          keepsPlan={hasPaidPlan(shared)}
        />
      </section>
    </div>
  );
}
