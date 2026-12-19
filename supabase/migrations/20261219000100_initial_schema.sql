-- Home Workout initial Supabase schema.
-- Applied to the hosted project and recorded in migration history on 2026-12-19.

begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  gender text,
  birth_year smallint check (birth_year between 1900 and 2100),
  height_cm numeric(5, 2) check (height_cm > 0),
  current_weight_kg numeric(6, 2) check (current_weight_kg > 0),
  target_weight_kg numeric(6, 2) check (target_weight_kg > 0),
  fitness_goal text,
  fitness_level text,
  workouts_per_week smallint check (workouts_per_week between 0 and 7),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  language_code text not null default 'en',
  unit_system text not null default 'metric' check (unit_system in ('metric', 'imperial')),
  workout_mode text not null default 'time' check (workout_mode in ('time', 'reps')),
  rest_seconds integer not null default 20 check (rest_seconds between 0 and 600),
  preparation_seconds integer not null default 10 check (preparation_seconds between 0 and 600),
  voice_coaching_enabled boolean not null default true,
  autoplay_enabled boolean not null default true,
  vibration_enabled boolean not null default true,
  reminder_enabled boolean not null default false,
  reminder_days smallint[] not null default '{}',
  reminder_time time,
  timezone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reminder_days_valid check (
    reminder_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
  )
);

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  duration_days smallint not null default 30 check (duration_days between 1 and 365),
  access_tier text not null check (access_tier in ('free', 'premium')),
  allow_individual_purchase boolean not null default false,
  individual_price_etb numeric(12, 2),
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint individual_price_consistent check (
    (allow_individual_purchase and individual_price_etb is not null and individual_price_etb > 0)
    or (not allow_individual_purchase and individual_price_etb is null)
  ),
  constraint free_program_has_no_individual_price check (
    access_tier <> 'free' or not allow_individual_purchase
  )
);

create table public.program_phases (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  title text not null,
  sort_order smallint not null,
  unique (program_id, sort_order),
  unique (program_id, title)
);

create table public.program_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  phase_id uuid references public.program_phases (id) on delete set null,
  day_number smallint not null check (day_number between 1 and 365),
  title text,
  is_rest_day boolean not null default false,
  unique (program_id, day_number)
);

create table public.program_day_exercises (
  id uuid primary key default gen_random_uuid(),
  program_day_id uuid not null references public.program_days (id) on delete cascade,
  exercise_slug text not null,
  sort_order smallint not null,
  sets smallint check (sets > 0),
  repetitions smallint check (repetitions > 0),
  duration_seconds integer check (duration_seconds > 0),
  rest_seconds integer check (rest_seconds >= 0),
  coaching_note text,
  unique (program_day_id, sort_order)
);

create table public.user_program_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete restrict,
  current_day smallint not null default 1 check (current_day between 1 and 365),
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, program_id)
);

create table public.custom_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.custom_workout_exercises (
  id uuid primary key default gen_random_uuid(),
  custom_workout_id uuid not null references public.custom_workouts (id) on delete cascade,
  exercise_slug text not null,
  sort_order smallint not null,
  sets smallint check (sets > 0),
  repetitions smallint check (repetitions > 0),
  duration_seconds integer check (duration_seconds > 0),
  rest_seconds integer check (rest_seconds >= 0),
  unique (custom_workout_id, sort_order)
);

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  enrollment_id uuid references public.user_program_enrollments (id) on delete set null,
  program_day_id uuid references public.program_days (id) on delete set null,
  custom_workout_id uuid references public.custom_workouts (id) on delete set null,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_seconds integer check (duration_seconds >= 0),
  feeling text,
  notes text,
  created_at timestamptz not null default now(),
  constraint session_source_exclusive check (
    custom_workout_id is null or (enrollment_id is null and program_day_id is null)
  )
);

create table public.workout_session_exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_slug text not null,
  sort_order smallint not null,
  completed_sets smallint check (completed_sets >= 0),
  completed_repetitions smallint check (completed_repetitions >= 0),
  completed_duration_seconds integer check (completed_duration_seconds >= 0),
  skipped boolean not null default false,
  unique (session_id, sort_order)
);

create table public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  weight_kg numeric(6, 2) not null check (weight_kg > 0),
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Prices and purchase records are ETB-only. Stripe is recorded as the planned
-- provider, but checkout and payment verification are deliberately not
-- integrated here; trusted server code will create/verify billing records.
create table public.subscription_plans (
  code text primary key check (code in ('monthly', 'yearly', 'lifetime')),
  display_name text not null,
  amount_etb numeric(12, 2) not null check (amount_etb >= 0),
  trial_days smallint not null default 0 check (trial_days between 0 and 90),
  available_country_code text not null default 'ET' check (available_country_code = 'ET'),
  is_active boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_code text not null references public.subscription_plans (code) on delete restrict,
  status text not null check (status in ('pending', 'trialing', 'active', 'past_due', 'cancelled', 'expired')),
  provider text check (provider = 'stripe'),
  provider_subscription_id text,
  billing_country_code text not null default 'ET' check (billing_country_code = 'ET'),
  currency_code text not null default 'ETB' check (currency_code = 'ETB'),
  amount_etb numeric(12, 2) not null check (amount_etb >= 0),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);

create table public.program_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'refunded', 'cancelled')),
  provider text check (provider = 'stripe'),
  provider_payment_id text,
  billing_country_code text not null default 'ET' check (billing_country_code = 'ET'),
  currency_code text not null default 'ETB' check (currency_code = 'ETB'),
  amount_etb numeric(12, 2) not null check (amount_etb > 0),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (provider, provider_payment_id)
);

