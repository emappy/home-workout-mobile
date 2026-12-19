import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const exerciseSourcePath = resolve(root, 'src/data/exercises-bodyweight.json');
const catalogOutputPath = resolve(root, 'src/data/program-catalog.json');
const migrationOutputPath = resolve(root, 'supabase/migrations/20261219000200_program_catalog.sql');

const exerciseSource = JSON.parse(await readFile(exerciseSourcePath, 'utf8'));
const exerciseBySlug = new Map(exerciseSource.exercises.map((exercise) => [exercise.slug, exercise]));

const programs = [
  {
    slug: 'full-body-reset',
    title: 'Full Body Reset',
    description: 'A balanced, no-equipment routine for building a steady home-workout habit.',
    accessTier: 'free',
    phases: ['Foundation', 'Build', 'Finish Strong'],
    exercises: ['arm-circles-front-back', 'cat-camel', 'bodyweight-squat', 'bodyweight-knee-push-ups', 'bodyweight-reverse-lunge', 'glute-bridge', 'mountain-climber', 'front-plank', 'bicycle-crunches', 'bird-dog', 'dead-bug', 'jumping-jack', 'bodyweight-deadlift', 'squat-to-calf-raise'],
  },
  {
    slug: 'abs-core-sculpt',
    title: 'Abs & Core Sculpt',
    description: 'Build core control with bracing, rotation, and gradual trunk-strength work.',
    accessTier: 'premium',
    phases: ['Core Ignition', 'Oblique Burn', 'Full Shred'],
    exercises: ['dead-bug', 'front-plank', 'elbow-side-plank', 'bicycle-crunches', 'bodyweight-russian-twist', 'reverse-crunch', 'crunches', 'sit-up', 'v-up', 'mountain-climber', 'bird-dog', 'hollow-body-hold', 'cat-camel', 'quadruped-thoracic-rotation'],
  },
  {
    slug: 'weight-loss-burn',
    title: 'Weight Loss Burn',
    description: 'Combine low-equipment cardio intervals with simple full-body strength movements.',
    accessTier: 'premium',
    phases: ['Move More', 'Metabolic Build', 'Peak Burn'],
    exercises: ['jumping-jack', 'bodyweight-squat', 'mountain-climber', 'high-knees-running', 'burpee', 'bear-crawl', 'squat-thrusts', 'skater-bound', 'bodyweight-reverse-lunge', 'bodyweight-alternating-lateral-lunge', 'squat-to-calf-raise', 'bodyweight-knee-push-ups', 'bodyweight-deadlift', 'bird-dog'],
  },
  {
    slug: 'build-muscle',
    title: 'Build Muscle',
    description: 'Progress bodyweight strength through controlled lower-body, pushing, and core work.',
    accessTier: 'premium',
    phases: ['Strength Base', 'Progressive Build', 'Power Finish'],
    exercises: ['bodyweight-squat', 'bodyweight-reverse-lunge', 'glute-bridge', 'single-leg-glute-bridge', 'bodyweight-knee-push-ups', 'diamond-push-ups', 'pike-push-up', 'bodyweight-deadlift', 'good-mornings', 'front-plank', 'bird-dog', 'bear-crawl', 'squat-to-calf-raise', 'bodyweight-alternating-lateral-lunge'],
  },
  {
    slug: 'upper-body-strength',
    title: 'Upper Body Strength',
    description: 'Develop pushing strength and shoulder control with scalable bodyweight movements.',
    accessTier: 'premium',
    phases: ['Push & Pull', 'Strength Builder', 'Upper Body Peak'],
    exercises: ['bodyweight-knee-push-ups', 'diamond-push-ups', 'pike-push-up', 'arm-circles-front-back', 'bear-crawl', 'front-plank', 'bird-dog', 'quadruped-thoracic-rotation', 'push-up', 'push-up-plus', 'wide-push-up', 'wide-push-ups', 'shadow-boxing', 'hand-plank'],
  },
  {
    slug: 'lower-body-power',
    title: 'Lower Body Power',
    description: 'Build leg and hip strength with squats, lunges, hinges, and controlled balance work.',
    accessTier: 'premium',
    phases: ['Glute Activation', 'Leg Strength', 'Power & Endurance'],
    exercises: ['bodyweight-squat', 'bodyweight-reverse-lunge', 'bodyweight-alternating-lateral-lunge', 'bodyweight-deadlift', 'glute-bridge', 'single-leg-glute-bridge', 'squat-to-calf-raise', 'good-mornings', 'bodyweight-squat-to-stand', 'fire-hydrants', 'frog-pump', 'forward-lunge', 'heel-and-toe-walks', '90-90-hip-switches'],
  },
];

