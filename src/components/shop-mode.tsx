"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Beef,
  Check,
  ChevronLeft,
  Cookie,
  CookingPot,
  Croissant,
  CupSoda,
  ExternalLink,
  Milk,
  PartyPopper,
  Pencil,
  Salad,
  Share2,
  ShoppingBasket,
  Snowflake,
  Soup,
  SprayCan,
  Star,
  Wheat,
  X,
  type LucideIcon,
} from "lucide-react";
import { Spinner } from "@/components/spinner";
import { useToast } from "@/components/toast";
import {
  lookUpProductName,
  saveUsualProduct,
  toggleShoppingItem,
} from "@/lib/actions/shopping-list";
import { FOOD_ART } from "@/components/food-art";
import { aisleFor, groupByAisle, type Aisle } from "@/lib/aisles";
import { findAvatarPicture } from "@/lib/avatar-pictures";
import { formatMoney } from "@/lib/currency";
import { ingredientPicture } from "@/lib/ingredient-picture";
import { parsePastedLink } from "@/lib/product-link";
import { buildItemUrl, hasDirectSearch, type UsualProduct } from "@/lib/supermarket-links";
import type { Region, ShoppingListItem } from "@/lib/types";

type Usuals = Record<string, UsualProduct | null>;

const amount = (item: ShoppingListItem) => `${item.to_buy_qty} ${item.unit ?? ""}`.trim();

function listAsText(items: ShoppingListItem[], usuals: Usuals): string {
  const sections = groupByAisle(items).map(({ aisle, items: aisleItems }) =>
    [
      aisle,
      ...aisleItems.map((i) => {
        const usual = usuals[i.id];
        return `- ${i.ingredient_name}, ${amount(i)}${usual ? ` (${usual.name})` : ""}`;
      }),
    ].join("\n"),
  );
  return ["Shopping list", ...sections].join("\n\n");
}

/** Opens the share sheet on phones and tablets; copies the list elsewhere. */
export function ShareListButton({
  items,
  usuals,
}: {
  items: ShoppingListItem[];
  usuals: Usuals;
}) {
  const showToast = useToast();
  const remaining = items.filter((i) => !i.ticked);

  async function share() {
    const text = listAsText(remaining, usuals);
    if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "Shopping list", text });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        // Sharing isn't available after all, so copy instead.
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast("List copied. Paste it into a message or note.");
    } catch {
      showToast("Couldn't copy the list", "error");
    }
  }

  return (
    <button
      type="button"
      disabled={remaining.length === 0}
      onClick={share}
      className="flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface px-5 py-3 font-medium transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Share2 className="h-4 w-4" />
      Share
    </button>
  );
}

type Props = {
  items: ShoppingListItem[];
  supermarketName: string | null;
  prices: Record<string, { price: number } | null>;
  usuals: Usuals;
  canSaveUsual: boolean;
  region: Region;
};

/** Goes through the list one item at a time, in aisle order. */
export function ShopMode(props: Props) {
  const [queue, setQueue] = useState<ShoppingListItem[] | null>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const remaining = props.items.filter((i) => !i.ticked);

  return (
    <>
      <button
        ref={openButton}
        type="button"
        disabled={remaining.length === 0}
        // Fixed when opened, so items don't shift about as they are ticked off.
        onClick={() => setQueue(groupByAisle(remaining).flatMap((g) => g.items))}
        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-sun px-5 py-3.5 font-semibold text-sun-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ShoppingBasket className="h-5 w-5" />
        Shop my list
      </button>
      {queue && (
        <ShopScreen
          {...props}
          initialQueue={queue}
          onClose={() => {
            setQueue(null);
            openButton.current?.focus();
          }}
        />
      )}
    </>
  );
}

