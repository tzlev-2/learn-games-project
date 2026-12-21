<script lang="ts" generics="T extends object">
    import type { Snippet } from "svelte";
    import type { GameSettingsHandle } from "../../lib/config/game-settings";
    import OverriddenMark from "./OverriddenMark.svelte";

    let {
        label,
        controlId,
        description,
        key,
        settings,
        control,
        wide = false,
        bare = false,
        secondary = false,
    }: {
        label: string;
        controlId?: string;
        description?: string;
        key?: keyof T;
        settings?: GameSettingsHandle<T>;
        control: Snippet;
        wide?: boolean;
        bare?: boolean;
        secondary?: boolean;
    } = $props();
    const id = $props.id();
</script>

<div
    class={["setting-row", { wide, bare, secondary }]}
    role="group"
    aria-labelledby={`${id}-label`}
    aria-describedby={description ? `${id}-description` : undefined}
>
    <div class="copy">
        <div class="heading">
            {#if controlId}
                <strong id={`${id}-label`}><label for={controlId}>{label}</label></strong>
            {:else}
                <strong id={`${id}-label`}>{label}</strong>
            {/if}
            {#if settings && key !== undefined}<OverriddenMark
                    {key}
                    {settings}
                />{/if}
        </div>
        {#if description}<p id={`${id}-description`}>{description}</p>{/if}
    </div>
    <div class="control">{@render control()}</div>
</div>

<style>
    .setting-row {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 20px;
        border: 0;
        border-radius: 16px;
        background: var(--theme-panel-card-bg);
        color: var(--theme-panel-text);
        font-size: 16px;
        line-height: 24px;
        direction: rtl;
    }
    .copy {
        flex: 1;
        min-width: 0;
    }
    .heading {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 28px;
    }
    strong {
        flex: 1;
        min-width: max-content;
        font-size: 18px;
        line-height: 28px;
        font-weight: 700;
    }
    p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--theme-panel-text-muted);
    }
    .control {
        flex: none;
    }
    .wide {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }
    .wide .copy {
        flex: none;
        display: grid;
        gap: 12px;
    }
    .wide .control {
        width: 100%;
    }
    .bare {
        padding: 0;
        border-radius: 0;
        background: transparent;
        min-height: 48px;
    }
    .secondary strong {
        font-size: 16px;
        line-height: 24px;
        font-weight: 500;
    }
    @media (max-width: 620px) {
        .heading {
            flex-wrap: wrap;
            gap: 4px 8px;
        }
        strong {
            flex-basis: 100%;
            min-width: 0;
        }
    }
</style>
