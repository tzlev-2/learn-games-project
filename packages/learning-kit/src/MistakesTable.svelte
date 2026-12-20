<script lang="ts">
	import { t } from './language';
	import { summarize, type Question } from 'learning-core';
	let { questions }: { questions: readonly Question[] } = $props();
	const rows = $derived(summarize(questions));
</script>

<div class="scroll">
	<table>
		<thead><tr><th>{t.target}</th><th>{t.first}</th><th>{t.corrected}</th><th>{t.errors}</th></tr></thead
		>
		<tbody>
			{#each rows as row}
				<tr>
					<th
						><b>{row.label}</b><small
							>{row.context ?? ''}
							{#if row.size}{row.size} {t.cards}{/if}
							{#if row.voice !== undefined}· {row.voice ? t.voice : t.silent}{/if}</small
						></th
					>
					<td dir="ltr">{row.first} / {row.total}</td>
					<td>{row.corrected}</td>
					<td
						>{#each [...row.mistakes] as [label, count]}<b>{label}</b> ×{count}
						{/each}</td
					>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	b {
		font-size: 1.6rem;
		line-height: 1.6;
	}
	.scroll {
		overflow: auto;
		max-height: 45vh;
	}
	table {
		width: 100%;
		text-align: center;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0.45rem;
		border-bottom: 1px solid #e2e8f0;
	}
	thead {
		background: #eff6ff;
		position: sticky;
		top: 0;
	}
	small {
		display: block;
		font-weight: 400;
	}
</style>
