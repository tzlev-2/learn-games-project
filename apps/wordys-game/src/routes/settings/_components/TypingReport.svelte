<script lang="ts">
	import type { typingRows } from 'learning-evaluators';
	import { language } from '$lib/services/language';
	const t = language.typing;
	let { rows }: { rows: ReturnType<typeof typingRows> } = $props();
	const display = (value: string) => (value === ' ' ? t.space : value || '—');
</script>

{#if rows.length}
	<details>
		<summary>{t.title} ({rows.length})</summary>
		<p>{t.timing}</p>
		<div>
			<table aria-label={t.title}>
				<thead
					><tr
						>{#each t.headings as heading}<th scope="col">{heading}</th>{/each}</tr
					></thead
				>
				<tbody>
					{#each rows as row}
						<tr>
							<th scope="row"><bdi>{row.word}</bdi></th>
							<td>{row.delay ?? '—'}</td>
							<td>{t[row.source]}</td>
							<td>{row.position}</td>
							<td><bdi>{display(row.removed)}</bdi></td>
							<td><bdi>{display(row.added)}</bdi></td>
							<td>{row.errorAt || '—'}</td>
							<td>{row.blocked ? t.blocked : row.correction ? t[row.correction] : t.accepted}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</details>
{/if}

<style>
	details {
		margin-block: 0.8rem;
	}
	summary {
		cursor: pointer;
		font-weight: bold;
	}
	div {
		overflow: auto;
		max-height: 22rem;
	}
	table {
		width: 100%;
		text-align: center;
	}
	th,
	td {
		padding: 0.5rem;
		border-bottom: 1px solid #bfdbfe;
	}
	thead th {
		position: sticky;
		top: 0;
		background: #e0efff;
	}
	bdi {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
