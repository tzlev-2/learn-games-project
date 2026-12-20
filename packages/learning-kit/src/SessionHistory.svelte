<script lang="ts">
	import { t } from './language';
	let { sessions, selected = $bindable('') }: { sessions: Map<string, number>; selected?: string } =
		$props();
</script>

<select aria-label={t.title} bind:value={selected}>
	<option value="">{t.all}</option>
	{#each [...sessions].reverse() as [id, at], index}
		<option value={id}
			>{t.practice} {sessions.size - index} · {new Date(at).toLocaleString('he-IL')}</option
		>
	{/each}
</select>

<style>
	select {
		margin: 0.3rem 0 0.3rem 0.5rem;
		border-radius: 0.7rem;
		padding: 0.6rem 0.9rem;
		font-weight: 700;
		cursor: pointer;
		max-width: 100%;
	}
	select {
		border: 1px solid #94a3b8;
	}
</style>
