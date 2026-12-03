<script module lang="ts">
    import { getContext } from "svelte";
    import type { Result } from "../../lib/result";

    const settingsSaveStatusKey = Symbol("game-settings-save-status");
    const settingsScopeKey = Symbol("game-settings-scope");

    /** תחום התצוגה בלבד; שורה עצמאית ממשיכה להציג את דריסת הפרופיל. */
    export function useGameSettingsScope() {
        return getContext<(() => "general" | "profile") | undefined>(settingsScopeKey) ?? (() => "profile" as const);
    }

    /** מחבר תוצאת שמירה מפורשת לחיווי המסך, בלי כתיבה מתוך מינוי. */
    export function useGameSettingsSaveStatus() {
        const onSaved = getContext<(() => void) | undefined>(
            settingsSaveStatusKey,
        );
        return <Value, Error>(
            result: Result<Value, Error>,
        ): Result<Value, Error> => {
            if (result.isOk()) onSaved?.();
            return result;
        };
    }
</script>

<script lang="ts" generics="T extends object">
    import { onMount, setContext, tick, type Snippet } from "svelte";
    import { fromStore } from "svelte/store";
    import type { Config } from "../../types";
    import type {
        GameSettingsHandle,
        GameSettingsScope,
    } from "../../lib/config/game-settings";
    import {
        addProfilesListener,
        getProfilesState,
    } from "../../lib/config/profile-manager";
    import { getProfileDisplayName, language } from "../language";
    import ProfileBar from "./ProfileBar.svelte";
    import SettingsForm from "./SettingsForm.svelte";
    import HomeIcon from "../primitives/icons/HomeIcon.svelte";
    import { overrideKeysStore } from "./override-keys-store";
    import { embedCheckEndpoint } from "../../lib/embed/embedding";
    import { defineCommunicationBoardSettings } from "../../lib/config/communication-board";

    let {
        title,
        titleIcon,
        onBack,
        settings,
        gameSection,
        config,
        handleShowVideo,
        hideTurnsPerReward = false,
        basePath = "",
    }: {
        title: string;
        titleIcon?: Snippet;
        onBack: () => void;
        settings: GameSettingsHandle<T>;
        gameSection: Snippet<[GameSettingsScope]>;
        config: Config;
        handleShowVideo: (newConfig: Config) => void;
        hideTurnsPerReward?: boolean;
        /** נתיב הבסיס של האפליקציה; חזרה לפורטל זמינה רק תחת ‎/games/. */
        basePath?: string;
    } = $props();
    const text = language.settings;
    const id = $props.id();
    let profilesState = $state(getProfilesState());
    let selectedScope = $state<GameSettingsScope>("general");
    const overrides = $derived(fromStore(overrideKeysStore(settings)));
    const boardSettings = $derived(settings.gameId ? defineCommunicationBoardSettings(settings.gameId) : undefined);
    const boardOverrides = $derived(boardSettings ? fromStore(overrideKeysStore(boardSettings)) : undefined);
    let resetError = $state(false);
    let saved = $state(false);
    let savedTimeout: ReturnType<typeof setTimeout> | undefined;
    let form: SettingsForm | undefined = $state();
    let returningToGames = $state(false);
    let returnError = $state(false);
    const showPortalReturn = $derived(basePath.startsWith("/games/"));

    async function returnToGames() {
        if (returningToGames || !showPortalReturn) return;
        returningToGames = true;
        returnError = false;
        try {
            await tick();
            if (!form || !(await form.saveProfile())) {
                returnError = true;
                return;
            }
            globalThis.location.assign("/");
        } catch {
            returnError = true;
        } finally {
            returningToGames = false;
        }
    }

    const scope = $derived<GameSettingsScope>(
        profilesState.uiEnabled ? selectedScope : "general",
    );
    const activeName = $derived(
        getProfileDisplayName(
            profilesState.activeProfileId
                ? (profilesState.profiles[profilesState.activeProfileId]?.name ??
                      "")
                : "",
        ),
    );
    // הפרופיל נטען לפני init; מאגר המחזק עשוי עדיין להכיל ברירות מחדל.
    const boosterConfig = $derived(
        (profilesState.activeProfileId
            ? profilesState.profiles[profilesState.activeProfileId]
                  ?.boosterConfig
            : undefined) ?? config,
    );
    const scopeOptions = $derived([
        { value: "general" as const, label: text.general },
        { value: "profile" as const, label: text.profile(activeName) },
    ]);

    function moveScope(event: KeyboardEvent, index: number) {
        if (
            ![
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "Home",
                "End",
            ].includes(event.key)
        )
            return;
        event.preventDefault();
        const next =
            event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
        selectedScope = scopeOptions[next].value;
        const group =
            event.currentTarget instanceof HTMLElement
                ? event.currentTarget.parentElement
                : null;
        group?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
    }

    function showSaved() {
        saved = true;
        clearTimeout(savedTimeout);
        savedTimeout = setTimeout(() => {
            saved = false;
        }, 2000);
    }

    setContext(settingsSaveStatusKey, showSaved);
    setContext(settingsScopeKey, () => scope);

    onMount(() => {
        profilesState = getProfilesState();
        const removeProfiles = addProfilesListener((next) => {
            profilesState = next;
        });
        return () => {
            removeProfiles();
            clearTimeout(savedTimeout);
        };
    });

    function clearAll() {
        const result = settings.clearOverride();
        const boardResult = boardSettings?.clearOverride();
        resetError = result.isErr() || (boardResult?.isErr() ?? false);
        if (!resetError) showSaved();
    }
</script>

