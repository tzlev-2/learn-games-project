<script lang="ts">
  import { onMount } from "svelte";
  import { SettingRow, type GameSettingsScope } from "learn-booster-kit";
  import { useGameSettingsSaveStatus } from "learn-booster-kit/ui/components/GameSettingsPage.svelte";
  import { settings, settingsHandle } from "$lib/stores/settings.svelte";
  import { language } from "$lib/services/language";
  import PasscodeField from "./PasscodeField.svelte";
  import type { PasscodeSettings } from "$lib/stores/settings-schema";

  let { scope }: { scope: GameSettingsScope } = $props();
  const text = language.gameSettings;
  const reportSave = useGameSettingsSaveStatus();
  let effective = $state(settingsHandle.get());
  let general = $state(settingsHandle.getGeneral());
  let saveError = $state(false);
  const values = $derived(scope === "general" ? general : effective);
  const voiceFields = [
    {
      key: "voiceEnabled",
      label: text.voiceEnabled,
      description: text.voiceDescription,
    },
    {
      key: "speakDigits",
      label: text.speakDigits,
      description: text.speakDigitsDescription,
    },
  ] as const;
  const hintDurations = [
    {
      key: "hintVisibleMs",
      id: "hint-visible-input",
      label: text.hintVisible,
      description: text.hintVisibleDescription,
    },
    {
      key: "hintCooldownMs",
      id: "hint-cooldown-input",
      label: text.hintCooldown,
      description: text.hintCooldownDescription,
    },
  ] as const;

  onMount(() =>
    settingsHandle.subscribe((next) => {
      effective = next;
      general = settingsHandle.getGeneral();
    }),
  );

  function update(patch: Partial<PasscodeSettings>) {
    saveError = reportSave(settingsHandle.set(patch, scope)).isErr();
  }

  function reset() {
    saveError = reportSave(settings.reset(scope)).isErr();
  }
</script>

{#snippet toggle(
  key: "showHint" | "voiceEnabled" | "speakDigits" | "boosterEnabled",
  label: string,
)}
  <label class="checkbox-target">
    <input
      id={`passcode-${key}`}
      type="checkbox"
      aria-label={label}
      checked={values[key]}
      onchange={(event) => update({ [key]: event.currentTarget.checked })}
    />
  </label>
{/snippet}

