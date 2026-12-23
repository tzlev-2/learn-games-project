<script lang="ts">
	import { base } from '$app/paths';
  import { baseline } from '$lib/stores/assessment';
  import BaselineReport from './BaselineReport.svelte';
  import { assessmentText as t } from '$lib/services/language';
  import { teacherText } from "$lib/services/language";
  import { hasTeacher } from "$lib/services/teacher.svelte";
  import OfflinePanel from "$lib/components/OfflinePanel.svelte";
  import TeacherPanel from "../../_components/TeacherPanel.svelte";
  import { LearningPanel } from 'learning-kit';
	import { learning } from '$lib/stores/learning';
  import { onMount } from "svelte";
  import {
    SettingRow,
    Card,
    SegmentedControl,
    type GameSettingsScope,
  } from "learn-booster-kit";
  import { useGameSettingsSaveStatus } from "learn-booster-kit/ui/components/GameSettingsPage.svelte";
  import {
    settingsHandle,
    setSettings,
    resetSettings,
    gridCellCount,
  } from "$lib/stores/settings.svelte";
  import type {
    FindLetterSettings,
    GridSize,
  } from "$lib/stores/settings-schema";
  import { language } from "$lib/services/language";
  import ContentSettingsFields from "./ContentSettingsFields.svelte";

  let { scope }: { scope: GameSettingsScope } = $props();
  const reportSave = useGameSettingsSaveStatus();
  let effective = $state(settingsHandle.get());
  let general = $state(settingsHandle.getGeneral());
  let saveError = $state(false);
  const values = $derived(scope === "general" ? general : effective);
  const cells = $derived(gridCellCount(values.gridSize));
  const questions = $derived(
    values.questionsPerBoard === 0
      ? cells
      : Math.min(values.questionsPerBoard, cells),
  );
  const sizes: GridSize[] = ["2x3", "3x3", "3x4", "4x4"];
  const sizeOptions = sizes.map((value) => ({ value, label: value }));
  const boardRanges = $derived([
    {
      key: "questionsPerBoard",
      label: language.settingQuestionsPerBoard,
      hint: language.settingQuestionsPerBoardHint,
      min: 0,
      max: cells,
      step: 1,
      display:
        values.questionsPerBoard === 0
          ? language.allCellsLabel.replace("{n}", String(cells))
          : String(values.questionsPerBoard),
    },
    {
      key: "boardsPerSet",
      label: language.settingBoardsPerSet,
      hint: language.settingBoardsPerSetHint,
      min: 1,
      max: 10,
      step: 1,
      display: String(values.boardsPerSet),
    },
  ] as const);
  const cooldownRange = $derived({
    key: "cooldownMs" as const,
    label: language.settingCooldown,
    hint: language.settingCooldownHint,
    min: 0,
    max: 10000,
    step: 500,
    display: language.seconds(values.cooldownMs / 1000),
  });
  type RangeField = (typeof boardRanges)[number] | typeof cooldownRange;

  onMount(() =>
    settingsHandle.subscribe((next) => {
      effective = next;
      general = settingsHandle.getGeneral();
    }),
  );
  function update(patch: Partial<FindLetterSettings>) {
    saveError = reportSave(setSettings(patch, scope)).isErr();
  }
  function reset() {
    saveError = reportSave(resetSettings(scope)).isErr();
  }
</script>

{#snippet toggle(
  key:
    | "voiceEnabled"
    | "autoSpeakOnNewRound"
    | "avoidSimilar"
    | "boosterEnabled",
  label: string,
)}
  <label class="checkbox-target">
    <input
      type="checkbox"
      id={`find-letter-${key}`}
      aria-label={label}
      checked={values[key]}
      onchange={(event) => update({ [key]: event.currentTarget.checked })}
    />
  </label>
{/snippet}

