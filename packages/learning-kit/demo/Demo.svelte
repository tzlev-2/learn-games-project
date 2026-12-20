<script lang="ts">
	import { onDestroy } from 'svelte';
	import { createLearningTracker, LearningPanel } from '../src';
	import { compareSequence, type Note } from 'learning-core';
	import { text } from './language';

	const pitches = [60, 62, 64, 65, 67];
	const melody = [0, 2, 4, 1];
	const expected = melody.map((i, n) => ({ pitch: pitches[i], startMs: n * 600, durationMs: 400 }));
	const tracker = createLearningTracker({
		gameId: 'piano-demo',
		skillId: 'one-hand',
		learner: () => ({ id: 'demo', name: text.demo }),
	});
	const name = (pitch: number) => text.names[pitches.indexOf(pitch)];
	const resultNames = { pitch: text.pitch, timing: text.timing, duration: text.duration };
	const dimensions = ['pitch', 'timing', 'duration'] as const;
	let notes = $state.raw<Note[]>([]);
	let pressed = $state(-1);
	let playing = $state(false);
	let audio: AudioContext | undefined;
	let started = 0;
	let origin = 0;
	let timer: ReturnType<typeof setTimeout>;
	let stop: (() => void) | undefined;
	let question: ReturnType<ReturnType<typeof tracker.startSession>['startQuestion']>;
	const result = $derived(
		notes.length === expected.length ? compareSequence(expected, notes, 180) : undefined,
	);

	function tone(pitch: number, delay = 0) {
		const ctx = (audio ??= new AudioContext());
		void ctx.resume();
		const osc = ctx.createOscillator(),
			gain = ctx.createGain();
		const when = ctx.currentTime + delay;
		osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
		osc.connect(gain).connect(ctx.destination);
		gain.gain.setValueAtTime(0.17, when);
		gain.gain.exponentialRampToValueAtTime(0.001, when + 2);
		osc.start(when);
		return (duration = 0) => {
			const end = duration ? when + duration : ctx.currentTime;
			gain.gain.setTargetAtTime(0, end, 0.012);
			osc.stop(end + 0.06);
		};
	}
	function listen() {
		reset();
		playing = true;
		for (const n of expected) tone(n.pitch, n.startMs / 1000)(n.durationMs / 1000);
		timer = setTimeout(() => (playing = false), 2250);
	}
	function reset() {
		stop?.();
		stop = undefined;
		pressed = -1;
		notes = [];
	}
	function down(i: number) {
		if (i < 0 || playing || pressed !== -1) return;
		if (result) reset();
		started = performance.now();
		if (!notes.length) {
			origin = started;
			question = tracker.startSession().startQuestion({
				target: { id: 'phrase-1', display: expected.map((n) => name(n.pitch)).join(' · ') },
				expectedNotes: expected,
				context: text.sequence,
			});
		}
		pressed = i;
		stop = tone(pitches[i]);
	}
	function up(i: number) {
		if (i < 0 || i !== pressed) return;
		stop?.();
		stop = undefined;
		pressed = -1;
		notes = [
			...notes,
			{ pitch: pitches[i], startMs: started - origin, durationMs: performance.now() - started },
		];
		if (result) {
			const errors = dimensions.filter((k) => result?.steps.some((s) => !s[k]));
			void question.recordAttempt({
				id: 'phrase-1',
				correct: result.correct,
				display: errors.map((k) => resultNames[k]).join(' · ') || text.success,
				notes,
			});
		}
	}
	function key(e: KeyboardEvent) {
		if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-5]$/.test(e.key)) {
			if (e.type === 'keydown') down(+e.key - 1);
			else up(+e.key - 1);
		}
	}
	onDestroy(() => {
		clearTimeout(timer);
		void audio?.close();
	});
</script>

<svelte:head><title>{text.title}</title></svelte:head>
<svelte:window
	onkeydown={key}
	onkeyup={key}
	onblur={() => {
		if (pressed >= 0) reset();
	}}
