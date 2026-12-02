<script lang="ts">
	interface Props {
		value: number;
		max: number;
		label: string;
	}
	let { value, max, label }: Props = $props();

	const safeMax = $derived(Math.max(1, max));
	const clamped = $derived(Math.min(safeMax, Math.max(0, value)));
	const percentage = $derived((clamped / safeMax) * 100);
	const full = $derived(clamped >= safeMax);
	// נקודות שלב רק כשיש מעט שלבים — כל מילה ממלאת קטע נראה לעין.
	const steps = $derived(
		safeMax > 1 && safeMax <= 12
			? Array.from({ length: safeMax - 1 }, (_, i) => ((i + 1) / safeMax) * 100)
			: []
	);
</script>

<!-- שלוש עמודות סימטריות: הכיתוב בצד אחד, הפס במרכז, הכוכב בצד השני — הפס נשאר ממורכז. -->
<div class="reward" class:full>
	<div class="caption">
		<span class="label">{label}</span>
		<bdi class="count" dir="ltr">{clamped}/{safeMax}</bdi>
	</div>
	<div
		class="track"
		role="progressbar"
		aria-label={label}
		aria-valuemin={0}
		aria-valuemax={safeMax}
		aria-valuenow={clamped}
	>
		<div class="fill" style:inline-size={`${percentage}%`}></div>
		{#each steps as at (at)}
			<span class="step" class:reached={at <= percentage} style:inset-inline-start={`${at}%`}
			></span>
		{/each}
	</div>
	<span class="goal" aria-hidden="true">
		<svg viewBox="0 0 24 24"
			><path d="M12 3.2l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.5l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" /></svg
		>
	</span>
</div>

<style>
	.reward {
		--bar-h: clamp(14px, 2.2vh, 20px);
		--goal: calc(var(--bar-h) * 1.9);
		inline-size: 100%;
		min-inline-size: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2.5fr) minmax(0, 1fr);
		align-items: center;
		column-gap: 10px;
	}
	.caption {
		justify-self: end;
		display: flex;
		align-items: baseline;
		gap: 6px;
		white-space: nowrap;
		color: var(--theme-text-secondary, #92400e);
		line-height: 1.2;
	}
	.label {
		font-size: clamp(13px, 1.1vw, 16px);
		font-weight: 600;
		opacity: 0.85;
	}
	.count {
		font-size: clamp(13px, 1.1vw, 16px);
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		color: var(--theme-text-primary, #78350f);
	}
	.track {
		position: relative;
		block-size: var(--bar-h);
		border-radius: 9999px;
		background: #fdf3dc;
		box-shadow:
			inset 0 1px 2px rgba(146, 64, 14, 0.14),
			0 0 0 1px rgba(245, 158, 11, 0.18);
		overflow: hidden;
	}
	.fill {
		position: absolute;
		inset-block: 0;
		inset-inline-start: 0;
		border-radius: inherit;
		background: linear-gradient(180deg, #fcd34d 0%, #fbbf24 55%, #f59e0b 100%);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
		transition: inline-size 0.5s ease-out;
	}
	.step {
		position: absolute;
		inset-block-start: 50%;
		inline-size: 4px;
		block-size: 4px;
		margin-inline-start: -2px;
		translate: 0 -50%;
		border-radius: 50%;
		background: rgba(146, 64, 14, 0.22);
	}
	.step.reached {
		background: rgba(255, 255, 255, 0.75);
	}
	.goal {
		justify-self: start;
		inline-size: var(--goal);
		block-size: var(--goal);
		display: grid;
		place-items: center;
		transition: transform 0.3s ease-out;
	}
	.goal svg {
		inline-size: 100%;
		block-size: 100%;
		fill: #fdf3dc;
		stroke: #f2c46d;
		stroke-width: 1.4;
		stroke-linejoin: round;
		transition:
			fill 0.3s,
			stroke 0.3s,
			filter 0.3s;
	}
	.full .goal {
		transform: scale(1.12);
	}
	.full .goal svg {
		fill: #fbbf24;
		stroke: #d97706;
		filter: drop-shadow(0 0 4px rgba(251, 191, 36, 0.7));
	}
	/* מסך צר: אין מקום לכיתוב בצד — הוא יורד מתחת לפס, והפס נשאר ממורכז בין שני רווחים שווים. */
	@media (max-width: 600px), (max-width: 900px) and (orientation: portrait) {
		.reward {
			grid-template-columns: var(--goal) minmax(0, 1fr) var(--goal);
			row-gap: 2px;
			max-inline-size: 30rem;
			margin-inline: auto;
		}
		.track {
			grid-column: 2;
			grid-row: 1;
		}
		.goal {
			grid-column: 3;
			grid-row: 1;
		}
		.caption {
			grid-column: 1 / -1;
			grid-row: 2;
			justify-self: center;
		}
	}
	/* טלפון לרוחב: אין גובה לשורה נוספת וגם לא רוחב לכיתוב — נשארים הכוכב והמונה. */
	@media (max-width: 760px) and (orientation: landscape) {
		.label {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fill,
		.goal {
			transition: none;
		}
	}
</style>
