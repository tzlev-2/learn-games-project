<script lang="ts">
	import type { GameTextKey } from '$lib/services/language';

	let { id }: { id: GameTextKey } = $props();
	const screenshotsBase = 'https://static.tzlev.ovh/apps/learn-games/portal/screenshots';
	const screenshots: Record<GameTextKey, string> = {
		wordys: `${screenshotsBase}/wordys.ea2d28bfb0d5e774.jpg`,
		readFaster: `${screenshotsBase}/read-faster.d1789f04dd8c1500.jpg`,
		sortCards: `${screenshotsBase}/sort-cards.e0eaf3c2e7737b90.jpg`,
		trainAddition: `${screenshotsBase}/train-addition.86aeb278a2dbb090.jpg`,
		passcodePractice: `${screenshotsBase}/passcode.409659b0ba69580f.jpg`,
		lotto: `${screenshotsBase}/lotto.1a131ec9baa46975.jpg`,
		jigsawPuzzle: `${screenshotsBase}/jigsaw-puzzle.99630795c1c79c72.jpg`,
		findLetter: `${screenshotsBase}/find-letter.5ccda4c6f3457056.jpg`
	};
</script>

<div class="game-screenshot" aria-hidden="true">
	<img
		src={screenshots[id]}
		alt=""
		width="1024"
		height="768"
		draggable="false"
		fetchpriority={id === 'wordys' ? 'high' : 'auto'}
	/>
</div>

<style>
	.game-screenshot {
		aspect-ratio: 4 / 3;
		flex: none;
		overflow: hidden;
		border-block-end: 1px solid #e6e8df;
		background: #fffefa;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
</style>