/>
<main>
	<header>{text.subtitle}</header>
	<h1>{text.title}</h1>
	<p>{text.guide}</p>
	<section>
		<div class="phrase">
			{#each melody as i, n}
				<b class={{next: n === notes.length, done: n < notes.length}}>{text.names[i]}</b>
			{/each}
		</div>
		<div class="keys" dir="ltr">
			{#each text.names as label, i}
				<button
					class={{pressed: pressed === i}}
					disabled={playing}
					onpointerdown={(e) => {
						e.currentTarget.setPointerCapture(e.pointerId);
						down(i);
					}}
					onpointerup={() => up(i)}
					onpointercancel={() => reset()}
					onkeydown={(e) => {
						if (!e.repeat && [' ', 'Enter'].includes(e.key)) down(i);
					}}
					onkeyup={(e) => {
						if ([' ', 'Enter'].includes(e.key)) up(i);
					}}
				>
					{label}<small>{i + 1}</small>
				</button>
			{/each}
		</div>
		<div class="feedback" aria-live="polite">
			{#if result}
				<strong>{result.correct ? text.success : text.retry}</strong>
				{#each dimensions as k}<span
						>{resultNames[k]}
						<bdi dir="ltr">{result.steps.filter((s) => s[k]).length} / {expected.length}</bdi></span
					>{/each}
			{:else}
				{playing ? text.playing : notes.length ? text.recording : text.ready}
				{notes.map((n) => name(n.pitch)).join(' · ')}
			{/if}
		</div>
		<button disabled={playing} onclick={listen}>▶ {text.listen}</button>
		<button disabled={playing} onclick={reset}>{text.reset}</button>
		<p>{text.help}</p>
	</section>
	<p>{$tracker.history?.enabled ? text.enabled : text.disabled}</p>
	<LearningPanel {tracker} />
</main>

<style>
	main {
		max-width: 680px;
		margin: auto;
		padding: 2rem 1rem;
		font: 1rem/1.5 system-ui;
		color: #172447;
	}
	header {
		font-weight: 750;
		color: #09685e;
	}
	h1 {
		margin: 0.25rem 0;
		font-size: clamp(1.6rem, 5vw, 2.4rem);
	}
	section {
		text-align: center;
		background: #18254b;
		color: white;
		padding: 1.3rem;
		border-radius: 1.4rem;
	}
	.phrase,
	.feedback,
	.keys {
		display: flex;
		justify-content: center;
		gap: 0.45rem;
		align-items: center;
	}
	.phrase b {
		padding: 0.35rem 0.85rem;
		background: #30406a;
		border-radius: 0.7rem;
		font-size: 1.35rem;
	}
	.phrase .next {
		outline: 2px solid #ffd47c;
	}
	.phrase .done {
		background: #087567;
	}
	.keys {
		margin: 1.4rem 0 1rem;
		gap: 0.3rem;
	}
	button {
		font: inherit;
		font-weight: bold;
		cursor: pointer;
		background: #9ceadd;
		color: #152341;
		padding: 0.6rem 1.1rem;
		border: none;
		border-radius: 1.2rem;
		margin: 0.25rem;
	}
	.keys button {
		touch-action: none;
		user-select: none;
		flex: 1;
		background: white;
		margin: 0;
		padding: 5rem 0 0.6rem;
		border-radius: 0.4rem;
		box-shadow: 0 6px #b1bfdb;
		font-size: 1.3rem;
	}
	.keys .pressed {
		background: #ffd47c;
		transform: translateY(4px);
		box-shadow: 0 2px #be873d;
	}
	small {
		display: block;
		color: #54627c;
		font-size: 0.85rem;
	}
	.feedback {
		flex-wrap: wrap;
		gap: 1rem;
		margin: 1.2rem 0 0.6rem;
	}
	section p {
		font-size: 0.87rem;
		color: #cdd8f8;
		margin-bottom: 0;
	}
</style>
