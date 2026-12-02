<script lang="ts">
	let {
		value = 0,
		max = 1,
		orientation = 'vertical',
		label = '',
		variant = 'default'
	} = $props<{
		value: number;
		max: number;
		orientation?: 'vertical' | 'horizontal';
		label?: string;
		/** תצוגה אופקית צפופה לפס עליון; ברירת המחדל נשמרת לצרכנים הקיימים. */
		variant?: 'default' | 'compact';
	}>();

	// שיעור ההתקדמות לתצוגה.
	let percentage = $derived(Math.min(100, Math.max(0, (value / max) * 100)));
</script>

{#if variant === 'compact'}
	<div class="compact-progress" data-variant="compact">
		<div class="compact-info"><span>{label}</span><bdi dir="ltr">{value}/{max}</bdi></div>
		<div
			class="compact-track"
			role="progressbar"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={max}
			aria-valuenow={value}
		>
			<div class="compact-fill" style:width={`${percentage}%`}></div>
		</div>
	</div>
{:else}
	<div
		class="flex items-center justify-center gap-2 p-2 bg-white/80 backdrop-blur-xs rounded-2xl shadow-lg border border-slate-200 transition-all duration-300
    {orientation === 'vertical'
			? 'flex-col min-w-[60px] h-[300px]'
			: 'flex-row min-h-[60px] w-[300px]'}"
	>
		<!-- Progress Track -->
		<div
			class="relative bg-slate-200 rounded-full overflow-hidden shadow-inner
        {orientation === 'vertical'
				? 'w-4 h-full flex flex-col justify-end'
				: 'h-4 w-full flex flex-row'}"
		>
			<!-- Progress Fill -->
			<div
				class="bg-linear-to-t from-blue-500 to-cyan-400 shadow-[0_0_10px_rgba(59,130,246,0.5)] transition-all duration-500 ease-out"
				style:height={orientation === 'vertical' ? `${percentage}%` : '100%'}
				style:width={orientation === 'vertical' ? '100%' : `${percentage}%`}
			></div>
		</div>

		<!-- Text Info -->
		<div
			class="flex flex-col items-center justify-center text-slate-700 font-bold text-sm select-none"
		>
			<span>{value}/{max}</span>
			{#if label}
				<span
					class="text-[10px] text-slate-400 mt-1 max-w-[50px] text-center leading-tight hidden lg:block"
				>
					{label}
				</span>
			{/if}
		</div>
	</div>
{/if}

<style>
	.compact-progress {
		inline-size: 100%;
		min-inline-size: 0;
		color: inherit;
	}
	.compact-info {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		font-size: 0.75rem;
		font-weight: 600;
		line-height: 1.4;
		margin-block-end: 0.2rem;
	}
	.compact-info span {
		min-inline-size: 0;
	}
	.compact-info bdi {
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
	}
	.compact-track {
		block-size: 0.5rem;
		border-radius: 9999px;
		overflow: hidden;
		background: #e2e8f0;
	}
	.compact-fill {
		block-size: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, #2563eb, #06b6d4);
		transition: width 0.3s ease;
	}
	@media (prefers-reduced-motion: reduce) {
		.compact-fill {
			transition: none;
		}
	}
</style>
