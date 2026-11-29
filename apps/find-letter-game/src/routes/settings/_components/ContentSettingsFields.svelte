<script lang="ts">
  import {
    SettingRow,
    Card,
    AxisSelector,
    type ProviderSelection,
  } from "learn-booster-kit";
  import { settingsHandle } from "$lib/stores/settings.svelte";
  import type { FindLetterSettings } from "$lib/stores/settings-schema";
  import { findLetterContent } from "$lib/content/game-content";
  import { language } from "$lib/services/language";

  let {
    values,
    onChange,
  }: {
    values: FindLetterSettings;
    onChange: (patch: Partial<FindLetterSettings>) => void;
  } = $props();
  const provider = $derived(
    findLetterContent.getProvider(values.contentProviderId),
  );
  const selection = $derived(
    values.contentSelections[provider.id] ?? provider.getDefaultSelection(),
  );
  const axisLabels = {
    selectAll: language.selectAllLabel,
    clearAll: language.clearAllLabel,
    reset: language.resetToDefaultLabel,
  };
  const axisCopy: Record<
    string,
    { header: string; hint: string; itemMinWidth: string }
  > = {
    letters: {
      header: language.letterSelectionHeader,
      hint: language.letterSelectionHint,
      itemMinWidth: "3.75rem",
    },
    vowels: {
      header: language.vowelSelectionHeader,
      hint: language.vowelSelectionHint,
      itemMinWidth: "5rem",
    },
  };
  function updateSelection(next: ProviderSelection) {
    onChange({
      contentSelections: { ...values.contentSelections, [provider.id]: next },
    });
  }
</script>

<div class="axes">
  {#each provider.selectionAxes as axis, index (axis.id)}
    {@const copy = axisCopy[axis.id]}
    <Card>
      <SettingRow
        label={copy?.header ?? axis.displayName}
        description={copy?.hint}
        key={index === 0 ? "contentSelections" : undefined}
        settings={settingsHandle}
        wide
        bare
      >
        {#snippet control()}
          <AxisSelector
            axes={[axis]}
            {selection}
            onchange={updateSelection}
            labels={axisLabels}
            enforceMinSelected
            defaultSelection={provider.getDefaultSelection()}
            itemMinWidth={copy?.itemMinWidth}
            class="fl-axis fl-axis-{axis.id}"
          />
        {/snippet}
      </SettingRow>
    </Card>
  {/each}
</div>

<style>
  .axes {
    position: relative;
    display: grid;
    gap: 1.25rem;
  }
  .axes :global(.heading) {
    border-bottom: 2px solid #fed7aa;
    padding-bottom: 0.5rem;
  }
  .axes :global(.setting-row strong) {
    color: #0f172a;
    font-size: 1.25rem;
    font-weight: 800;
  }
  .axes :global(.setting-row p) {
    color: #64748b;
    font-size: 0.85rem;
  }
  :global(.fl-axis-letters label[data-item-id] span) {
    font-size: 1.5rem;
    font-weight: 800;
  }
</style>
