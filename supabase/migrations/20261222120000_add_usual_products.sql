-- The product a household usually buys for an ingredient, at each supermarket.
create table public.usual_products (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  supermarket text not null default '',
  ingredient_key text not null,
  product_name text not null check (char_length(product_name) between 1 and 200),
  product_url text check (product_url ~ '^https://' and char_length(product_url) <= 2000),
  updated_at timestamptz not null default now(),
  unique (household_id, supermarket, ingredient_key)
);

alter table public.usual_products enable row level security;
revoke all on public.usual_products from anon;
grant select, insert, update, delete on public.usual_products to authenticated, service_role;

create policy "household can manage usual products"
  on public.usual_products for all to authenticated
  using (is_household_member(household_id))
  with check (is_household_member(household_id));
