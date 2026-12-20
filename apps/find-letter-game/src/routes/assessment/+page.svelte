<script lang="ts">
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import { AdminGate, getActiveProfile } from 'learn-booster-kit';
  import { assessmentText as t } from '$lib/services/language';
  import { initializeBooster } from '$lib/services/booster-init';
  import { baseline } from '$lib/stores/assessment';
  import { decide, replay, response, type Action } from 'learning-engine';
  import { reading } from 'learning-engine/reading';

  let guarded = $state(false);
  let ready = $state(false),
    busy = $state(false),
    failed = $state(false),
    running = $state(false);
  let manual = $state(false),
    assisted = $state(false),
    reveal = $state(false),
    teacher = $state(false);
  let audioError = $state(false),
    reminder = $state(false),
    repeats = 0,
    since = 0;
  let owner = $state('');
  let speech = 0;
  const events = $derived($baseline.history?.events ?? []);
  const session = $derived(events.at(-1)?.session);
  const progress = $derived(
    replay(
      events.filter((e) => e.session === session),
      reading
    )
  );
  const decision = $derived(progress && decide(progress, reading));
  const task = $derived(decision?.kind === 'task' ? decision : undefined);
  const active = $derived(running && owner === $baseline.profile?.id);
  const audioChoices = $derived(task?.skill === 'decoding');

  function stop() {
    speech++;
    window.speechSynthesis?.cancel();
  }
  function speak(text: string) {
    stop();
    const id = speech;
    audioError = false;
    try {
      const phrase = new SpeechSynthesisUtterance(text);
      phrase.lang = 'he-IL';
      phrase.rate = 0.86;
      phrase.onerror = () => {
        if (id === speech) audioError = true;
      };
      window.speechSynthesis.speak(phrase);
    } catch {
      audioError = true;
    }
  }
  onMount(() => {
    let live = true;
    let disconnect: (() => void) | undefined;
    void initializeBooster()
      .then(async () => {
        if (!live) return;
        disconnect = baseline.connect();
        await baseline.load();
        if (live) ready = true;
      })
      .catch(() => (failed = true));
    return () => {
      live = false;
      disconnect?.();
      stop();
    };
  });
  $effect(() => {
    if (active && task) {
      guarded = true;
      const unlock = setTimeout(() => (guarded = false), 350);
      const timer = setTimeout(() => (reminder = true), 20000);
      return () => {
        clearTimeout(timer);
        clearTimeout(unlock);
      };
    }
  });
  async function save(action: Action) {
    if (busy || owner !== getActiveProfile()?.id) return false;
    busy = true;
    stop();
    const ok = await baseline
      .startSession({
        resumeId: action.type === 'assessment.start' ? undefined : session,
        afterId: events.at(-1)?.id ?? null
      })
      .emit(action);
    busy = false;
    failed = !ok;
    return ok && owner === getActiveProfile()?.id;
  }
  function show() {
    reveal = assisted = reminder = audioError = false;
    teacher = false;
    repeats = 0;
    since = performance.now();
    running = true;
    if (task && !manual) speak(task.item.speech);
  }
  async function begin() {
    owner = getActiveProfile()?.id ?? '';
    if (!progress || decision?.kind === 'finish') {
      if (
        !(await save({
          type: 'assessment.start',
          data: {
            version: 1,
            curriculum: reading.id,
            seed: crypto.getRandomValues(new Uint16Array(1))[0]
          }
        }))
      )
        return;
    } else if (
      progress.paused &&
      !(await save({ type: 'assessment.resume', data: { step: progress.responses.length } }))
    )
      return;
    show();
  }
  async function answer(choice: number) {
    if (!progress || !task || busy || guarded) return;
    const action = response(progress, task, {
      choice,
      manual,
      assisted,
      repeats,
      elapsed: Math.round(performance.now() - since)
    });
    if (await save(action)) show();
  }
  async function interrupt(end: boolean) {
    if (
      progress &&
      (await save({
        type: end ? 'assessment.finish' : 'assessment.pause',
        data: { step: progress.responses.length }
      }))
    ) {
      teacher = reveal = false;
    }
  }
</script>

