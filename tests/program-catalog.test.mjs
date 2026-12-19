import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('src/data/program-catalog.json', root), 'utf8'));
const exerciseCatalog = JSON.parse(await readFile(new URL('src/data/exercises-bodyweight.json', root), 'utf8'));
const migration = await readFile(new URL('supabase/migrations/20261219000200_program_catalog.sql', root), 'utf8');
const exerciseDemo = await readFile(new URL('src/components/exercise-demo.tsx', root), 'utf8');

test('catalog defines one free plan and five premium plans', () => {
  assert.equal(catalog.programs.length, 6);
  assert.equal(catalog.programs.filter((program) => program.accessTier === 'free').length, 1);
  assert.equal(catalog.programs.filter((program) => program.accessTier === 'premium').length, 5);
  assert.equal(new Set(catalog.programs.map((program) => program.slug)).size, catalog.programs.length);
});

test('every program has 30 ordered days and the four scheduled recovery days', () => {
  const recoveryDays = [7, 14, 21, 28];
  for (const program of catalog.programs) {
    assert.equal(program.days.length, 30, `${program.title} should have 30 days`);
    assert.deepEqual(program.days.map((day) => day.dayNumber), Array.from({ length: 30 }, (_, index) => index + 1));
    for (const day of program.days) {
      assert.equal(day.isRestDay, recoveryDays.includes(day.dayNumber), `${program.title} day ${day.dayNumber} recovery flag`);
      assert.equal(day.phaseTitle, program.phases[Math.floor((day.dayNumber - 1) / 10)]);
      assert.equal(day.exercises.length, day.isRestDay ? 0 : 12);
    }
  }
});

test('every scheduled exercise exists in the bundled exercise catalog', () => {
  const availableSlugs = new Set(exerciseCatalog.exercises.map((exercise) => exercise.slug));
  for (const program of catalog.programs) {
    for (const slug of program.exercises) assert.ok(availableSlugs.has(slug), `${program.title} references unknown exercise ${slug}`);
    for (const day of program.days) {
      const sortOrders = day.exercises.map((exercise) => exercise.sortOrder);
      assert.deepEqual(sortOrders, day.exercises.map((_, index) => index + 1));
      for (const exercise of day.exercises) {
        assert.ok(availableSlugs.has(exercise.exerciseSlug), `${program.title} day ${day.dayNumber} references unknown exercise ${exercise.exerciseSlug}`);
        assert.ok(exercise.durationSeconds > 0);
        assert.ok(exercise.restSeconds >= 0);
        assert.ok(exercise.coachingNote.length > 0);
      }
    }
  }
});

test('the Supabase migration includes the generated catalog rows', () => {
  for (const program of catalog.programs) assert.ok(migration.includes(`'${program.slug}'`), `missing program ${program.slug}`);
  const assignmentRows = migration.match(/null::smallint/g) ?? [];
  assert.equal(assignmentRows.length, catalog.programs.reduce((total, program) => total + program.days.reduce((dayTotal, day) => dayTotal + day.exercises.length, 0), 0));
  assert.match(migration, /begin;/i);
  assert.match(migration, /commit;/i);
});

test('watermarked exercise media is restricted to development builds', () => {
  assert.match(exerciseDemo, /const previewEnabled = __DEV__ && Boolean\(exerciseSlug\)/);
  assert.match(exerciseDemo, /previewEnabled \? `\$\{PREVIEW_BASE_URL\}/);
  assert.match(exerciseDemo, /MOVEMENT CUES BELOW/);
});
