<script lang="ts">
  import "./app.css";
  import { onMount } from "svelte";
  import { language } from "$lib/services/language";
  import { settingsSaveStatus } from "$lib/stores/settings.svelte";
  import { initializeBooster } from "$lib/services/booster-init";
  import { connectTeacher, device, hasTeacher } from "$lib/services/teacher.svelte";
  import { learning } from "$lib/stores/learning";
  import { BoosterContainer } from "learn-booster-kit";

  let { children } = $props();
  let ready = $state(false);

  onMount(() => {
    let mounted = true;
    const disconnect = connectTeacher();
    void initializeBooster()
      .then(() => {
        if (!mounted) return;
        ready = true;
        void learning.load();
      })
      .catch((error) => console.error(language.initializationError, error));
    return () => {
      mounted = false;
      disconnect?.();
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
  {#if hasTeacher && !device.loaded}
    <p role="status" class="p-6">{language.loadingLabel}</p>
  {:else}
    {@render children()}
  {/if}
</div>

<!-- Container לחיזוקים — מציג סרטונים/אנימציות מעל המסך כשצריך -->
<div class="relative z-[9999] pointer-events-none">
  {#if ready}<BoosterContainer />{/if}
</div>
