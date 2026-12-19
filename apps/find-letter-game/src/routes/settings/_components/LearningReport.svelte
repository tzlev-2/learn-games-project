<script lang="ts">
	import { onMount } from 'svelte';
	import { addProfilesListener, getActiveProfile } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	import { reviewQueue, summarize, type History } from 'learning-core';
	import { readHistory, setTracking, setAdaptive, clearHistory, storageStatus } from '$lib/stores/learning.svelte';

	const t = language.learning;
	let profile = $state(getActiveProfile());
	let history = $state.raw<History>();
	let selected = $state('');
	let confirming = $state(false);
	let busy = $state(true);
	let failed = $state(false);
	let version = 0;
	const sessions = $derived(new Map(history?.questions.map(q => [q.session, q.at])));
	const rows = $derived(summarize(history?.questions.filter(q => !selected || q.session === selected) ?? []));
	const review = $derived([...new Set(reviewQueue(history?.questions ?? []).map(r => r.target.display))]);

	async function load(action?: 'toggle' | 'adaptive' | 'clear') {
		if (!profile) return;
		const id = profile.id;
		const request = ++version;
		busy = true;
		confirming = false;
		const ok = action === 'clear' ? await clearHistory(id)
			: action === 'adaptive' ? await setAdaptive(id, !history?.adaptive)
			: action === 'toggle' ? await setTracking(id, !history?.enabled) : true;
		const data = await readHistory(id);
		if (request !== version) return;
		history = data;
		failed = !ok || !data;
		if (ok && data && action) storageStatus.failed = false;
		if (action === 'clear') selected = '';
		busy = false;
	}

	onMount(() => {
		void load();
		return addProfilesListener(() => {
			const next = getActiveProfile();
			if (next?.id !== profile?.id) {
				history = undefined;
				selected = '';
				profile = next;
				void load();
			} else profile = next;
		});
	});
</script>

{#if profile}
	<details>
		<summary>{t.title} · <bdi>{profile.name}</bdi>
			{#if history}<span class:active={history.enabled}>{history.enabled ? t.active : t.off}</span>{/if}
		</summary>
		<p>{t.guide}</p>
		{#if history}
			<button type="button" disabled={busy} onclick={() => load('toggle')}>
				{history.enabled ? t.pause : t.start}
			</button>
			{#if history.enabled}
				<label>
					<input type="checkbox" checked={history.adaptive ?? false} disabled={busy}
						onchange={() => load('adaptive')} />
					{t.adaptive}
				</label>
				<p>{t.explanation}</p>
			{/if}
			{#if sessions.size}
				<select aria-label={t.title} bind:value={selected}>
					<option value="">{t.all}</option>
					{#each [...sessions].reverse() as [id, at]}
						<option value={id}>{new Date(at).toLocaleString('he-IL')}</option>
					{/each}
				</select>
				{#if !selected && review.length}<p class="review">{t.hint} <strong>{review.join(' · ')}</strong></p>{/if}
				<p>{t.note}</p>
				<div class="scroll">
					<table>
						<thead><tr><th>{t.target}</th><th>{t.first}</th><th>{t.corrected}</th><th>{t.errors}</th></tr></thead>
						<tbody>
							{#each rows as row}
								<tr>
									<th><b>{row.label}</b><small>{row.size} {t.cards} · {row.voice ? t.voice : t.silent}</small></th>
									<td dir="ltr">{row.first} / {row.total}</td>
									<td>{row.corrected}</td>
									<td>{#each [...row.mistakes] as [label, count]}<b>{label}</b> ×{count} {/each}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<p>{t.empty}</p>
			{/if}
		{/if}
		{#if sessions.size || failed}
			{#if confirming}
				<p>{t.confirm}</p>
				<button type="button" onclick={() => confirming = false}>{t.cancel}</button>
				<button type="button" class="danger" onclick={() => load('clear')}>{t.yes}</button>
			{:else}
				<button type="button" class="danger" disabled={busy} onclick={() => confirming = true}>{t.remove}</button>
			{/if}
		{/if}
	</details>
	{#if failed || storageStatus.failed}<p role="alert">{t.error}</p>{/if}
{/if}

<style>
	label { display:flex; gap:.6rem; align-items:center; font-weight:700; padding:.75rem 0 }
	input { width:1.3rem; height:1.3rem }
	details { background:white; border:1px solid #bfdbfe; border-radius:1rem; padding:1rem; color:#183358; min-width:0 }
	summary { font-size:1.15rem; font-weight:800; cursor:pointer }
	span { display:inline-block; padding:.1rem .7rem; border-radius:1rem; background:#edf2f7; font-size:.9rem }
	.active { background:#dcfce7; color:#166534 }
	p { margin:.75rem 0; line-height:1.5 }
	button, select { margin:.3rem 0 .3rem .5rem; border-radius:.7rem; padding:.6rem .9rem; font-weight:700; cursor:pointer; max-width:100% }
	button { background:#1e40af; color:white }
	select { border:1px solid #94a3b8 }
	.danger, [role=alert] { background:#fff1f2; color:#9f1239 }
	.review { background:#fef3c7; padding:.6rem; border-radius:.6rem }
	strong, b { font-size:1.6rem; line-height:1.6 }
	.scroll { overflow:auto; max-height:45vh }
	table { width:100%; text-align:center; border-collapse:collapse }
	th, td { padding:.45rem; border-bottom:1px solid #e2e8f0 }
	thead { background:#eff6ff; position:sticky; top:0 }
	small { display:block; font-weight:400 }
</style>
