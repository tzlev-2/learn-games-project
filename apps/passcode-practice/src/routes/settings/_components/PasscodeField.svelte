<script lang="ts">
  import { EyeIcon, EyeOffIcon } from "learn-booster-kit";
  import { language } from "$lib/services/language";

  interface Props {
    value: string;
    onChange: (value: string) => void;
  }

  let { value, onChange }: Props = $props();
  let showPasscode = $state(false);
  const text = language.gameSettings;
  const valid = $derived(/^\d+$/.test(value) && value.length >= 1);
</script>

<div class="passcode-field">
  <div class="editor">
    <input
      id="passcode-input"
      aria-label={text.passcode}
      type={showPasscode ? "text" : "password"}
      {value}
      oninput={(event) => {
        const cleaned = event.currentTarget.value.replace(/\D/g, "");
        event.currentTarget.value = cleaned;
        onChange(cleaned);
      }}
      inputmode="numeric"
      pattern="[0-9]*"
      maxlength="8"
      dir="ltr"
      placeholder="1234"
      aria-invalid={!valid}
      aria-describedby="passcode-description"
    />
    <button
      type="button"
      onclick={() => (showPasscode = !showPasscode)}
      aria-label={showPasscode ? text.hidePasscode : text.showPasscode}
      aria-pressed={showPasscode}
    >
      {#if showPasscode}
        <EyeOffIcon />
      {:else}
        <EyeIcon />
      {/if}
    </button>
  </div>
  {#if !valid}<p role="alert">{text.invalidPasscode}</p>{/if}
  <p id="passcode-description">{text.passcodeLength(value.length)}</p>
</div>

<style>
  .passcode-field {
    display: grid;
    gap: 12px;
  }
  p {
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--theme-panel-text-muted);
  }
  .editor {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  input {
    box-sizing: border-box;
    flex: 1;
    width: 100%;
    min-width: 0;
    height: 60px;
    padding: 12px;
    border: 2px solid
      var(--theme-panel-control-border, var(--theme-panel-card-border));
    border-radius: 12px;
    background: var(--theme-panel-card-bg);
    color: var(--theme-panel-field-text);
    font: inherit;
    font-size: 24px;
    line-height: 32px;
    font-weight: 400;
    text-align: center;
    letter-spacing: 0.1em;
  }
  input::placeholder {
    color: var(--theme-panel-text-muted);
    opacity: 1;
  }
  button {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--theme-panel-field-text);
    cursor: pointer;
  }
  button:hover {
    opacity: 0.8;
  }
  button:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--theme-brand-primary);
    outline-offset: 2px;
  }
  [role="alert"] {
    color: var(--theme-panel-text);
  }
</style>
