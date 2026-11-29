<script lang="ts">
  import { slide } from "svelte/transition";
  import { onMount } from "svelte";
  import { SettingRow, Card, SegmentedControl, type GameSettingsScope } from "learn-booster-kit";
  import { useGameSettingsSaveStatus } from "learn-booster-kit/ui/components/GameSettingsPage.svelte";
  import { settingsHandle } from "$lib/stores/settings.svelte";
  import { DEFAULT_SETTINGS, type TeacherSettings } from "$lib/stores/settings-schema";
  import { language } from "$lib/services/language";

  let { scope }: { scope: GameSettingsScope } = $props();
  const reportSave = useGameSettingsSaveStatus();
  const CHOICES_OPTIONS = [{ value: "2", label: "2" }, { value: "3", label: "3" }] as const;
  let effective = $state.raw(settingsHandle.get());
  let general = $state.raw(settingsHandle.getGeneral());
  let saveError = $state("");
  const values = $derived(scope === "general" ? general : effective);
  onMount(() => settingsHandle.subscribe((value) => {
    effective = value;
    general = settingsHandle.getGeneral();
  }));

  function save(patch: Partial<TeacherSettings>) {
    const result = reportSave(settingsHandle.set(patch, scope));
    saveError = result.isErr() ? result.error.summary : "";
  }
</script>

<Card padding="none" class="text-right p-6">
  <section class="game-fields">
    <h2>{language.gameSettings}</h2>