<div class="game-settings-page" dir="rtl">
    <div class="settings-panel">
        <header>
            <h1>{#if titleIcon}{@render titleIcon()} {/if}{title}</h1>
            <p class="saved" role="status">{saved ? text.saved : ""}</p>
            <button type="button" class="back" onclick={onBack}
                >{text.back}</button
            >
        </header>
        {#if showPortalReturn}
            <div class="portal-actions">
                <button
                    type="button"
                    class="portal-return"
                    disabled={returningToGames}
                    aria-busy={returningToGames}
                    onclick={returnToGames}
                >
                    <HomeIcon size={18} />
                    <span>{text.returnToGames}</span>
                </button>
                {#if returnError}<p role="alert">{text.saveError}</p>{/if}
            </div>
        {/if}
        <ProfileBar
            immediate={true}
            getConfig={() =>
                form?.getProfileConfig() ??
                structuredClone($state.snapshot(boosterConfig))}
            onApply={(next) => form?.applyProfileConfig(next)}
            onSave={async () => (await form?.saveProfile()) ?? false}
        >
            {#snippet selectionActions()}
                {#if scope === "profile" && (overrides.current.length > 0 || (boardOverrides?.current.length ?? 0) > 0)}
                    <button type="button" class="clear-all" onclick={clearAll}
                        >{text.clearAll}</button
                    >
                {/if}
            {/snippet}
            {#snippet scopeControl()}
                <div class="scope-control">
                    <p>{text.scope}</p>
                    <div
                        class="scope-options"
                        role="radiogroup"
                        aria-label={text.scope}
                    >
                        {#each scopeOptions as option, index (option.value)}
                            <button
                                type="button"
                                role="radio"
                                aria-checked={scope === option.value}
                                tabindex={scope === option.value ? 0 : -1}
                                onclick={() => {
                                    selectedScope = option.value;
                                }}
                                onkeydown={(event) => moveScope(event, index)}
                                >{option.label}</button
                            >
                        {/each}
                    </div>
                </div>
            {/snippet}
            {#snippet layout(selection: Snippet, management: Snippet)}
                {@render selection()}
                <section class="game-section" aria-label={title}>
                    {#if resetError}<p role="alert">{text.resetError}</p>{/if}
                    {@render gameSection(scope)}
                </section>
                <section
                    class="booster-section"
                    aria-labelledby={`${id}-booster`}
                >
                    <h2 id={`${id}-booster`} class="sr-only">
                        {profilesState.uiEnabled
                            ? text.boosterProfile(activeName)
                            : text.booster}
                    </h2>
                    <SettingsForm
                        bind:this={form}
                        config={boosterConfig}
                        {handleShowVideo}
                        embedded={true}
                        {hideTurnsPerReward}
                        {boardSettings}
                        boardScope={scope}
                        embedCheckEndpoint={embedCheckEndpoint(basePath)}
                        showProfiles={false}
                        onSaved={showSaved}
                    />
                </section>
                {@render management()}
            {/snippet}
        </ProfileBar>
    </div>
</div>

<style>
    .game-settings-page {
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 32px 32px 40px;
        scrollbar-color: #94a3b8 transparent;
        color: var(--theme-panel-text);
        font-family: var(--theme-font-body, sans-serif);
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
    }
    .settings-panel {
        width: 100%;
        max-width: 32rem;
        margin-inline: auto;
        display: grid;
        align-content: start;
        gap: 24px;
    }
    header {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        height: 40px;
    }
    h1 {
        margin: 0;
        font-size: 30px;
        line-height: 36px;
        font-weight: 900;
        color: var(--theme-panel-text);
    }
    .saved {
        flex: 1;
        margin: 0;
        font-size: 14px;
        color: var(--theme-panel-text-muted);
    }
    .scope-control p {
        margin: 0 0 8px;
        font-size: 14px;
        line-height: 20px;
        color: var(--theme-panel-text-muted);
    }
    .scope-options {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
    }
    button {
        min-height: 44px;
        cursor: pointer;
        color: var(--theme-panel-text);
        font: inherit;
    }
    .scope-options button {
        min-width: 44px;
        padding: 8px;
        border: 0;
        border-block-end: 2px solid transparent;
        border-radius: 8px 8px 0 0;
        background: transparent;
        color: var(--theme-panel-text-muted);
        font-size: 16px;
        line-height: 24px;
    }
    .scope-options [aria-checked="true"] {
        background: var(
            --theme-panel-scope-selected-bg,
            var(--theme-panel-card-bg)
        );
        border-block-end-color: var(--theme-brand-primary);
        color: var(--theme-panel-text);
    }
    .back {
        min-width: 64px;
        padding: 8px 16px;
        border: 0;
        border-radius: 12px;
        background: var(--theme-panel-back-bg, var(--theme-panel-card-bg));
        font-size: 16px;
        line-height: 24px;
    }
    .portal-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
    }
    .portal-actions p {
        margin: 0;
    }
    .portal-return {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border: 1px solid var(--theme-panel-text-muted);
        border-radius: 8px;
        background: var(--theme-panel-card-bg);
        font-size: 14px;
        line-height: 20px;
    }
    .portal-return:disabled {
        cursor: wait;
        opacity: 0.6;
    }
    .clear-all {
        padding: 8px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--theme-panel-action-text, var(--theme-panel-text));
        white-space: nowrap;
    }
    button:hover {
        opacity: 0.8;
    }
    button:focus-visible {
        outline: 2px solid var(--theme-brand-primary);
        outline-offset: 2px;
    }
    .booster-section {
        position: relative;
    }
    .booster-section :global(input) {
        accent-color: var(--theme-brand-primary);
    }
    [role="alert"] {
        color: var(--theme-panel-text);
    }
    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
    @media (max-width: 620px) {
        .game-settings-page {
            padding: 24px 16px 32px;
        }
    }
</style>