const restDays = new Set([7, 14, 21, 28]);
const phaseForDay = (dayNumber) => Math.min(2, Math.floor((dayNumber - 1) / 10));
const sql = [];
const sqlEscape = (value) => String(value).replaceAll("'", "''");

for (const program of programs) {
  for (const slug of program.exercises) {
    if (!exerciseBySlug.has(slug)) throw new Error(`Unknown exercise slug "${slug}" in ${program.slug}`);
  }
  program.days = Array.from({ length: 30 }, (_, index) => {
    const dayNumber = index + 1;
    const phaseIndex = phaseForDay(dayNumber);
    const phaseTitle = program.phases[phaseIndex];
    if (restDays.has(dayNumber)) {
      return { dayNumber, phaseIndex: phaseIndex + 1, phaseTitle, title: 'Recovery & mobility', isRestDay: true, exercises: [] };
    }
    const durationSeconds = [35, 40, 45][phaseIndex];
    const restSeconds = [30, 25, 20][phaseIndex];
    const start = (dayNumber - 1) % program.exercises.length;
    const slugs = Array.from({ length: 12 }, (_, exerciseIndex) => program.exercises[(start + exerciseIndex) % program.exercises.length]);
    return {
      dayNumber,
      phaseIndex: phaseIndex + 1,
      phaseTitle,
      title: `${phaseTitle} · Day ${dayNumber}`,
      isRestDay: false,
      exercises: slugs.map((exerciseSlug, exerciseIndex) => {
        const sourceExercise = exerciseBySlug.get(exerciseSlug);
        const patterns = sourceExercise.movementPattern ?? [];
        let coachingNote = 'Move at a controlled pace and stay within a comfortable range.';
        if (patterns.some((pattern) => ['Cardio', 'Plyometric'].includes(pattern))) coachingNote = 'Choose a pace you can control. Step instead of jumping if you need a lower-impact option.';
        else if (patterns.some((pattern) => ['Squat', 'Lunge'].includes(pattern))) coachingNote = 'Keep your feet steady, knees tracking comfortably, and use a range you can control.';
        else if (patterns.includes('Hinge')) coachingNote = 'Keep your back neutral and move from your hips.';
        else if (patterns.some((pattern) => ['Core', 'Rotation'].includes(pattern))) coachingNote = 'Breathe steadily, brace gently, and avoid pulling on your neck.';
        else if (patterns.some((pattern) => ['Push', 'Pull'].includes(pattern))) coachingNote = 'Keep your body aligned and move only through a range you can control.';
        else if (patterns.some((pattern) => ['Mobility', 'Stretch'].includes(pattern))) coachingNote = 'Move slowly and stop at a comfortable range.';
        return {
          exerciseSlug,
          sortOrder: exerciseIndex + 1,
          sets: 1,
          repetitions: null,
          durationSeconds,
          restSeconds,
          coachingNote,
        };
      }),
    };
  });
}

const appCatalog = {
  source: exerciseSource.source,
  sourceCommit: exerciseSource.sourceCommit,
  license: exerciseSource.license,
  schedule: '30 calendar days; recovery days are 7, 14, 21, and 28',
  programs,
};
await writeFile(catalogOutputPath, `${JSON.stringify(appCatalog, null, 2)}\n`, 'utf8');

