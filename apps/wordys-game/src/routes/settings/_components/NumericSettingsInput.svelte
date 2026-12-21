<script lang="ts">
	import { parseNumericDraft, type NumericSetting } from '$lib/stores/settings-schema';
	let {
		id,
		field,
		value,
		label,
		oncommit
	}: {
		id?: string;
		field: NumericSetting;
		value: number;
		label: string;
		oncommit: (value: number) => void;
	} = $props();
	let draft = $derived(
		String(field === 'hintDuration' || field === 'rewardDisplayDurationMs' ? value / 1000 : value)
	);
	const parsed = $derived(parseNumericDraft(field, draft));
	function commit() {
		if (parsed.isOk()) oncommit(parsed.value);
	}
</script>

<input
	{id}
	class="numeric-setting-input"
	type="text"
	inputmode={field === 'turnsPerReward' ? 'numeric' : 'decimal'}
	dir="ltr"
	aria-label={label}
	aria-invalid={parsed.isErr()}
	bind:value={draft}
	onblur={commit}
	onchange={commit}
/>