create or replace function public.can_access_program(p_program_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.programs p
    where p.id = p_program_id
      and p.is_published
      and (
        p.access_tier = 'free'
        or exists (
          select 1
          from public.subscriptions s
          where s.user_id = (select auth.uid())
            and s.status in ('trialing', 'active')
            and (s.current_period_end is null or s.current_period_end > now())
        )
        or exists (
          select 1
          from public.program_purchases pp
          where pp.user_id = (select auth.uid())
            and pp.program_id = p.id
            and pp.status = 'paid'
        )
      )
  );
$$;

revoke all on function public.can_access_program(uuid) from public;
grant execute on function public.can_access_program(uuid) to anon, authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

create trigger programs_set_updated_at
before update on public.programs
for each row execute function public.set_updated_at();

create trigger user_program_enrollments_set_updated_at
before update on public.user_program_enrollments
for each row execute function public.set_updated_at();

create trigger custom_workouts_set_updated_at
before update on public.custom_workouts
for each row execute function public.set_updated_at();

create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.programs enable row level security;
alter table public.program_phases enable row level security;
alter table public.program_days enable row level security;
alter table public.program_day_exercises enable row level security;
alter table public.user_program_enrollments enable row level security;
alter table public.custom_workouts enable row level security;
alter table public.custom_workout_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.workout_session_exercises enable row level security;
alter table public.weight_logs enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.program_purchases enable row level security;

create policy "Users can read their profile"
on public.profiles for select to authenticated
using ((select auth.uid()) = id);
create policy "Users can create their profile"
on public.profiles for insert to authenticated
with check ((select auth.uid()) = id);
create policy "Users can update their profile"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Users manage their preferences"
on public.user_preferences for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Published programs are listed"
on public.programs for select to anon, authenticated
using (is_published);

create policy "Accessible program phases are readable"
on public.program_phases for select to anon, authenticated
using (public.can_access_program(program_id));
create policy "Accessible program days are readable"
on public.program_days for select to anon, authenticated
using (public.can_access_program(program_id));
create policy "Accessible day exercises are readable"
on public.program_day_exercises for select to anon, authenticated
using (
  exists (
    select 1
    from public.program_days d
    where d.id = program_day_id
      and public.can_access_program(d.program_id)
  )
);

create policy "Users read their program enrollments"
on public.user_program_enrollments for select to authenticated
using ((select auth.uid()) = user_id);
create policy "Users enroll in accessible programs"
on public.user_program_enrollments for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and public.can_access_program(program_id)
);
create policy "Users update their program enrollments"
on public.user_program_enrollments for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their custom workouts"
on public.custom_workouts for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Users manage exercises in their custom workouts"
on public.custom_workout_exercises for all to authenticated
using (
  exists (
    select 1 from public.custom_workouts w
    where w.id = custom_workout_id and w.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.custom_workouts w
    where w.id = custom_workout_id and w.user_id = (select auth.uid())
  )
);

create policy "Users manage their workout sessions"
on public.workout_sessions for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Users manage exercises in their sessions"
on public.workout_session_exercises for all to authenticated
using (
  exists (
    select 1 from public.workout_sessions s
    where s.id = session_id and s.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.workout_sessions s
    where s.id = session_id and s.user_id = (select auth.uid())
  )
);

create policy "Users manage their weight logs"
on public.weight_logs for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Active ETB subscription plans are readable"
on public.subscription_plans for select to authenticated
using (is_active and available_country_code = 'ET');

create policy "Users can read their subscriptions"
on public.subscriptions for select to authenticated
using ((select auth.uid()) = user_id);
create policy "Users can read their package purchases"
on public.program_purchases for select to authenticated
using ((select auth.uid()) = user_id);

-- Explicit API permissions complement RLS. Billing status writes are reserved
-- for trusted server-side code using the service role.
revoke all on public.profiles, public.user_preferences, public.programs,
  public.program_phases, public.program_days, public.program_day_exercises,
  public.user_program_enrollments, public.custom_workouts,
  public.custom_workout_exercises, public.workout_sessions,
  public.workout_session_exercises, public.weight_logs,
  public.subscription_plans, public.subscriptions, public.program_purchases
from anon, authenticated;

grant select on public.programs, public.program_phases, public.program_days,
  public.program_day_exercises to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update on public.user_program_enrollments to authenticated;
grant select, insert, update, delete on public.custom_workouts,
  public.custom_workout_exercises, public.workout_sessions,
  public.workout_session_exercises, public.weight_logs to authenticated;
grant select on public.subscription_plans, public.subscriptions,
  public.program_purchases to authenticated;

create index programs_published_order_idx
  on public.programs (sort_order, slug) where is_published;
create index program_days_program_day_idx
  on public.program_days (program_id, day_number);
create index program_day_exercises_day_order_idx
  on public.program_day_exercises (program_day_id, sort_order);
create index user_program_enrollments_user_status_idx
  on public.user_program_enrollments (user_id, status);
create index workout_sessions_user_started_idx
  on public.workout_sessions (user_id, started_at desc);
create index weight_logs_user_recorded_idx
  on public.weight_logs (user_id, recorded_at desc);
create index subscriptions_user_status_idx
  on public.subscriptions (user_id, status);
create index program_purchases_user_program_status_idx
  on public.program_purchases (user_id, program_id, status);

commit;
