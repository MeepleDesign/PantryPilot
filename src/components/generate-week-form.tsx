"use client";

import { useState } from "react";
import { Sparkles, RefreshCw, X } from "lucide-react";
import { Spinner } from "@/components/spinner";
import { eatsAnything } from "@/lib/diet";
import { PROFILE_DIETS } from "@/lib/taxonomies";
import { MultiSelectChips } from "@/components/multi-select-chips";
import {
  previewWeekPlan,
  regenerateDayPick,
  confirmWeekPlan,
  type PlanProposal,
  type PreviewWeekResult,
  type ConfirmWeekResult,
} from "@/lib/actions/plan-generator";

export function GenerateWeekForm({
  dates,
  cuisineOptions,
  wellnessTagOptions,
  defaultDiet,
  defaultServings,
}: {
  dates: { date: string; label: string }[];
  cuisineOptions: string[];
  wellnessTagOptions: string[];
  defaultDiet: string;
  defaultServings: number;
}) {
  const [open, setOpen] = useState(false);
  const [diet, setDiet] = useState(defaultDiet || "Omnivore");
  const [servings, setServings] = useState(defaultServings);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [wellnessTags, setWellnessTags] = useState<string[]>([]);
  const [skipDates, setSkipDates] = useState<string[]>([]);
  const [specialDates, setSpecialDates] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [preview, setPreview] = useState<PreviewWeekResult | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [regenerating, setRegenerating] = useState<string | null>(null);
  // Recipes swapped away per day, so Swap keeps offering something new.
  const [rejected, setRejected] = useState<Record<string, string[]>>({});
  const [swapNote, setSwapNote] = useState<{ date: string; text: string } | null>(null);
  const [confirmResult, setConfirmResult] = useState<ConfirmWeekResult | null>(null);

  const filterCount = cuisines.length + wellnessTags.length;
  const labelByDate = new Map(dates.map((d) => [d.date, d.label]));

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  async function handlePreview() {
    setPending(true);
    setError(null);
    setConfirmResult(null);
    try {
      const res = await previewWeekPlan({
        dates: dates.map((d) => d.date),
        skipDates,
        diet,
        servings,
        specialDates,
        cuisines,
        wellnessTags,
      });
      setPreview(res);
      setRejected({});
      setSwapNote(null);
      setExcluded(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't generate a plan.");
    } finally {
      setPending(false);
    }
  }

  async function handleRegenerateDay(proposal: PlanProposal) {
    if (!preview) return;
    setRegenerating(proposal.date);
    setSwapNote(null);
    const rejectedRecipeIds = [...(rejected[proposal.date] ?? []), proposal.recipeId];
    try {
      const next = await regenerateDayPick({
        date: proposal.date,
        otherProposals: preview.proposals
          .filter((p) => p.date !== proposal.date && !excluded.has(p.date))
          .map(({ date, recipeId }) => ({ date, recipeId })),
        rejectedRecipeIds,
        diet,
        servings,
        specialDates,
        cuisines,
        wellnessTags,
      });
      if (!next) {
        setSwapNote({ date: proposal.date, text: "That's every recipe that fits. Try fewer filters." });
        // Start again from the top next time.
        setRejected((prev) => ({ ...prev, [proposal.date]: [] }));
      } else {
        setRejected((prev) => ({ ...prev, [proposal.date]: rejectedRecipeIds }));
        setPreview((prev) =>
          prev
            ? {
                ...prev,
                proposals: prev.proposals.map((p) => (p.date === proposal.date ? next : p)),
              }
            : prev,
        );
      }
    } catch {
      setSwapNote({ date: proposal.date, text: "Couldn't swap that. Please try again." });
    } finally {
      setRegenerating(null);
    }
  }

  async function handleConfirm() {
    if (!preview) return;
    setPending(true);
    setError(null);
    try {
      const toConfirm = preview.proposals.filter((p) => !excluded.has(p.date));
      const res = await confirmWeekPlan(
        toConfirm.map(({ date, recipeId }) => ({ date, recipeId })),
        servings,
      );
      setConfirmResult(res);
      setPreview(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the plan.");
    } finally {
      setPending(false);
    }
  }

  function handleDiscard() {
    setPreview(null);
    setExcluded(new Set());
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-5 flex w-full items-center justify-center gap-2 rounded-full bg-sun px-6 py-3.5 font-semibold text-sun-foreground transition-opacity hover:opacity-90 sm:w-auto"
      >
        <Sparkles className="h-4 w-4" />
        Plan my week for me
      </button>
    );
  }

  return (
    <div className="mb-6 rounded-3xl bg-sun-soft p-4 [--border:color-mix(in_oklab,var(--foreground)_25%,var(--sun-soft))] sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-1.5 font-semibold">
          <Sparkles className="h-4 w-4 text-brand" />
          Plan my week for me
        </p>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            handleDiscard();
          }}
          className="text-sm text-foreground/75 hover:text-foreground"
        >
          Close
        </button>
      </div>

      {!preview && (
        <>
          <p className="mb-4 text-sm text-foreground/75">
            Dinners for your empty days, using up what&apos;s in your pantry first. You can change
            anything before it&apos;s saved.
          </p>

          <div className="mb-4 grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium">
              Diet
              <select
                value={diet}
                onChange={(e) => setDiet(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-normal"
              >
                {[...new Set([...PROFILE_DIETS, diet])].map((d) => (
                  <option key={d} value={d}>
                    {d === "Omnivore" ? "Anything" : d}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Cooking for
              <select
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-normal"
              >
                {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? "1 person" : `${n} people`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <details className="mb-4">
            <summary className="w-fit cursor-pointer text-sm font-medium">
              More options
              {filterCount > 0 && ` (${filterCount} chosen)`}
            </summary>
            <div className="mt-3 space-y-3">
              {cuisineOptions.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-medium text-foreground/75">Cuisine</p>
                  <MultiSelectChips values={cuisines} onChange={setCuisines} options={cuisineOptions} placeholder="Add a cuisine" />
                </div>
              )}
              <div>
                <p className="mb-1 text-xs font-medium text-foreground/75">Preferences</p>
                <MultiSelectChips
                  values={wellnessTags}
                  onChange={setWellnessTags}
                  options={wellnessTagOptions}
                  placeholder="e.g. High protein, Quick"
                />
              </div>
            </div>
          </details>

          <div className="mb-4">
            <p className="mb-1 text-xs font-medium text-foreground/75">Days</p>
            <div className="divide-y divide-border rounded-lg bg-surface">
              {dates.map((d) => (
                <div key={d.date} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span>{d.label}</span>
                  <div className="flex gap-3 text-xs">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={skipDates.includes(d.date)}
                        onChange={() => toggle(skipDates, setSkipDates, d.date)}
                        className="h-3.5 w-3.5 accent-brand"
                      />
                      Skip
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={specialDates.includes(d.date)}
                        onChange={() => toggle(specialDates, setSpecialDates, d.date)}
                        className="h-3.5 w-3.5 accent-brand"
                      />
                      Make it special
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handlePreview}
            disabled={pending}
            className="flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
          >
            {pending && <Spinner className="h-4 w-4" />}
            {pending ? "Thinking…" : "Preview plan"}
          </button>
        </>
      )}

      {preview && (
        <>
          {preview.usedFallbackPool && (
            <p className="mb-2 text-xs text-warn">
              Nothing matched those cuisines or preferences, so these come from all the recipes that
              suit your diet.
            </p>
          )}
          {preview.proposals.length === 0 ? (
            preview.unfilledDates.length === 0 && (
              <p className="mb-3 text-sm text-foreground/75">
                Nothing to plan: every day already has a dinner or was skipped.
              </p>
            )
          ) : (
            <ul className="mb-4 divide-y divide-border rounded-xl bg-surface">
              {preview.proposals.map((p) => {
                const included = !excluded.has(p.date);
                return (
                  <li key={p.date} className="flex items-center gap-3 px-3 py-3">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={included}
                        onChange={() =>
                          setExcluded((prev) => {
                            const next = new Set(prev);
                            if (next.has(p.date)) next.delete(p.date);
                            else next.add(p.date);
                            return next;
                          })
                        }
                        className="mt-1 h-4 w-4 shrink-0 accent-brand"
                      />
                      <span className={`min-w-0 ${included ? "" : "opacity-50"}`}>
                        <span className="block text-xs text-muted">{labelByDate.get(p.date)}</span>
                        <span className="block font-semibold leading-snug">{p.recipeName}</span>
                        <span className="block text-sm text-brand-dark">{p.reason}</span>
                        {swapNote?.date === p.date && (
                          <span role="status" className="block text-sm text-warn">
                            {swapNote.text}
                          </span>
                        )}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRegenerateDay(p)}
                      disabled={regenerating !== null}
                      aria-label={`Swap ${p.recipeName}`}
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:bg-background disabled:cursor-wait disabled:opacity-60"
                    >
                      {regenerating === p.date ? (
                        <Spinner className="h-3.5 w-3.5" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Swap
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {preview.unfilledDates.length > 0 && (
            <p className="mb-3 text-sm">
              There are no {eatsAnything(diet) ? "" : `${diet.toLowerCase()} `}main recipes to choose
              from. Add one, or go back and choose a different diet.
            </p>
          )}

          <div className="flex items-center gap-2">
            {preview.proposals.length > 0 && (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={pending || excluded.size === preview.proposals.length}
                className="flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
              >
                {pending && <Spinner className="h-4 w-4" />}
                {pending ? "Saving…" : "Add to my planner"}
              </button>
            )}
            <button
              type="button"
              onClick={handleDiscard}
              disabled={pending}
              className="flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium hover:bg-surface"
            >
              <X className="h-4 w-4" />
              Back
            </button>
          </div>
        </>
      )}

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      {confirmResult && (
        <div className="mt-3 text-sm">
          {confirmResult.confirmed.length > 0 && (
            <p className="text-success">Saved {confirmResult.confirmed.length} {confirmResult.confirmed.length === 1 ? "dinner" : "dinners"} to the planner.</p>
          )}
          {confirmResult.conflicted.length > 0 && (
            <p className="text-muted">
              Skipped (already filled since preview): {confirmResult.conflicted.map((c) => labelByDate.get(c.date) ?? c.date).join(", ")}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
