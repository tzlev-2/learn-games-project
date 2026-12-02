<script lang="ts">
	import { parseNumericDraft } from '$lib/stores/settings-schema';
	let {
		field,
		value,
		label,
		oncommit
	}: {
		field: 'hintDuration' | 'hintCooldown';
		value: number;
		label: string;
		oncommit: (value: number) => void;
	} = $props();
	let draft = $derived(String(field === 'hintDuration' ? value / 1000 : value));
	const parsed = $derived(parseNumericDraft(field, draft));
	function commit() {
		if (parsed.isOk()) oncommit(parsed.value);
	}
</script>

<input
	class="numeric-setting-input"
	type="text"
	inputmode="decimal"
	aria-label={label}
	aria-invalid={parsed.isErr()}
	bind:value={draft}
	onblur={commit}
	onchange={commit}
/>