sql.push('-- Generated from src/data/program-catalog.json by scripts/generate-program-catalog.mjs.');
sql.push('-- Exercise metadata source and attribution are recorded in src/data/ATTRIBUTION.md.');
sql.push('begin;');
sql.push(`insert into public.programs (slug, title, description, duration_days, access_tier, is_published, sort_order)
values
${programs.map((program, index) => `  ('${sqlEscape(program.slug)}', '${sqlEscape(program.title)}', '${sqlEscape(program.description)}', 30, '${program.accessTier}', true, ${index})`).join(',\n')}
on conflict (slug) do update set
  title = excluded.title,
  description = excluded.description,
  duration_days = excluded.duration_days,
  access_tier = excluded.access_tier,
  is_published = excluded.is_published,
  sort_order = excluded.sort_order,
  updated_at = now();`);

const phaseRows = programs.flatMap((program) => program.phases.map((title, index) => `  ('${sqlEscape(program.slug)}', '${sqlEscape(title)}', ${index + 1})`));
sql.push(`insert into public.program_phases (program_id, title, sort_order)
select p.id, v.title, v.sort_order
from (values
${phaseRows.join(',\n')}
) as v(program_slug, title, sort_order)
join public.programs p on p.slug = v.program_slug
on conflict (program_id, sort_order) do update set title = excluded.title;`);

const dayRows = programs.flatMap((program) => program.days.map((day) => `  ('${sqlEscape(program.slug)}', ${day.dayNumber}, ${day.phaseIndex}, '${sqlEscape(day.title)}', ${day.isRestDay})`));
sql.push(`insert into public.program_days (program_id, phase_id, day_number, title, is_rest_day)
select p.id, ph.id, v.day_number, v.title, v.is_rest_day
from (values
${dayRows.join(',\n')}
) as v(program_slug, day_number, phase_order, title, is_rest_day)
join public.programs p on p.slug = v.program_slug
join public.program_phases ph on ph.program_id = p.id and ph.sort_order = v.phase_order
on conflict (program_id, day_number) do update set
  phase_id = excluded.phase_id,
  title = excluded.title,
  is_rest_day = excluded.is_rest_day;`);

sql.push(`delete from public.program_day_exercises e
using public.program_days d, public.programs p
where e.program_day_id = d.id
  and d.program_id = p.id
  and p.slug in (${programs.map((program) => `'${sqlEscape(program.slug)}'`).join(', ')});`);

const exerciseRows = programs.flatMap((program) => program.days.flatMap((day) => day.exercises.map((exercise) => {
  const note = sqlEscape(exercise.coachingNote);
  return `  ('${sqlEscape(program.slug)}', ${day.dayNumber}, ${exercise.sortOrder}, '${sqlEscape(exercise.exerciseSlug)}', ${exercise.sets}, null::smallint, ${exercise.durationSeconds}, ${exercise.restSeconds}, '${note}')`;
})));
if (exerciseRows.length) {
  sql.push(`insert into public.program_day_exercises (program_day_id, exercise_slug, sort_order, sets, repetitions, duration_seconds, rest_seconds, coaching_note)
select d.id, v.exercise_slug, v.sort_order, v.sets, v.repetitions, v.duration_seconds, v.rest_seconds, v.coaching_note
from (values
${exerciseRows.join(',\n')}
) as v(program_slug, day_number, sort_order, exercise_slug, sets, repetitions, duration_seconds, rest_seconds, coaching_note)
join public.programs p on p.slug = v.program_slug
join public.program_days d on d.program_id = p.id and d.day_number = v.day_number
on conflict (program_day_id, sort_order) do update set
  exercise_slug = excluded.exercise_slug,
  sets = excluded.sets,
  repetitions = excluded.repetitions,
  duration_seconds = excluded.duration_seconds,
  rest_seconds = excluded.rest_seconds,
  coaching_note = excluded.coaching_note;`);
}
sql.push('commit;');
await writeFile(migrationOutputPath, `${sql.join('\n\n')}\n`, 'utf8');
console.log(`Generated ${programs.length} programs, ${programs.length * 30} days, ${exerciseRows.length} exercise assignments.`);
