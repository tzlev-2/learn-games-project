<script lang="ts">
  import { encode } from 'uqr';
  import { lang as t, dateText } from '$lib/language';

  let { token, expiresAt }: { token: string; expiresAt: number } = $props();
  // האסימון נמצא אחרי # ולכן אינו נשלח בבקשת הדף. אתר המורים מפנה לאתר המשחקים.
  const url = $derived(location.origin + '/pair#' + token);
  const code = $derived(encode(url, { ecc: 'M', border: 4 }));
  const cells = $derived(
    code.data.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  );
  let status = $state('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      status = t.linkCopied;
    } catch {
      status = t.copyFailed;
    }
  }
</script>

<div class="notice stack">
  <svg viewBox="0 0 {code.size} {code.size}" role="img" aria-label={t.qr}>
    <rect width="100%" height="100%" fill="white" />
    <path d={cells} fill="black" />
  </svg>
  <label
    >{t.linkLabel}<input
      readonly
      dir="ltr"
      value={url}
      onclick={(e) => e.currentTarget.select()}
    /></label
  >
  <button class="primary" onclick={copy}>{t.copyLink}</button>
  <p role="status">{status}</p>
  <p>{t.linkOnce} {dateText(expiresAt)}</p>
</div>

<style>
  svg {
    inline-size: min(15rem, 100%);
    margin-inline: auto;
    shape-rendering: crispEdges;
  }
</style>
