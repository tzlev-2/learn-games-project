<script lang="ts">
  import { base } from "$app/paths";
  import { toBoardCard } from "../content/board-card";
  import {
    currentProvider,
    currentSelection,
    currentProviderSettings,
    settings,
    settingsSaveStatus,
  } from "../stores/settings.svelte";
  import { language } from "../services/language";
  import { loadFeedback } from "../utils/sound";
  import { PILOT_PATH } from "../offline/cache";
  import { inspectShell } from "../offline/shell";
  import { inspectAudio } from "../offline/media";
  import { audioPlan, audioSummary, type AudioPlan } from "../offline/plan";
  import { offline as t } from "./language";

  const plan = $derived.by(() => {
    const provider = currentProvider();
    const deck = provider.generateDeck(currentSelection(), currentProviderSettings());
    return audioPlan(
      deck.map((item) => toBoardCard(provider, item)),
      settings.voiceEnabled,
    );
  });

  let report = $state.raw<Awaited<ReturnType<typeof inspect>>>();
  let busy = $state<"prepare" | "check">();
  let done = $state(0);
  let request = 0;

  async function inspect(selected: AudioPlan, prepare: boolean, id: number) {
    const shell = await inspectShell(prepare);
    const audio = await inspectAudio(
      selected,
      prepare && shell === "ready",
      (count) => {
        if (id === request) done = count;
      },
      () => id === request,
    );
    if (prepare && id === request && shell === "ready") await loadFeedback();
    const summary = audioSummary(selected, audio.available);
    return {
      selected,
      shell,
      summary,
      storageError: audio.storageError,
      ready: shell === "ready" && summary.ready && !audio.storageError,
    };
  }

  async function run(selected: AudioPlan, prepare: boolean) {
    const id = ++request;
    busy = prepare ? "prepare" : "check";
    done = 0;
    const result = await inspect(selected, prepare, id);
    if (id !== request) return;
    report = result;
    busy = undefined;
  }

  // גם אם ההכנה הקודמת הסתיימה באיחור, החיווי מתייחס רק לבחירה הנוכחית.
  $effect(() => {
    if (base !== PILOT_PATH) return;
    const selected = plan;
    void run(selected, false);
    return () => {
      request++;
    };
  });
</script>

{#if base === PILOT_PATH}
  <section class="grid gap-3 text-start text-base" aria-label={t.title} dir="rtl">
    <h3 class="text-lg font-bold">{t.title}</h3>
    <p>{t.details}</p>
    <div role="status" class="grid gap-1">
      {#if settingsSaveStatus.error}
        <p>{language.saveError}</p>
      {:else if busy === "prepare"}
        <strong>{t.preparing(done, plan.urls.length)}</strong>
        <progress class="w-full" value={done} max={plan.urls.length} aria-label={t.prepare}></progress>
      {:else if busy || !report || report.selected !== plan}
        <p>{t.checking}</p>
      {:else}
        <strong class={report.ready ? "text-teal-800" : "text-amber-900"}>
          {report.ready ? t.ready : t.partial}
        </strong>
        <p>{t.shell[report.shell]}</p>
        <p>{t.feedback(report.summary.feedback)}</p>
        {#if !plan.cards}
          <p>{t.empty}</p>
        {:else if plan.voice}
          <p>
            {t.recordings(
              plan.cards - report.summary.missing.length - plan.unmapped.length,
              plan.cards,
            )}
          </p>
        {:else}
          <p>{t.voiceOff}</p>
        {/if}
        {#if report.storageError}
          <p>{t.storage}</p>
        {:else if report.summary.missing.length || report.summary.feedback < plan.feedback.length}
          <p>{t.missing} <bdi>{report.summary.missing.join(", ")}</bdi></p>
        {/if}
        {#if plan.unmapped.length}
          <p>{t.unmapped} <bdi>{plan.unmapped.join(", ")}</bdi></p>
        {/if}
      {/if}
    </div>
    <div class="flex flex-wrap gap-2">
      <button
        type="button"
        class="min-h-11 rounded-xl bg-teal-800 px-4 py-2 font-bold text-white disabled:opacity-60"
        disabled={!!busy ||
          !!settingsSaveStatus.error ||
          !plan.cards ||
          report?.shell === "unsupported"}
        onclick={() => run(plan, true)}>{t.prepare}</button
      >
      <button
        type="button"
        class="min-h-11 rounded-xl border border-teal-800 px-4 py-2 font-bold text-teal-900 disabled:opacity-60"
        disabled={!!busy}
        onclick={() => run(plan, false)}>{t.check}</button
      >
    </div>
    <p class="text-sm">{t.limits}</p>
  </section>
{/if}
