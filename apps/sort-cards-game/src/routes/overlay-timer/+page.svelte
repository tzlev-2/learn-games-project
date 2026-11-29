<script lang="ts">
  import { OverlayTimerPage } from 'learn-booster-kit';
  import { base } from '$app/paths';
  import { goto } from '$app/navigation';
</script>

<OverlayTimerPage onUnavailable={() => void goto(`${base}/`, { replaceState: true })} />