<svelte:head><title>{t.title}</title></svelte:head>
<main dir="rtl">
  <header>
    <strong>{t.title}</strong>
    {#if active && task}
      <button disabled={busy} onclick={() => interrupt(false)}>Ⅱ {t.pause}</button>
    {:else}<a href={base + '/'}>{t.home}</a>{/if}
  </header>
  {#if failed || $baseline.failed || (ready && session && !progress)}
    <p role="alert">{t.saveError}</p>
    <a href={base + '/'}>{t.home}</a>
  {:else if !ready}<p>{t.loading}</p>
  {:else if !$baseline.history?.enabled}<p>{t.local}</p>
  {:else if !active}
    <section>
      <span class="symbol" aria-hidden="true">📖</span>
      <h1>{$baseline.profile?.name}</h1>
      <p>{t.intro}</p>
      <p>{t.preview}</p>
      <button onclick={() => speak(t.example)}>{t.sample}</button>
      {#if audioError}<p role="alert">{t.audioError}</p>{/if}
      <label><input type="checkbox" bind:checked={manual} /> {t.manual}</label>
      <button class="primary" disabled={busy} onclick={begin}
        >{!progress ? t.start : decision?.kind === 'finish' ? t.again : t.resume}</button
      >
    </section>
  {:else if decision?.kind === 'finish'}
    <section>
      <span class="symbol">🌟</span>
      <h1>{t.done}</h1>
      <a href={base + '/'}>{t.home}</a>
    </section>
  {:else if decision?.kind === 'pause'}
    <section>
      <h1>{t.paused}</h1>
      <p>{t.breakHint}</p>
      <button class="primary" disabled={busy} onclick={begin}>{t.resume}</button>
      <AdminGate onUnlock={() => interrupt(true)}
        ><button disabled={busy}>{t.finish}</button></AdminGate
      >
    </section>
  {:else if task}
    <section>
      {#key task.item.id}
        <h1 class:word={task.skill === 'words' || audioChoices}>{task.item.prompt}</h1>
        {#if audioChoices}<p>{t.audioTask}</p>{/if}
        {#if !manual}<button
            onclick={() => {
              if (task) {
                repeats++;
                speak(task.item.speech);
              }
            }}>◀ {t.speak}</button
          >{/if}
        {#if audioError && !manual}<p role="alert">{t.audioError}</p>{/if}
        <div
          class="gridbox"
          class:four={task.options.length === 4}
          style:--count={task.options.length}
        >
          {#each task.options as option, i}
            {#if audioChoices}
              <div class="sound">
                <button disabled={manual} onclick={() => speak(option)}>{t.listen} {i + 1}</button>
                <button
                  class="primary"
                  disabled={busy || reveal || guarded || (!manual && audioError)}
                  onclick={() => answer(i)}>{t.choose} {i + 1}</button
                >
              </div>
            {:else}
              <button
                class="tile"
                disabled={busy || reveal || guarded || (!manual && audioError)}
                onclick={() => answer(i)}>{option}</button
              >
            {/if}
          {/each}
        </div>
      {/key}
      {#if reminder}<p>{t.remind}</p>{/if}
      {#if teacher}
        <label><input type="checkbox" bind:checked={assisted} /> {t.help}</label>
        <label><input type="checkbox" bind:checked={manual} onchange={stop} /> {t.manual}</label>
        <button
          onclick={() => {
            reveal = !reveal;
            manual = true;
            stop();
            if (!reveal) since = performance.now();
          }}>{reveal ? t.hide : t.show}</button
        >
        {#if reveal}<p>{task.item.speech} {audioChoices ? task.options.join(' · ') : ''}</p>{/if}
        <button disabled={busy} onclick={() => answer(-1)}>{t.skip}</button>
        <button disabled={busy} onclick={() => interrupt(true)}>{t.finish}</button>
      {:else}
        <AdminGate onUnlock={() => (teacher = true)}><button>{t.teacher}</button></AdminGate>
      {/if}
    </section>
  {/if}
</main>

<style>
  main {
    overflow: auto;
    flex: 1;
    background: linear-gradient(155deg, #effbf9, #fffaf1);
    color: #163d4b;
    text-align: center;
    padding: clamp(0.65rem, 3vw, 2rem);
  }
  header,
  section {
    width: min(100%, 58rem);
    margin: auto;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #cadddf;
    padding-bottom: 0.65rem;
  }
  section {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 1rem;
    padding: 4vh 0;
  }
  h1,
  p {
    width: 100%;
    margin: 0;
  }
  h1 {
    font-size: clamp(1.6rem, 5vw, 3rem);
    font-weight: bold;
  }
  .word,
  .symbol {
    font-size: clamp(3rem, 9vw, 6rem);
    line-height: 1.55;
  }
  button,
  a,
  label {
    background: white;
    border: 2px solid #b5d6d4;
    border-radius: 1rem;
    padding: 0.75rem 1rem;
    cursor: pointer;
    font-weight: 600;
    min-height: 48px;
  }
  .primary {
    background: #08665f;
    color: white;
    border-color: #08665f;
  }
  .gridbox {
    display: grid;
    width: 100%;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    gap: clamp(0.5rem, 2vw, 1.3rem);
    margin: 2vh 0;
  }
  .tile {
    min-height: clamp(7rem, 25vh, 14rem);
    font-size: clamp(2.6rem, 9vw, 6rem);
    box-shadow: 0 6px #cae1df;
    padding: 0;
    line-height: 1.55;
  }
  .sound {
    display: grid;
    gap: 0.7rem;
  }
  button:active {
    transform: translateY(3px);
  }
  button:disabled {
    opacity: 0.55;
  }
  @media (max-width: 680px) {
    .four {
      grid-template-columns: 1fr 1fr;
    }
    .tile {
      min-height: 17vh;
    }
    .sound button {
      padding: 0.5rem 0.1rem;
    }
  }
</style>
