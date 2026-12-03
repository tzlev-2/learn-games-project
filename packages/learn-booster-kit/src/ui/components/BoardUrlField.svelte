<script lang="ts">
  import { BoardUrlSchema } from "../../schemas";
  import { language } from "../language";

  let { value = $bindable() }: { value: string } = $props();
  const error = $derived(!BoardUrlSchema.allows(value));
</script>

<div class="board-url-field">
  <label for="communicationBoardUrl">{language.booster.boardUrl}</label>
  <input
    id="communicationBoardUrl"
    type="url"
    bind:value
    dir="ltr"
    inputmode="url"
    placeholder="https://example.com/s/set-id"
    aria-invalid={error}
    aria-describedby="board-url-help"
  />
  <p id="board-url-help">{language.booster.boardHelp}</p>
  {#if !value.trim()}<p role="status">{language.booster.boardMissing}</p>{/if}
  {#if error}<p role="alert">{language.booster.boardUrlError}</p>{/if}
</div>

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
