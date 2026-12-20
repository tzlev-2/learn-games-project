<script lang="ts">
	import ActionIcon from './ActionIcon.svelte';
	import { createLearningTracker, LearningPanel } from '../src';
	import {
		act,
		available,
		cutTargets,
		initialSalad,
		salad,
		steps,
		type Action,
	} from 'learning-evaluators';
	import { lab as t, text } from './language';
	const tracker = createLearningTracker({
		gameId: 'salad',
		skillId: 'recipe',
		learner: () => ({ id: 'demo', name: text.demo }),
		evaluator: salad,
	});
	let recipe = $state.raw(initialSalad());
	let slicing = $state(false);
	let cursor = $state(10);
	let enabled = $state(false);
	$effect(() => {
		const next = !!$tracker.history?.enabled;
		if (enabled !== next) { enabled = next; reset(); }
	});
	let message = $state('');
	let session: ReturnType<typeof tracker.startSession> | undefined;
	const allowed = $derived(available(recipe));
	const current = $derived(allowed[0]);
	const cutting = $derived(current === 'cut' && slicing);
	const total = $derived(recipe.done.length + recipe.skipped.length);
	const prompt = $derived(
		!current
			? recipe.skipped.length
				? t.partial
				: t.complete
			: cutting
				? t.cut
				: total < 2
					? t.choose
					: t.next,
	);
	function reset() {
		recipe = initialSalad();
		session = undefined;
		slicing = false;
		cursor = 10;
		message = '';
	}
	function choose(action: Action, position?: number) {
		if (action === 'cut' && current === 'cut' && !slicing) {
			slicing = true;
			message = '';
			return;
		}
		session ??= tracker.startSession();
		const before = recipe;
		const step = current;
		recipe = act(recipe, action, position);
		message =
			action === 'hint'
				? t.actions[step]
				: action === 'skip'
					? t.skipped + ' ' + t.actions[step]
					: recipe.errors > before.errors
						? t.wrong
						: recipe.cuts > before.cuts && recipe.hits === before.hits
							? t.miss
							: t.right;
		void session.emit({
			type: 'task.action',
			data: position === undefined ? { action } : { action, position },
		});
	}
</script>

<header>
	<h1>{t.recipe}</h1>
	<bdi>{total} / {steps.length}</bdi>
