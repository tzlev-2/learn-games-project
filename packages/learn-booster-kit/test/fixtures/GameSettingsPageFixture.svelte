<script lang="ts">
    import type { Config } from "../../src/types";
    import type {
        GameSettingsHandle,
        GameSettingsScope,
    } from "../../src/lib/config/game-settings";
    import GameSettingsPage from "../../src/ui/components/GameSettingsPage.svelte";
    import GameSettingsControlsFixture from "./GameSettingsControlsFixture.svelte";
    import SettingsIcon from "../../src/ui/primitives/icons/SettingsIcon.svelte";
    import GameShell from "../../src/ui/shell/GameShell.svelte";

    let {
        settings,
        config,
        showTitleIcon = false,
        hideTurnsPerReward,
        basePath,
    }: {
        settings: GameSettingsHandle<{ cooldownMs: number; choices: number }>;
        config: Config;
        showTitleIcon?: boolean;
        hideTurnsPerReward?: boolean;
        basePath?: string;
    } = $props();
</script>

<div style="height: 480px; background: #1e293b" data-theme="slate">
    <GameShell layout="fill" background="none">
        <div style="height: 100%; display: flex; flex-direction: column">
            <GameSettingsPage
                title="Settings fixture"
                titleIcon={showTitleIcon ? headingIcon : undefined}
                {settings}
                {config}
                {hideTurnsPerReward}
                {basePath}
                onBack={() => {}}
                handleShowVideo={() => {}}
            >
                {#snippet gameSection(scope: GameSettingsScope)}
                    <GameSettingsControlsFixture {scope} {settings} />
                {/snippet}
            </GameSettingsPage>
        </div>
    </GameShell>
</div>

{#snippet headingIcon()}<SettingsIcon size="1em" />{/snippet}
