<script lang="ts">
    import type { BoosterInput } from "./booster-input";
    import type { Snippet } from "svelte";
    import type { AppListItem, Config } from "../../types";
    import { language } from "../language";
    import CheckIcon from "../primitives/icons/CheckIcon.svelte";
    import ProfileBar from "./ProfileBar.svelte";
    import OverlayTimerSettings from "./OverlayTimerSettings.svelte";

    let {
        config = $bindable(),
        displayTime = $bindable(),
        showProfiles,
        boosterInput,
        hideTurnsPerReward = false,
        isNotFullyKiosk,
        disabledAppMode,
        appListPromise,
        getConfig,
        onApply,
        onSave,
        showVideo,
        embedStatus,
        boardField,
    }: {
        config: Config;
        displayTime: number;
        showProfiles: boolean;
        hideTurnsPerReward?: boolean;
        boosterInput?: BoosterInput;
        isNotFullyKiosk: boolean;
        disabledAppMode: boolean;
        appListPromise: Promise<AppListItem[]>;
        getConfig: () => Config;
        onApply: (config: Config) => void;
        onSave: () => Promise<boolean>;
        showVideo: () => void;
        embedStatus?: Snippet;
        boardField?: Snippet;
    } = $props();
    const text = language.booster;
</script>

<div class="embedded">
    <section class="booster-fields" aria-label={text.title}>
        <h2>{text.title}</h2>
        {#if showProfiles}<ProfileBar
                {getConfig}
                {onApply}
                {onSave}
                panel={true}
            />{/if}
        <div class="form-field">
            <label for="mode">{text.rewardType}</label>
            <select id="mode" bind:value={config.rewardType}>
                <option value="video">{text.video}</option>
                <option value="app" disabled={disabledAppMode}
                    >{text.app}</option
                >
                <option value="site">{text.site}</option>
                <option value="board">{text.board}</option>
            </select>
            <p class="field-help">{text.rewardHelp}</p>
        </div>
        <div class="field-pair">
            {#if !hideTurnsPerReward}
                <div class="form-field">
                    <label for="turnsPerVideo">{text.turns}</label>
                    {#if boosterInput}
                        {@render boosterInput({
                            id: "turnsPerVideo", label: text.turns,
                            field: "turnsPerReward", value: config.turnsPerReward,
                            oncommit: (n) => { config.turnsPerReward = n; }
                        })}
                    {:else}
                        <input
                            id="turnsPerVideo"
                            type="number"
                            bind:value={config.turnsPerReward}
                            min="1"
                            dir="ltr"
                        />
                    {/if}
                    <p class="field-help">{text.turnsHelp}</p>
                </div>
            {/if}
            <div class="form-field">
                <label for="displayTime">{text.duration}</label>
                {#if boosterInput}
                    {@render boosterInput({
                        id: "displayTime", label: text.duration,
                        field: "rewardDisplayDurationMs", value: Math.round(displayTime * 1000),
                        oncommit: (n) => { displayTime = n / 1000; }
                    })}
                {:else}
                    <input
                        id="displayTime"
                        type="number"
                        bind:value={displayTime}
                        min="1"
                        dir="ltr"
                    />
                {/if}
                <p class="field-help">{text.durationHelp}</p>
            </div>
        </div>
        {#if config.rewardType === "video"}
            <div class="form-field">
                <label for="videoSource">{text.source}</label>
                <select id="videoSource" bind:value={config.video.source}>
                    <option value="local" disabled={isNotFullyKiosk}
                        >{text.local}</option
                    >
                    <option value="google-drive">Google Drive</option>
                    <option value="youtube" disabled>YouTube</option>
                </select>
                <p class="field-help">{text.sourceHelp}</p>
            </div>
            {#if config.video.source === "google-drive"}
                <div class="form-field">
                    <label for="folderId">{text.folder}</label>
                    <input
                        id="folderId"
                        type="text"
                        bind:value={config.video.googleDriveFolderUrl}
                        placeholder={text.folderPlaceholder}
                        dir="ltr"
                        class="url-field"
                    />
                    <p class="field-help">{text.folderHelp}</p>
                </div>
            {/if}
            <div class="progress-row">
                <div>
                    <label for="hideProgress">{text.hideProgress}</label>
                    <p class="field-help">{text.hideProgressHelp}</p>
                </div>
                <label class="checkbox-target"
                    ><input
                        id="hideProgress"
                        type="checkbox"
                        bind:checked={config.video.hideProgressBar}
                        aria-label={text.hideProgress}
                    />
                    {#if config.video.hideProgressBar}
                        <span class="checkmark" aria-hidden="true"><CheckIcon size={20} /></span>
                    {/if}
                </label>
            </div>
        {:else if config.rewardType === "site"}
            <div class="form-field">
                <label for="boosterUrl">{text.siteUrl}</label>
                <input
                    id="boosterUrl"
                    type="url"
                    bind:value={config.booster.siteUrl}
                    placeholder="https://example.com"
                    dir="ltr"
                    inputmode="url"
                />
                <p class="field-help">{text.siteHelp}</p>
                {@render embedStatus?.()}
            </div>
        {:else if config.rewardType === "board"}
            <div class="form-field">
                {@render boardField?.()}
                {@render embedStatus?.()}
            </div>
        {:else if config.rewardType === "app"}
            <div class="form-field">
                <label for="appName">{text.appName}</label>
                <select id="appName" bind:value={config.app.packageName}>
                    {#await appListPromise}<option>{text.loadingApps}</option>
                    {:then appList}
                        {#each appList as app (app.package)}<option
                                value={app.package}>{app.label}</option
                            >
                        {:else}<option disabled>{text.noApps}</option>{/each}
                    {/await}
                </select>
                <label for="appNameText">{text.packageName}</label>
                <input
                    id="appNameText"
                    type="text"
                    bind:value={config.app.packageName}
                    placeholder="com.example.app"
                    dir="ltr"
                />
                <p class="field-help">{text.appHelp}</p>
            </div>
        {/if}
        {#if !isNotFullyKiosk}<div class="form-field overlay-settings">
                <h3>{text.overlay}</h3>
                <OverlayTimerSettings />
            </div>{/if}
        <div id="show-example" class="form-field">
            <button type="button" class="preview-button" onclick={showVideo}
                >{text.preview}</button
            >
            <p class="field-help">{text.previewHelp}</p>
        </div>
    </section>
</div>

<style>
    .embedded {
        display: grid;
        gap: 24px;
        color: var(--theme-panel-text);
    }
    .embedded > * {
        margin-block: 0;
    }
    .booster-fields {
        display: grid;
        gap: 16px;
        min-width: 0;
        padding: 20px;
        border: 0;
        border-radius: 16px;
        background: var(--theme-panel-card-bg);
    }
    .booster-fields h2,
    .booster-fields h3 {
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 700;
    }
    .form-field {
        display: grid;
        align-content: start;
        gap: 8px;
        min-width: 0;
    }
    .booster-fields label {
        display: block;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
    }
    .field-help {
        margin: 0;
        color: var(--theme-panel-text-muted);
        font-size: 14px;
        line-height: 20px;
    }
    .field-pair {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
    }
    .embedded input:not([type="checkbox"]),
    .embedded select {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        height: 44px;
        padding: 9px 12px;
        border: 1px solid
            var(--theme-panel-control-border, var(--theme-panel-card-border));
        border-radius: 8px;
        background: var(--theme-panel-field-bg);
        color: var(--theme-panel-field-text);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
    }
    .embedded select {
        padding-inline-end: 32px;
    }
    .embedded option {
        background: var(--theme-panel-option-bg, var(--theme-surface-elevated));
        color: var(--theme-panel-field-text);
    }
    .embedded input::placeholder {
        color: var(--theme-panel-text-muted);
        opacity: 1;
    }
    .embedded .field-pair input {
        text-align: center;
    }
    .embedded .url-field {
        font-size: 14px;
        text-align: start;
    }
    .progress-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: 48px;
    }
    .progress-row > div {
        flex: 1;
    }
    .progress-row > div > label {
        font-size: 18px;
        line-height: 28px;
        font-weight: 700;
    }
    .embedded .checkbox-target {
        position: relative;
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        margin-inline-end: -10px;
        cursor: pointer;
    }
    .embedded input[type="checkbox"] {
        appearance: none;
        position: static;
        width: 24px;
        height: 24px;
        margin: 0;
        border: 2px solid var(--theme-panel-text-muted);
        border-radius: 4px;
        background: transparent;
        accent-color: var(--theme-brand-primary);
        cursor: pointer;
    }
    .embedded input[type="checkbox"]:checked {
        border-color: var(--theme-brand-primary);
        background-color: var(--theme-brand-primary);

    }
    .checkmark {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--theme-text-on-brand);
        pointer-events: none;
    }
    .embedded .preview-button {
        width: 100%;
        min-height: 44px;
        padding: 8px 16px;
        border: 1px solid var(--theme-panel-card-border);
        border-radius: 8px;
        background: var(--theme-panel-field-bg);
        color: var(--theme-panel-field-text);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
        cursor: pointer;
    }
    .embedded .preview-button:hover {
        opacity: 0.8;
    }
    .embedded input:focus-visible,
    .embedded select:focus-visible,
    .embedded button:focus-visible {
        outline: 2px solid var(--theme-brand-primary);
        outline-offset: 2px;
        box-shadow: none;
    }
    .embedded .overlay-settings :global(.text-slate-700) {
        color: var(--theme-panel-text);
    }
    .embedded .overlay-settings :global(.text-slate-500),
    .embedded .overlay-settings :global(.text-slate-400) {
        color: var(--theme-panel-text-muted);
    }
    .embedded
        .overlay-settings
        :global(button:not(.size-btn):not(.action-btn)) {
        background: var(--theme-panel-field-bg);
        color: var(--theme-panel-field-text);
    }
    .embedded .overlay-settings :global(input) {
        accent-color: var(--theme-brand-primary);
    }
</style>
