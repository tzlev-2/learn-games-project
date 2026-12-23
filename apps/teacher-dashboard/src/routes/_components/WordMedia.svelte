<script lang="ts">
  import { playAudioResult, speakTextResult } from 'learn-booster-kit';
  import { Volume2, Square } from '$lib/icons';
  import { lang as t, messages } from '$lib/language';
  import { createClient, mediaPath } from '$lib/api';
  import type { Workspace } from '$lib/contracts';
  import type { Word } from '$lib/words';
  let {
    workspace,
    expire,
    item,
    files: open
  }: {
    workspace: Workspace;
    expire: () => void;
    item: Word;
    /** כתובות ציבוריות של אוסף מוכן, במקום קבצים פרטיים של המורה. */
    files?: { image?: string; audio?: string };
  } = $props();
  let image = $state('');
  let audio = $state('');
  let imageError = $state('');
  let audioError = $state('');
  let playError = $state('');
  let playing = $state<AbortController>();

  $effect(() => {
    const api = createClient(() => expire());
    const files: string[] = [];
    image = open?.image ?? '';
    audio = open?.audio ?? '';
    imageError = audioError = playError = '';
    for (const kind of ['image', 'audio'] as const) {
      const ref = item[kind];
      if (!ref) continue;
      const path = mediaPath(workspace.id, ref);
      if (!path) {
        if (kind === 'image') imageError = t.badFile;
        else audioError = t.badFile;
        continue;
      }
      void api.file(path, kind).then((result) => {
        if (api.signal.aborted) return;
        if (!result.ok) {
          if (kind === 'image') imageError = messages[result.reason];
          else audioError = messages[result.reason];
          return;
        }
        const url = URL.createObjectURL(result.value);
        files.push(url);
        if (kind === 'image') image = url;
        else audio = url;
      });
    }
    return () => {
      api.close();
      playing?.abort();
      playing = undefined;
      files.forEach((url) => URL.revokeObjectURL(url));
    };
  });

  async function play() {
    if (playing) {
      playing.abort();
      return;
    }
    const job = new AbortController();
    playing = job;
    playError = '';
    const result = audio
      ? await playAudioResult(audio, { signal: job.signal })
      : await speakTextResult(item.spokenText?.trim() || item.vocalizedText?.trim() || item.text, {
          signal: job.signal,
          useFully: false
        });
    if (!job.signal.aborted && result.isErr() && result.error.kind !== 'cancelled')
      playError = audio ? t.badFile : t.noSpeech;
    if (playing === job) playing = undefined;
  }
</script>

<div class="media">
  {#if image}<img src={image} alt={item.text} onerror={() => (imageError = t.badFile)} />{/if}
  {#if item.audio}<small>{t.attached}</small>{/if}
  <button type="button" disabled={!!item.audio && !audio} onclick={play}>
    {#if playing}<Square />{t.stop}{:else}<Volume2 />{t.play}{/if}
  </button>
  {#if imageError || audioError || playError}<small role="alert"
      >{imageError || audioError || playError}</small
    >{/if}
</div>