{#snippet rangeRow(field: RangeField)}
  <SettingRow
    label={field.label}
    key={field.key}
    settings={settingsHandle}
    bare
    wide
  >
    {#snippet control()}
      <div class="range-row">
        <input
          type="range"
          id={`find-letter-${field.key}`}
          aria-label={field.label}
          aria-describedby={`find-letter-${field.key}-hint`}
          aria-valuetext={field.display}
          min={field.min}
          max={field.max}
          step={field.step}
          value={values[field.key]}
          onchange={(event) =>
            update({ [field.key]: event.currentTarget.valueAsNumber })}
        />
        <output for={`find-letter-${field.key}`}>{field.display}</output>
      </div>
      <p class="range-hint" id={`find-letter-${field.key}-hint`}>
        {field.hint}
      </p>
    {/snippet}
  </SettingRow>
{/snippet}

{#snippet toggleRow(
  key:
    | "voiceEnabled"
    | "autoSpeakOnNewRound"
    | "avoidSimilar"
    | "boosterEnabled",
  label: string,
  hint: string,
)}
  <SettingRow {label} description={hint} {key} settings={settingsHandle} bare>
    {#snippet control()}{@render toggle(key, label)}{/snippet}
  </SettingRow>
{/snippet}

<div class="fields">
  {#if hasTeacher}
    <Card>
      <h2 class="card-title">{teacherText.reporting}</h2>
      <p class="mb-3">{teacherText.separate}</p>
      <TeacherPanel />
    </Card>
    <Card><OfflinePanel /></Card>
  {/if}
  <Card>
    <h2 class="card-title">{t.title}</h2>
    <p>{t.local}</p>
    <LearningPanel tracker={baseline}>
      {#snippet eventDetails(events)}<BaselineReport {events} />{/snippet}
    </LearningPanel>
    {#if $baseline.history?.enabled}
      <a class="inline-block rounded-xl bg-teal-800 px-5 py-3 text-white font-bold" href={base+'/assessment'}>{t.open}</a>
    {/if}
  </Card>
  <LearningPanel tracker={learning} />
  <Card>
    <h2 class="card-title">{language.gameSettingsHeader}</h2>
    <div class="game-fields">
      <SettingRow
        label={language.settingGridSize}
        key="gridSize"
        settings={settingsHandle}
        bare
        wide
      >
        {#snippet control()}
          <SegmentedControl
            options={sizeOptions}
            value={values.gridSize}
            onchange={(gridSize) => update({ gridSize })}
            aria-label={language.settingGridSize}
            class="self-start"
          />
        {/snippet}
      </SettingRow>
      {#each boardRanges as field (field.key)}
        {@render rangeRow(field)}
      {/each}
      <p class="summary">
        {language.settingsSummary}: <bdi>{values.boardsPerSet * questions}</bdi>
        <span>(<bdi>{values.boardsPerSet} × {questions}</bdi>)</span>
      </p>
      {@render toggleRow(
        "voiceEnabled",
        language.settingVoiceEnabled,
        language.settingVoiceEnabledHint,
      )}
      {@render toggleRow(
        "autoSpeakOnNewRound",
        language.settingAutoSpeak,
        language.settingAutoSpeakHint,
      )}
      {@render toggleRow(
        "avoidSimilar",
        language.settingAvoidSimilar,
        language.settingAvoidSimilarHint,
      )}
      {@render rangeRow(cooldownRange)}
      {@render toggleRow(
        "boosterEnabled",
        language.settingBoosterEnabled,
        language.settingBoosterEnabledHint,
      )}
    </div>
  </Card>
  <ContentSettingsFields {values} onChange={update} />
  {#if saveError}<p role="alert">{language.saveError}</p>{/if}
  <button
    class="reset"
    type="button"
    aria-label={language.resetSettingsLabel}
    onclick={reset}>{language.resetSettings}</button
  >
</div>

<style>
  .fields {
    display: grid;
    gap: 1.25rem;
    min-width: 0;
  }
  .game-fields {
    display: grid;
    gap: 1rem;
  }
  .card-title {
    font-size: 1.25rem;
    font-weight: 800;
    color: #0f172a;
    margin: 0 0 1rem;
    padding-bottom: 0.5rem;
    border-bottom: 2px solid #fed7aa;
  }
  .game-fields :global(.setting-row strong) {
    font-size: 0.95rem;
    font-weight: 700;
    color: #334155;
  }
  .game-fields :global(.setting-row p) {
    font-size: 0.85rem;
    color: #64748b;
  }
  .game-fields :global(.setting-row:not(.wide)) {
    flex-direction: row-reverse;
    justify-content: flex-end;
    gap: 0.75rem;
  }
  .game-fields :global(.setting-row:not(.wide) strong) {
    font-size: 1rem;
    color: #0f172a;
  }
  .range-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .range-hint {
    margin: 0.5rem 0 0;
    font-size: 0.85rem;
    color: #64748b;
  }
  input {
    accent-color: #f97316;
    font: inherit;
  }
  input:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--theme-brand-primary);
    outline-offset: 2px;
  }
  input[type="range"] {
    min-width: 0;
    flex: 1;
    margin: 0;
  }
  output {
    min-width: 3rem;
    padding: 0.3rem 0.6rem;
    border-radius: 999px;
    background: #f1f5f9;
    color: #0f172a;
    font-weight: 800;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .checkbox-target {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    cursor: pointer;
  }
  input[type="checkbox"] {
    width: 22px;
    height: 22px;
    margin: 0;
    cursor: pointer;
  }
  .summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0.5rem 0 0;
    padding: 0.75rem 1rem;
    background: #fef3c7;
    border: 1px solid #fde68a;
    border-radius: 0.5rem;
    color: #92400e;
    font-weight: 700;
  }
  .summary > bdi {
    color: #b45309;
    font-size: 1.5rem;
    font-weight: 900;
  }
  .summary span {
    color: #92400e;
    font-size: 0.95rem;
    font-weight: 400;
  }
  .reset {
    justify-self: start;
    min-height: 44px;
    padding: 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--theme-panel-text);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  [role="alert"] {
    color: var(--theme-panel-text);
  }
</style>
