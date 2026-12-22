<script lang="ts">
  import { device } from "$lib/services/teacher.svelte";
  import { teacherText as t } from "$lib/services/language";
</script>

{#if device.issue}
  <p role="alert" class="text-center text-red-900">{t.error[device.issue]}</p>
{/if}
{#if device.connected}
  <p role="status" data-delivery={device.delivery} class="text-center text-sm text-slate-800">
    {device.tracking ? t.active : t.off}
    {#if device.writing}
      · {t.writing}
    {:else if device.delivery !== "idle"}
      · {t.delivery[device.delivery]}
    {:else if device.download === "loading"}
      · {t.checking}
    {:else if device.download === "offline" || device.download === "failed"}
      · {t.offline}
    {:else if device.tracking && !device.pending && !device.issue}
      · {t.saved}
    {/if}
    {#if device.pending > 0}
      · {t.waiting} <b data-pending>{device.pending}</b>
    {/if}
  </p>
{/if}