<div class="fields">
  <SettingRow
    label={text.passcode}
    description={text.passcodeDescription}
    key="passcode"
    settings={settingsHandle}
    wide
  >
    {#snippet control()}<PasscodeField
        value={values.passcode}
        onChange={(passcode) => update({ passcode })}
      />{/snippet}
  </SettingRow>
  <section class="card hint-settings" aria-label={text.showHint}>
    <SettingRow
      label={text.showHint}
      description={values.showHint
        ? text.showHintDescription
        : text.hintOnRequest}
      key="showHint"
      settings={settingsHandle}
      bare
    >
      {#snippet control()}{@render toggle("showHint", text.showHint)}{/snippet}
    </SettingRow>
    {#if !values.showHint}
      <div class="hint-timings">
        {#each hintDurations as field (field.key)}
          <SettingRow
            label={field.label}
            description={field.description}
            key={field.key}
            settings={settingsHandle}
            bare
            secondary
          >
            {#snippet control()}
              <input
                id={field.id}
                aria-label={field.label}
                type="number"
                min="1"
                step="1"
                dir="ltr"
                value={values[field.key] / 1000}
                onchange={(event) => {
                  const seconds = event.currentTarget.valueAsNumber;
                  if (Number.isFinite(seconds) && seconds >= 1)
                    update({ [field.key]: seconds * 1000 });
                }}
              />
            {/snippet}
          </SettingRow>
        {/each}
      </div>
    {/if}
  </section>
  <SettingRow
    label={`${text.cooldown}: ${text.seconds(values.cooldownMs / 1000)}`}
    key="cooldownMs"
    settings={settingsHandle}
    wide
  >
    {#snippet control()}
      <div class="range-target">
        <input
          id="cooldown-range"
          aria-label={text.cooldown}
          aria-valuetext={text.seconds(values.cooldownMs / 1000)}
          type="range"
          min="0.5"
          max="8"
          step="0.5"
          value={values.cooldownMs / 1000}
          onchange={(event) =>
            update({ cooldownMs: event.currentTarget.valueAsNumber * 1000 })}
        />
      </div>
      <div class="range-bounds" aria-hidden="true">
        <bdi>0.5</bdi><bdi>8</bdi>
      </div>
    {/snippet}
  </SettingRow>
  <section class="card voice-card" aria-label={text.voiceGroup}>
    {#each voiceFields as field, index (field.key)}
      <div class="voice-row">
        <SettingRow
          label={field.label}
          description={field.description}
          key={field.key}
          settings={settingsHandle}
          bare
          secondary={index === 1}
        >
          {#snippet control()}{@render toggle(field.key, field.label)}{/snippet}
        </SettingRow>
      </div>
    {/each}
  </section>
  <SettingRow
    label={text.boosterEnabled}
    description={text.boosterDescription}
    key="boosterEnabled"
    settings={settingsHandle}
  >
    {#snippet control()}{@render toggle(
        "boosterEnabled",
        text.boosterEnabled,
      )}{/snippet}
  </SettingRow>
  {#if saveError}<p role="alert">{text.saveError}</p>{/if}
  <button
    type="button"
    class="reset"
    aria-label={text.resetLabel}
    onclick={reset}>{text.reset}</button
  >
</div>

<style>
  .fields {
    display: grid;
    gap: 24px;
  }
  .card {
    min-width: 0;
    padding: 20px;
    border: 0;
    border-radius: 16px;
    background: var(--theme-panel-card-bg);
  }
  input {
    accent-color: var(--theme-brand-primary);
    font: inherit;
  }
  input:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--theme-brand-primary);
    outline-offset: 2px;
  }
  .checkbox-target {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-inline-end: -10px;
    cursor: pointer;
  }
  input[type="checkbox"] {
    appearance: none;
    position: static;
    width: 24px;
    height: 24px;
    margin: 0;
    border: 2px solid var(--theme-panel-text-muted);
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
  }
  input[type="checkbox"]:checked {
    border-color: var(--theme-brand-primary);
    background-color: var(--theme-brand-primary);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230f172a' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m20 6-11 11-5-5'/%3E%3C/svg%3E");
    background-position: center;
    background-size: 20px;
  }
  .hint-timings {
    display: grid;
    gap: 16px;
    border-block-start: 1px solid var(--theme-panel-card-border);
    margin-block-start: 12px;
    padding-block-start: 12px;
  }
  .voice-row + .voice-row {
    margin-block-start: 12px;
    padding-block-start: 12px;
    border-block-start: 1px solid var(--theme-panel-card-border);
  }
  input[type="number"] {
    box-sizing: border-box;
    width: 80px;
    height: 44px;
    padding: 9px 12px;
    border: 1px solid
      var(--theme-panel-control-border, var(--theme-panel-card-border));
    border-radius: 8px;
    background: var(--theme-panel-field-bg);
    color: var(--theme-panel-field-text);
    font-size: 16px;
    line-height: 24px;
    text-align: center;
  }
  .range-target {
    display: flex;
    align-items: center;
    height: 24px;
  }
  input[type="range"] {
    width: 100%;
    height: 44px;
    margin: 0;
    padding: 0;
    background: transparent;
  }
  .range-bounds {
    display: flex;
    justify-content: space-between;
    margin-block-start: 4px;
    font-size: 14px;
    line-height: 20px;
    color: var(--theme-panel-text-muted);
  }
  .reset {
    justify-self: start;
    min-height: 44px;
    padding: 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--theme-panel-action-text, var(--theme-panel-text));
    font: inherit;
    font-size: 14px;
    line-height: 20px;
    text-align: start;
    cursor: pointer;
  }
  .reset:hover {
    opacity: 0.8;
  }
  [role="alert"] {
    color: var(--theme-panel-text);
  }
</style>