</header>
<div class="track">
	{#each steps as step}<i
			class={{ done: recipe.done.includes(step), skip: recipe.skipped.includes(step) }}
		></i>{/each}
</div>
<section>
	<h2 aria-live="polite">{prompt}</h2>
	{#if cutting}
		<button
			class="board"
			aria-label={t.slice}
			onkeydown={(e)=>{
				if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
					e.preventDefault();
					cursor=Math.max(0,Math.min(100,cursor+(e.key==='ArrowRight'?5:-5)));
				}
			}}
			onclick={(e) => {
				const box = e.currentTarget.getBoundingClientRect();
				choose(
					'cut',
					e.detail === 0
						? cursor
						: Math.max(0, Math.min(100, ((e.clientX - box.x) / box.width) * 100)),
				);
			}}
		>
			<svg viewBox="0 0 400 112" aria-hidden="true">
				<rect x="14" y="12" width="372" height="88" rx="44" fill="#326e36" />
				<rect x="21" y="18" width="358" height="72" rx="36" fill="#6ba936" />
				<path
					d="M53 34H345M43 52H357M57 72H349"
					stroke="#abd25a"
					stroke-width="8"
					stroke-linecap="round"
				/>
				{#each cutTargets as x, i}
					{#if i <= recipe.hits}<path
							d={'M' + x * 4 + ' 4v104'}
							stroke={i === recipe.hits ? '#fff' : '#ffe0a6'}
							stroke-width={i === recipe.hits ? 5 : 12}
							stroke-dasharray={i === recipe.hits ? '8 4' : 'none'}
						/>{/if}
				{/each}
				<path class="cursor" d={'M'+cursor*4+' 0v112'} stroke="#122d60" stroke-width="4"/>
			</svg>
		</button>
		<small>{t.keyboard}</small>
	{:else}
		<svg viewBox="0 0 400 143" class="dish" aria-hidden="true">
			{#if !recipe.done.includes('bowl')}
				<rect x="37" y="8" width="326" height="126" rx="23" fill="#daa05f" />
				<rect x="37" y="4" width="326" height="122" rx="23" fill="#efbf81" />
				<path d="M69 51v26" stroke="#ffedcf" stroke-width="15" stroke-linecap="round" />
			{:else}
				<ellipse cx="198" cy="130" rx="136" ry="10" fill="#e1c59c" />
				<path d="M75 48Q94 137 191 132H213Q305 134 325 48Z" fill="#0b8276" />
				<ellipse cx="200" cy="49" rx="125" ry="35" fill="#c1eee0" stroke="#0c675e" stroke-width="7" />
				<ellipse cx="200" cy="54" rx="109" ry="24" fill="#78bfaa" />
			{/if}
			<g transform={recipe.done.includes('bowl') ? '' : 'translate(0 26)'}>
				{#if recipe.done.includes('tomato')}
					{#each recipe.done.includes('cut') ? [130, 186, 246, 165] : [164] as x, i}
						<g
							transform={'translate(' +
								x +
								' ' +
								(40 + (i % 2) * 13) +
								') scale(' +
								(recipe.done.includes('cut') ? 0.57 : 1) +
								')'}
						>
							<circle r="34" fill="#da442a" /><circle cy="-4" r="30" fill="#f35c40" />
							<path d="M-21 -23l15 2 6-10 3 10 18-3-16 9 2 9-9-7-10 5 4-9Z" fill="#34702c" />
						</g>
					{/each}
				{/if}
				{#if recipe.done.includes('cucumber')}
					{#each recipe.done.includes('cut') ? [110, 151, 219, 270, 198] : [243] as x, i}
						<g transform={'translate(' + x + ' ' + (40 + (i % 2) * 17) + ') rotate(-24)'}>
							<ellipse
								rx={recipe.done.includes('cut') ? 18 : 51}
								ry="17"
								fill="#bfdd6d"
								stroke="#397841"
								stroke-width="7"
							/>
							<path d="M-7 0H7M0 -7V7" stroke="#eef8b6" stroke-width="5" />
						</g>
					{/each}
				{/if}
			</g>
			{#if recipe.done.includes('bowl')}
				<path d="M75 49Q88 91 200 86T325 49Q302 138 201 131T75 49" fill="#0b8276" />
				<path d="M95 77Q199 127 306 77" fill="none" stroke="#8ad8bf" stroke-width="6" />
			{/if}
		</svg>
	{/if}
	<div class="feedback" role="status">{message}</div>
</section>
{#if current && !cutting}
	<div class="actions">
		{#each steps as step}
			<button
				disabled={recipe.done.includes(step) || recipe.skipped.includes(step)}
				onclick={() => choose(step)}
			>
				<ActionIcon {step} />
				{t.actions[step]}
				{recipe.done.includes(step) ? '✓' : recipe.skipped.includes(step) ? '–' : ''}
			</button>
		{/each}
	</div>
{/if}
<footer>
	{#if current}
		<button onclick={() => choose('hint')}>{t.hint}</button>
		<button onclick={() => choose('skip')}>{t.skip}</button>
	{/if}
	<button class="reset" onclick={reset}>{t.again}</button>
</footer>
<p>{$tracker.history?.enabled ? t.tracked : t.notice}</p>
<LearningPanel {tracker} />

<style>
	.cursor{visibility:hidden}.board:focus-visible .cursor{visibility:visible}
	header,
	footer,
	.track {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	header {
		justify-content: space-between;
	}
	h1 {
		margin: 0.65rem 0;
		font-size: 1.75rem;
	}
	bdi {
		font-weight: bold;
		font-variant-numeric: tabular-nums;
	}
	i {
		height: 7px;
		background: #d7e2e0;
		flex: 1;
		border-radius: 6px;
	}
	.done {
		background: #16836b;
	}
	.skip {
		background: #d69029;
	}
	section {
		margin: 0.9rem 0;
		background: #ffedcf;
		text-align: center;
		border-radius: 24px;
		padding: 0.7rem 0;
		color: #533512;
	}
	h2 {
		font-size: clamp(1.2rem, 4vw, 1.55rem);
		margin: 0.1rem 0 0.3rem;
	}
	.dish,
	.board {
		width: min(94%, 400px);
		display: block;
		margin: auto;
	}
	.board {
		background: #ebc08a;
		border-radius: 22px;
		padding: 0;
		touch-action: manipulation;
		box-shadow: 0 6px #cc915f;
		margin: 1.1rem auto;
	}
	svg {
		display: block;
		width: 100%;
	}
	.feedback {
		min-height: 1.5em;
		font-weight: 700;
	}
	button {
		font: inherit;
		font-weight: 700;
		border: none;
		cursor: pointer;
		color: inherit;
		min-height: 46px;
		padding: 0.5rem 1.1rem;
		border-radius: 14px;
	}
	button:hover:enabled {
		filter: brightness(0.95);
	}
	button:active:enabled {
		transform: translateY(2px);
	}
	.actions {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.65rem;
	}
	.actions button {
		background: white;
		box-shadow: 0 3px #cfdfdb;
		padding: 0.65rem 0.25rem;
	}
	button:disabled {
		background: #e1ebe6;
		color: #517067;
		cursor: default;
	}

	footer {
		margin-top: 1rem;
	}
	footer button {
		background: #dfebe8;
	}
	.reset {
		margin-inline-start: auto;
		background: #17574b;
		color: white;
	}
	p {
		font-size: 0.92rem;
		color: #3d625c;
	}
	@media (max-width: 480px) {
		.actions {
			font-size: 0.9rem;
		}
		button {
			padding: 0.4rem 0.8rem;
		}
	}
</style>