function ShopScreen({
  initialQueue,
  supermarketName,
  prices,
  usuals,
  canSaveUsual,
  region,
  onClose,
}: Props & { initialQueue: ShoppingListItem[]; onClose: () => void }) {
  const showToast = useToast();
  const [queue, setQueue] = useState(initialQueue);
  const [index, setIndex] = useState(0);
  const [got, setGot] = useState<ReadonlySet<string>>(new Set());
  const [, startSaving] = useTransition();
  const screen = useRef<HTMLDivElement>(null);
  // Saves run one after another so "Got it" then "Put back" can't cross over.
  const saves = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    screen.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const mark = (id: string, isGot: boolean) =>
    setGot((prev) => {
      const next = new Set(prev);
      if (isGot) next.add(id);
      else next.delete(id);
      return next;
    });

  function save(item: ShoppingListItem, isGot: boolean) {
    mark(item.id, isGot);
    const run = saves.current.then(async () => {
      try {
        await toggleShoppingItem(item.id, isGot);
      } catch {
        mark(item.id, !isGot);
        showToast(`Couldn't save ${item.ingredient_name}. Try it again.`, "error");
      }
    });
    saves.current = run;
    startSaving(() => run);
  }

  const item = queue[index];
  const skipped = queue.filter((i) => !got.has(i.id));
  const done = initialQueue.filter((i) => got.has(i.id)).length;

  return (
    <div
      ref={screen}
      role="dialog"
      aria-modal="true"
      aria-label="Shop my list"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="on-deep fixed inset-0 z-50 flex flex-col outline-none print:hidden"
    >
      <div className="p-4">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted hover:bg-surface hover:text-foreground"
          >
            <X className="h-4 w-4" />
            Exit
          </button>
          <span className="text-sm font-medium tabular-nums text-muted">
            {done} of {initialQueue.length} in the trolley
          </span>
        </div>
        <div className="mx-auto mt-3 h-2 max-w-xl overflow-hidden rounded-full bg-surface">
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-500"
            style={{ width: `${(done / initialQueue.length) * 100}%` }}
          />
        </div>
      </div>

      {item ? (
        <ItemStep
          key={item.id}
          item={item}
          isGot={got.has(item.id)}
          supermarketName={supermarketName}
          price={prices[item.id]?.price ?? null}
          usual={usuals[item.id] ?? null}
          canSaveUsual={canSaveUsual}
          region={region}
          onBack={index > 0 ? () => setIndex(index - 1) : null}
          onNext={() => setIndex(index + 1)}
          onGot={() => {
            save(item, true);
            setIndex(index + 1);
          }}
          onPutBack={() => save(item, false)}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6 text-center">
          <PartyPopper className="mb-4 h-12 w-12 text-brand" />
          <h2 className="text-3xl font-bold tracking-tight">
            {skipped.length === 0 ? "That's everything" : "That's the end of the list"}
          </h2>
          {skipped.length > 0 && (
            <>
              <p className="mt-2 text-muted">You skipped:</p>
              <ul className="mt-1 max-w-sm font-medium">
                {skipped.map((i) => (
                  <li key={i.id}>{i.ingredient_name}</li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {skipped.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQueue(skipped);
                  setIndex(0);
                }}
                className="rounded-full bg-surface px-6 py-3 font-semibold hover:opacity-90"
              >
                Go through skipped
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-brand px-6 py-3 font-semibold text-brand-foreground hover:bg-brand-dark"
            >
              Back to my list
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemStep({
  item,
  isGot,
  supermarketName,
  price,
  usual,
  canSaveUsual,
  region,
  onBack,
  onNext,
  onGot,
  onPutBack,
}: {
  item: ShoppingListItem;
  isGot: boolean;
  supermarketName: string | null;
  price: number | null;
  usual: UsualProduct | null;
  canSaveUsual: boolean;
  region: Region;
  onBack: (() => void) | null;
  onNext: () => void;
  onGot: () => void;
  onPutBack: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const findLabel = usual?.url
    ? "Open my usual"
    : hasDirectSearch(supermarketName)
      ? `Find on ${supermarketName}`
      : "Search online";

  return (
    <>
      <div className="flex flex-1 flex-col overflow-y-auto p-6">
        <div className="m-auto flex w-full max-w-md flex-col items-center text-center">
          <ItemPicture name={item.ingredient_name} />
          <p className="mt-5 text-muted">{aisleFor(item.ingredient_name)}</p>
          <h2 aria-live="polite" className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">
            {item.ingredient_name}
          </h2>
          <p className="mt-2 text-xl tabular-nums">
            {amount(item)}
            {price !== null && ` · est. ${formatMoney(Number(price), region)}`}
          </p>

          {usual && !editing && (
            <p className="mt-4 flex items-center gap-2 text-sm">
              <Star className="h-4 w-4 shrink-0 text-accent" />
              Usual: <span className="font-medium">{usual.name}</span>
            </p>
          )}

          <a
            href={buildItemUrl(supermarketName, item.ingredient_name, usual)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-4 py-3.5 font-semibold text-deep transition-opacity hover:opacity-90"
          >
            <ExternalLink className="h-5 w-5" />
            {findLabel}
          </a>

          {canSaveUsual &&
            (editing ? (
              <UsualProductForm item={item} usual={usual} onClose={() => setEditing(false)} />
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="mt-3 flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5" />
                {usual ? "Change my usual" : "Save my usual product"}
              </button>
            ))}
        </div>
      </div>

      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-xl gap-3">
          <button
            type="button"
            disabled={!onBack}
            onClick={() => onBack?.()}
            aria-label="Previous item"
            className="flex items-center justify-center rounded-full bg-surface px-5 py-4 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          {isGot ? (
            <>
              <button
                type="button"
                onClick={onPutBack}
                className="flex-1 rounded-full bg-surface py-4 font-semibold hover:opacity-90"
              >
                Put back
              </button>
              <button
                type="button"
                onClick={onNext}
                className="flex flex-[2] items-center justify-center gap-2 rounded-full bg-brand py-4 font-semibold text-brand-foreground hover:bg-brand-dark"
              >
                Next
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onNext}
                className="flex-1 rounded-full bg-surface py-4 font-semibold hover:opacity-90"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={onGot}
                className="flex flex-[2] items-center justify-center gap-2 rounded-full bg-brand py-4 font-semibold text-brand-foreground hover:bg-brand-dark"
              >
                <Check className="h-5 w-5" />
                Got it
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

const AISLE_ICONS: Record<Aisle, LucideIcon> = {
  "Fruit, veg & herbs": Salad,
  Bakery: Croissant,
  "Meat & fish": Beef,
  "Dairy, eggs & chilled": Milk,
  "Pasta, rice & pulses": Wheat,
  "Tins & jars": Soup,
  "Spices, oils & sauces": CookingPot,
  "Baking, nuts & snacks": Cookie,
  Drinks: CupSoda,
  Frozen: Snowflake,
  Household: SprayCan,
  "Everything else": ShoppingBasket,
};

/** A drawing of the food where we have one, otherwise its aisle's icon. */
function ItemPicture({ name }: { name: string }) {
  const picture = ingredientPicture(name);
  const Icon = AISLE_ICONS[aisleFor(name)];
  // Pale foods need the background they were drawn for.
  const background = findAvatarPicture(picture)?.background ?? "#ffe7a6";
  return (
    <span
      aria-hidden
      style={{ background }}
      className="flex h-36 w-36 shrink-0 items-center justify-center rounded-full text-[#17432d] sm:h-44 sm:w-44"
    >
      {picture ? (
        <svg viewBox="0 0 100 100" className="h-4/5 w-4/5">
          {FOOD_ART[picture]}
        </svg>
      ) : (
        <Icon className="h-2/5 w-2/5" strokeWidth={1.5} />
      )}
    </span>
  );
}

function UsualProductForm({
  item,
  usual,
  onClose,
}: {
  item: ShoppingListItem;
  usual: UsualProduct | null;
  onClose: () => void;
}) {
  const showToast = useToast();
  const [pending, startTransition] = useTransition();
  const [link, setLink] = useState(usual?.url ?? "");
  const [name, setName] = useState(usual?.name ?? "");
  // The name box appears once there is something to put in it, or on request.
  const [showName, setShowName] = useState(usual !== null);
  const [lookup, setLookup] = useState<"idle" | "looking" | "found" | "failed">("idle");
  const latestLink = useRef(link);
  // The name that came from a link, not typed: cleared if a new link has none.
  const linkedName = useRef(name);
  const nameInput = useRef<HTMLInputElement>(null);

  async function handleLink(text: string) {
    const pasted = parsePastedLink(text);
    // Keep half-typed text as it is; swap in the clean address once there is one.
    const next = pasted && text !== pasted.url && /\s/.test(text.trim()) ? pasted.url : text;
    setLink(next);
    latestLink.current = next;
    if (!pasted) return setLookup("idle");

    if (pasted.name) {
      setName(pasted.name);
      linkedName.current = pasted.name;
      setShowName(true);
      return setLookup("found");
    }
    // Wait for typing to stop, so each keystroke isn't a request.
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (latestLink.current !== next) return;
    setLookup("looking");
    const found = await lookUpProductName(pasted.url).catch(() => null);
    if (latestLink.current !== next) return;
    setShowName(true);
    if (found) setName(found);
    else {
      const previous = linkedName.current;
      setName((current) => (current === previous ? "" : current));
    }
    linkedName.current = found ?? "";
    setLookup(found ? "found" : "failed");
  }

  function store(productName: string, url: string) {
    startTransition(async () => {
      try {
        await saveUsualProduct({
          ingredient_name: item.ingredient_name,
          product_name: productName,
          product_url: url,
        });
        onClose();
      } catch {
        showToast("Couldn't save your usual product", "error");
      }
    });
  }

  const pastedUrl = parsePastedLink(link)?.url;
  const badLink = link.trim() !== "" && !pastedUrl;
  const field = "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!badLink) store(name, pastedUrl ?? "");
      }}
      className="mt-4 w-full space-y-3 rounded-xl border border-border p-4 text-left text-sm"
    >
      <label className="block font-medium">
        Paste the product link
        <input
          autoFocus
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          value={link}
          onChange={(e) => handleLink(e.target.value)}
          placeholder="From the shop's website or app"
          className={field}
        />
      </label>
      {badLink && <p className="text-muted">That doesn&apos;t look like a link yet.</p>}

      <p role="status" className={lookup === "looking" || lookup === "failed" ? "text-muted" : "sr-only"}>
        {lookup === "looking" && (
          <span className="flex items-center gap-2">
            <Spinner className="h-3.5 w-3.5" />
            Finding the name…
          </span>
        )}
        {lookup === "failed" && "This shop doesn't share the name, so please type it below."}
        {lookup === "found" && "Name filled in"}
      </p>

      {showName ? (
        <label className="block font-medium">
          Product name
          <input
            ref={nameInput}
            required
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Brand and size"
            className={field}
          />
        </label>
      ) : (
        <button
          type="button"
          onClick={() => {
            setShowName(true);
            setTimeout(() => nameInput.current?.focus());
          }}
          className="font-medium text-brand-dark underline underline-offset-2"
        >
          No link? Type the name
        </button>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={pending || badLink || !name.trim()}
          className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 font-medium text-brand-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending && <Spinner className="h-3.5 w-3.5" />}
          Save
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onClose}
          className="rounded-lg border border-border px-4 py-2 font-medium"
        >
          Cancel
        </button>
        {usual && (
          <button
            type="button"
            disabled={pending}
            onClick={() => store("", "")}
            className="ml-auto px-2 py-2 font-medium text-danger"
          >
            Forget it
          </button>
        )}
      </div>
    </form>
  );
}
