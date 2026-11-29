<script lang="ts">
  import { onMount } from "svelte";
  import { Card, RefreshIcon, SegmentedControl, SettingRow, type GameSettingsScope } from "learn-booster-kit";
  import { useGameSettingsSaveStatus } from "learn-booster-kit/ui/components/GameSettingsPage.svelte";
  import { settings, settingsHandle } from "$lib/stores/settings.svelte";
  import type { TeacherSettings } from "$lib/types";
  import { ALL_CONTENT_PACKS } from "$lib/data/content-packs";
  import { language } from "$lib/services/language";

  let { scope }: { scope: GameSettingsScope } = $props();
  const reportSave = useGameSettingsSaveStatus();
  let effective = $state(settingsHandle.get());
  let general = $state(settingsHandle.getGeneral());
  let saveError = $state(false);
  const values = $derived(scope === "general" ? general : effective);
  const gameModeOptions = [
    { value: "manual_end" as const, label: language.gameModeManual },
    { value: "continuous" as const, label: language.gameModeContinuous },
  ];

  onMount(() => settingsHandle.subscribe((next) => {
    effective = next;
    general = settingsHandle.getGeneral();
  }));

  function update(patch: Partial<TeacherSettings>) {
    saveError = reportSave(settingsHandle.set(patch, scope)).isErr();
  }

  function reset() {
    saveError = reportSave(settings.reset(scope)).isErr();
  }
</script>

{#snippet toggle(key: "resetCooldownOnTap" | "shuffleCards" | "shuffleRounds" | "voiceEnabled" | "boosterEnabled", label: string)}
  <input type="checkbox" class="h-6 w-6 accent-amber-500" aria-label={label}
    checked={values[key]} onchange={(event) => update({ [key]: event.currentTarget.checked })} />
{/snippet}

<div class="fields">
  <Card>
    <SettingRow label={language.contentPackLabel} key="contentPackId" settings={settingsHandle} bare wide>
      {#snippet control()}
        <select aria-label={language.contentPackLabel} value={values.contentPackId}
          onchange={(event) => update({ contentPackId: event.currentTarget.value })}
          class="w-full rounded-xl border-2 border-slate-300 p-3 text-lg">
          {#each ALL_CONTENT_PACKS as pack (pack.id)}
            <option value={pack.id}>{pack.icon} {pack.name}</option>
          {/each}
        </select>
      {/snippet}
    </SettingRow>
  </Card>

  <Card>
    <SettingRow label={language.cardsPerRoundLabel(values.cardsPerRound)} key="cardsPerRound" settings={settingsHandle} bare wide>
      {#snippet control()}
        <input type="range" min="4" max="16" step="1" class="w-full accent-amber-500"
          aria-label={language.cardsPerRoundLabel(values.cardsPerRound)} value={values.cardsPerRound}
          onchange={(event) => update({ cardsPerRound: event.currentTarget.valueAsNumber })} />
        <div class="flex justify-between text-sm text-slate-500 mt-1"><span>4</span><span>16</span></div>
      {/snippet}
    </SettingRow>
  </Card>

  <Card class="space-y-4">
    <SettingRow label={language.cooldownLabel(values.cooldownMs)} key="cooldownMs" settings={settingsHandle} wide bare>
      {#snippet control()}
        <input type="range" min="1000" max="10000" step="500" class="w-full accent-amber-500"
          aria-label={language.cooldownLabel(values.cooldownMs)} value={values.cooldownMs}
          onchange={(event) => update({ cooldownMs: event.currentTarget.valueAsNumber })} />
        <div class="flex justify-between text-sm text-slate-500 mt-1"><span>1</span><span>10</span></div>
      {/snippet}
    </SettingRow>
    <div class="pt-2 border-t border-slate-200">
      <SettingRow label={language.resetCooldownLabel} description={language.resetCooldownDescription}
        key="resetCooldownOnTap" settings={settingsHandle} bare>
        {#snippet control()}{@render toggle("resetCooldownOnTap", language.resetCooldownLabel)}{/snippet}
      </SettingRow>
    </div>
  </Card>

  <Card class="space-y-4">
    <SettingRow label={language.shuffleCardsLabel} key="shuffleCards" settings={settingsHandle} bare>
      {#snippet control()}{@render toggle("shuffleCards", language.shuffleCardsLabel)}{/snippet}
    </SettingRow>
    <SettingRow label={language.shuffleRoundsLabel} key="shuffleRounds" settings={settingsHandle} bare>
      {#snippet control()}{@render toggle("shuffleRounds", language.shuffleRoundsLabel)}{/snippet}
    </SettingRow>
  </Card>

  <Card>
    <SettingRow label={language.gameModeLabel} key="gameMode" settings={settingsHandle} bare wide>
      {#snippet control()}
        <SegmentedControl options={gameModeOptions} value={values.gameMode}
          onchange={(gameMode) => update({ gameMode })} aria-label={language.gameModeLabel} class="w-full" />
      {/snippet}
    </SettingRow>
  </Card>

  <Card>
    <SettingRow label={language.voiceLabel} description={language.voiceDescription} key="voiceEnabled" settings={settingsHandle} bare>
      {#snippet control()}{@render toggle("voiceEnabled", language.voiceLabel)}{/snippet}
    </SettingRow>
  </Card>

  <Card>
    <SettingRow label={language.boosterLabel} description={language.boosterDescription} key="boosterEnabled" settings={settingsHandle} bare>
      {#snippet control()}{@render toggle("boosterEnabled", language.boosterLabel)}{/snippet}
    </SettingRow>
  </Card>

  {#if saveError}<p role="alert">{language.saveError}</p>{/if}
  <button type="button" onclick={reset}
    class="w-full rounded-2xl bg-red-100 p-4 text-lg font-bold text-red-600 transition-colors hover:bg-red-200">
    <span class="inline-block align-middle" aria-hidden="true"><RefreshIcon size="1em" /></span> {language.resetLabel}
  </button>
</div>

<style>
  .fields { display: grid; gap: 24px; }
  select { background: white; color: #334155; }
  [role="alert"] { color: var(--theme-panel-text); }
</style>