<div class=""><SettingRow label={language.gameModeLabel} key="gameMode" settings={settingsHandle} bare={true} description={language.gameModeDescription}>
{#snippet control()}<select aria-label={language.gameModeLabel} value={values.gameMode} onchange={(event) => save({ gameMode: event.currentTarget.value === "continuous" ? "continuous" : "manual_end" })}><option value="manual_end">{language.manualEnd}</option><option value="continuous">{language.continuous}</option></select>{/snippet}
</SettingRow></div>
<div class="number-ranges"><div class="number-range"><SettingRow label={language.maxALabel} key="maxA" settings={settingsHandle} bare={true} wide={true}>
{#snippet control()}<input id="max-a" type="number" min="1" max="10" aria-label={language.maxALabel} value={values.maxA} onchange={(event) => save({ maxA: event.currentTarget.valueAsNumber })} />{/snippet}
</SettingRow></div>
<div class="number-range"><SettingRow label={language.maxBLabel} key="maxB" settings={settingsHandle} bare={true} wide={true}>
{#snippet control()}<input id="max-b" type="number" min="1" max="10" aria-label={language.maxBLabel} value={values.maxB} onchange={(event) => save({ maxB: event.currentTarget.valueAsNumber })} />{/snippet}
</SettingRow></div>
</div>
<div class="divider"><SettingRow label={language.choicesCountLabel} key="choicesCount" settings={settingsHandle} bare={true}>
{#snippet control()}<SegmentedControl options={CHOICES_OPTIONS} value={String(values.choicesCount) as "2" | "3"} onchange={(value) => save({ choicesCount: value === "2" ? 2 : 3 })} aria-label={language.choicesCountLabel} />{/snippet}
</SettingRow></div>
<div class="divider"><SettingRow label={language.cooldownLabel} key="cooldownMs" settings={settingsHandle} bare={true} description={language.cooldownDescription}>
{#snippet control()}<input id="cooldown-seconds" type="number" min="1" max="30" aria-label={language.cooldownLabel} value={Math.round(values.cooldownMs / 1000)} onchange={(event) => save({ cooldownMs: event.currentTarget.valueAsNumber * 1000 })} />{/snippet}
</SettingRow></div>
<div class=""><SettingRow label={language.resetCooldownLabel} key="resetCooldownOnTap" settings={settingsHandle} bare={true} description={language.resetCooldownDescription}>
{#snippet control()}<button type="button" role="switch" aria-checked={values.resetCooldownOnTap} aria-label={language.resetCooldownLabel} class="toggle" class:enabled={values.resetCooldownOnTap} onclick={() => save({ resetCooldownOnTap: !values.resetCooldownOnTap })}><span></span></button>{/snippet}
</SettingRow></div>
<div class=""><SettingRow label={language.maxWrongAttemptsLabel} key="maxWrongAttempts" settings={settingsHandle} bare={true}>
{#snippet control()}<input id="max-wrong-attempts" type="number" min="0"  aria-label={language.maxWrongAttemptsLabel} value={values.maxWrongAttempts} onchange={(event) => save({ maxWrongAttempts: event.currentTarget.valueAsNumber })} />{/snippet}
</SettingRow></div>
<div class=""><SettingRow label={language.inputModeLabel} key="inputMode" settings={settingsHandle} bare={true}>
{#snippet control()}<select aria-label={language.inputModeLabel} value={values.inputMode} onchange={(event) => save({ inputMode: event.currentTarget.value === "drag" ? "drag" : event.currentTarget.value === "both" ? "both" : "tap" })}><option value="tap">{language.tapOnly}</option><option value="drag">{language.dragOnly}</option><option value="both">{language.bothInputs}</option></select>{/snippet}
</SettingRow></div>
<div class=""><SettingRow label={language.voiceLabel} key="voiceEnabled" settings={settingsHandle} bare={true}>
{#snippet control()}<button type="button" role="switch" aria-checked={values.voiceEnabled} aria-label={language.voiceLabel} class="toggle" class:enabled={values.voiceEnabled} onclick={() => save({ voiceEnabled: !values.voiceEnabled })}><span></span></button>{/snippet}
</SettingRow></div>
{#if values.voiceEnabled}<div transition:slide><div class="detailed"><SettingRow label={language.detailedQuestionLabel} key="detailedQuestion" settings={settingsHandle} bare={true} description={language.detailedQuestionDescription}>
{#snippet control()}<button type="button" role="switch" aria-checked={values.detailedQuestion} aria-label={language.detailedQuestionLabel} class="toggle" class:enabled={values.detailedQuestion} onclick={() => save({ detailedQuestion: !values.detailedQuestion })}><span></span></button>{/snippet}
</SettingRow></div></div>{/if}
<div class="booster-divider"><SettingRow label={language.boosterLabel} key="boosterEnabled" settings={settingsHandle} bare={true} description={language.boosterDescription}>
{#snippet control()}<button type="button" role="switch" aria-checked={values.boosterEnabled} aria-label={language.boosterEnabledLabel} class="toggle" class:enabled={values.boosterEnabled} onclick={() => save({ boosterEnabled: !values.boosterEnabled })}><span></span></button>{/snippet}
</SettingRow></div>
  </section>
  <button type="button" class="reset-settings" onclick={() => save(DEFAULT_SETTINGS)}>{language.resetSettings}</button>
  {#if saveError}<p role="alert">{saveError}</p>{/if}
</Card>

<style>
  .game-fields { display: grid; gap: 24px; }
  h2 { margin: 0; padding-block-end: 8px; border-block-end: 1px solid #e2e8f0; font-size: 20px; font-weight: 700; color: #1e293b; }
  .number-ranges { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .number-range :global(strong) { font-weight: 500; }
  .number-range :global(input) { width: 100%; }
  .divider { border-block-start: 1px solid #f1f5f9; padding-block-start: 16px; }
  .booster-divider { border-block-start: 2px solid #f1f5f9; padding-block-start: 24px; }
  .detailed { margin-inline-start: 16px; padding-inline-start: 16px; border-inline-start: 2px solid #f1f5f9; }
  .game-fields :global(.setting-row.bare) { min-height: 0; gap: 16px; }
  .game-fields :global(strong) { color: #334155; font-size: 16px; line-height: 24px; }
  .game-fields :global(.copy p) { color: #64748b; }
  select, input { padding: 8px 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; color: #334155; font: inherit; }
  select { max-width: 100%; font-weight: 500; }
  input { width: 80px; text-align: center; }
  .toggle { position: relative; display: inline-flex; width: 44px; height: 24px; padding: 0; border: 0; border-radius: 999px; background: #e2e8f0; transition: background-color 150ms; cursor: pointer; }
  .toggle.enabled { background: #2563eb; }
  .toggle span { position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; border-radius: 50%; background: white; box-shadow: 0 1px 2px rgb(0 0 0 / 0.05); transition: left 200ms; }
  .toggle.enabled span { left: 24px; }
  .reset-settings { margin-block-start: 24px; padding: 8px; border: 1px solid #e2e8f0; border-radius: 8px; color: #334155; background: #f8fafc; cursor: pointer; }
  button:focus-visible, select:focus-visible, input:focus-visible { outline: 2px solid #3b82f6; outline-offset: 2px; }
  [role="alert"] { color: #b91c1c; }
  @media (max-width: 620px) {
    .game-fields :global(.setting-row) { flex-wrap: wrap; }
  }
</style>
