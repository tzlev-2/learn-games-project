<script lang="ts">
  import { fromStore } from "svelte/store";
  import type { CommunicationBoardSettings } from "../../lib/config/communication-board";
  import type {
    GameSettingsHandle,
    GameSettingsScope,
  } from "../../lib/config/game-settings";
  import { language } from "../language";
  import OverriddenMark from "./OverriddenMark.svelte";
  import { useGameSettingsSaveStatus } from "./GameSettingsPage.svelte";

  let {
    settings,
    scope,
  }: {
    settings: GameSettingsHandle<CommunicationBoardSettings>;
    scope: GameSettingsScope;
  } = $props();
  const current = $derived(fromStore(settings));
  const value = $derived.by(() => {
    const effective = current.current;
    return scope === "general" ? settings.getGeneral().url : effective.url;
  });
  let error = $state(false);
  const reportSave = useGameSettingsSaveStatus();

  function save(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    error = reportSave(
      settings.set({ url: input.value.trim() }, scope),
    ).isErr();
  }
</script>

<OverriddenMark {settings} key="url">
  <div class="board-url-field">
    <label for="communicationBoardUrl">{language.booster.boardUrl}</label>
    <input
      id="communicationBoardUrl"
      type="url"
      {value}
      onchange={save}
      dir="ltr"
      inputmode="url"
      placeholder="https://example.com/s/set-id"
      aria-invalid={error}
      aria-describedby="board-url-help"
    />
    <p id="board-url-help">{language.booster.boardHelp}</p>
    {#if error}<p role="alert">{language.booster.boardUrlError}</p>{/if}
  </div>
</OverriddenMark>

<style>
  .board-url-field {
    display: grid;
    gap: 8px;
    min-width: 0;
  }
  label {
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
  }
  input {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 44px;
    padding: 9px 12px;
    border: 1px solid var(--theme-panel-control-border, #94a3b8);
    border-radius: 8px;
    background: var(--theme-panel-field-bg, #fff);
    color: var(--theme-panel-field-text, #0f172a);
    font: inherit;
    font-size: 16px;
  }
  input:focus-visible {
    outline: 2px solid var(--theme-brand-primary, #2563eb);
    outline-offset: 2px;
  }
  p {
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--theme-panel-text-muted, #475569);
  }
  [role="alert"] {
    color: var(--theme-panel-text, #0f172a);
  }
</style>
