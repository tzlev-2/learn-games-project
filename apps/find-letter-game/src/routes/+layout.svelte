<script lang="ts">
  import "./app.css";
  import { onMount } from "svelte";
  import { language } from "$lib/services/language";
  import { settingsSaveStatus } from "$lib/stores/settings.svelte";
  import { initializeBooster } from "$lib/services/booster-init";
  import { readHistory } from "$lib/stores/learning.svelte";
  import { BoosterContainer, getActiveProfile } from "learn-booster-kit";

  let { children } = $props();
  let ready = $state(false);

  onMount(() => {
    let mounted = true;
    void initializeBooster()
      .then(() => {
        if (!mounted) return;
        ready = true;
        const id = getActiveProfile()?.id;
        if (id) void readHistory(id);
      })
      .catch((error) => console.error(language.initializationError, error));
    return () => {
      mounted = false;
    };
  });
</script>

<svelte:head>
  <title>{language.pageTitle}</title>
</svelte:head>

<div
  class="flex h-screen flex-col overflow-hidden bg-gradient-to-br from-amber-50 via-white to-orange-50"
  dir="rtl"
>
  {#if settingsSaveStatus.error}<p role="alert">{language.saveError}</p>{/if}
  {@render children()}
</div>

<!-- Container לחיזוקים — מציג סרטונים/אנימציות מעל המסך כשצריך -->
<div class="relative z-[9999] pointer-events-none">
  {#if ready}<BoosterContainer />{/if}
</div>
