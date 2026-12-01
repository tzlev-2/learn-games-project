<script lang="ts" generics="T extends object">
    import { onMount, type Snippet } from "svelte";
    import {
        addProfilesListener,
        getProfilesState,
    } from "../../lib/config/profile-manager";
    import { fromStore } from "svelte/store";
    import type { GameSettingsHandle } from "../../lib/config/game-settings";
    import { useGameSettingsSaveStatus, useGameSettingsScope } from "./GameSettingsPage.svelte";
    import { getProfileDisplayName, language } from "../language";
    import { overrideKeysStore } from "./override-keys-store";

    let {
        key,
        settings,
        children,
    }: {
        key: keyof T;
        settings: GameSettingsHandle<T>;
        children?: Snippet;
    } = $props();
    const overrides = $derived(fromStore(overrideKeysStore(settings)));
    let resetError = $state(false);
    let profilesState = $state(getProfilesState());
    const activeName = $derived(
        getProfileDisplayName(
            profilesState.activeProfileId
                ? (profilesState.profiles[profilesState.activeProfileId]?.name ??
                      "")
                : "",
        ),
    );
    onMount(() =>
        addProfilesListener((next) => {
            profilesState = next;
        }),
    );
    const reportSave = useGameSettingsSaveStatus();
    const currentScope = useGameSettingsScope();
    const overridden = $derived(currentScope() === "profile" && overrides.current.includes(key));

    function clear() {
        resetError = reportSave(settings.clearOverride(key)).isErr();
    }
</script>

<div class={["field", { overridden }]} dir="rtl">
    {@render children?.()}
    {#if overridden}
        <div class="mark">
            <span>{language.settings.overriddenProfile(activeName)}</span>
            <button
                type="button"
                aria-label={language.settings.clearFieldLabel}
                onclick={clear}>{language.settings.clearField}</button
            >
        </div>
    {/if}
    {#if resetError}<p role="alert">{language.settings.resetError}</p>{/if}
</div>

<style>
    .field {
        display: contents;
    }
    .mark {
        display: flex;
        align-items: center;
        flex: none;
        gap: 8px;
        color: var(--theme-panel-override-text, var(--theme-brand-primary));
        font-size: 13px;
        line-height: 20px;
        white-space: nowrap;
    }
    button {
        flex: none;
        min-height: 44px;
        margin-block: -8px;
        padding: 8px 0;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: inherit;
        font: inherit;
        text-decoration: underline;
        text-underline-offset: 3px;
        cursor: pointer;
    }
    button:hover {
        opacity: 0.8;
    }
    button:focus-visible {
        outline: 2px solid var(--theme-brand-primary);
        outline-offset: 2px;
    }
    [role="alert"] {
        color: var(--theme-panel-text);
    }
    @media (max-width: 620px) {
        .mark {
            flex-wrap: wrap;
            white-space: normal;
        }
        button {
            margin-block: 0;
            text-align: start;
        }
    }
</style>
