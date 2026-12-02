<script lang="ts">
	import { appPath } from '$lib/navigation/app-path';
	import { goto } from '$app/navigation';
	import { StartScreen } from 'learn-booster-kit';
	import { language } from '$lib/services/language';

	let navigationError = $state(false);
	function startApp() {
		void goto(appPath('/select')).catch(() => {
			navigationError = true;
		});
	}
</script>

<div class="splash bg-linear-to-br from-orange-400 to-yellow-300 text-center">
	<div class="splash-card bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl">
		{#if navigationError}<p role="alert">{language.game.navigationFailed}</p>{/if}
		<!-- הכותרת (כתום, 900, ~96px) מגיעה מה-tokens של theme wordys -->
		<StartScreen
			title={language.gameTitle}
			subtitle={language.startSubtitle}
			background="none"
			layout="fill"
			class="wd-splash"
			primaryAction={{
				label: language.startButton,
				onclick: startApp,
				class: 'wd-btn-green wd-splash-btn'
			}}
		>
			<p class="m-0 text-lg md:text-xl text-slate-600 leading-relaxed font-medium">
				{language.startDescription}
			</p>
		</StartScreen>
	</div>
</div>

<style>
	.splash {
		min-block-size: 100svh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: clamp(1rem, 3vw, 2rem);
	}
	.splash-card {
		inline-size: 100%;
		max-inline-size: 42rem;
		min-inline-size: 0;
		padding: clamp(1rem, 4vw, 3rem);
	}
	:global(.wd-splash) {
		--theme-font-size-display: clamp(2.75rem, 12vw, 6rem);
		max-inline-size: 100%;
	}
	:global(.wd-splash h1) {
		overflow-wrap: anywhere;
	}

	/* הריווח של הכרטיס המקורי: mb-4 / mb-8 / mb-10 במקום gap-8 + px-6 של StartScreen */
	:global(.wd-splash) {
		padding-inline: 0;
		gap: 2.5rem;
		/* תת-הכותרת: slate-700, text-2xl → md:text-3xl, bold */
		--color-text-secondary: #334155;
		--theme-font-size-lg: 1.5rem;
	}
	@media (min-width: 48rem) {
		:global(.wd-splash) {
			--theme-font-size-lg: 1.875rem;
		}
	}
	:global(.wd-splash > div:first-child) {
		gap: 1rem;
	}
	:global(.wd-splash h1) {
		letter-spacing: -0.025em;
		line-height: 1;
		filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.05));
		animation: wd-bounce-slow 3s infinite;
	}
	:global(.wd-splash h1 + p) {
		font-weight: 700;
	}
	@keyframes -global-wd-bounce-slow {
		0%,
		100% {
			transform: translateY(-5%);
			animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
		}
		50% {
			transform: translateY(0);
			animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
		}
	}

	/* ה-CTA: ירוק, רוחב לפי התוכן, rounded-2xl, text-2xl font-black, פעימה איטית */
	:global(.wd-splash-btn) {
		width: auto;
		padding-inline: 2.5rem;
		border-radius: 1rem;
		font-size: 1.5rem;
		font-weight: 900;
		box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);
		animation: wd-pulse-slow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		transition: all 0.3s;
	}
	:global(.wd-splash-btn:hover) {
		transform: translateY(-0.25rem);
	}
	@keyframes -global-wd-pulse-slow {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.9;
		}
	}
</style>
