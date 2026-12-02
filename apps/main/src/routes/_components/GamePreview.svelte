<script lang="ts">
	import type { GameTextKey } from '$lib/services/language';
	import wordys from '$lib/assets/screenshots/wordys.jpg';
	import readFaster from '$lib/assets/screenshots/read-faster.jpg';
	import sortCards from '$lib/assets/screenshots/sort-cards.jpg';
	import trainAddition from '$lib/assets/screenshots/train-addition.jpg';
	import passcodePractice from '$lib/assets/screenshots/passcode.jpg';
	import lotto from '$lib/assets/screenshots/lotto.jpg';
	import jigsawPuzzle from '$lib/assets/screenshots/jigsaw-puzzle.jpg';
	import findLetter from '$lib/assets/screenshots/find-letter.jpg';

	let { id }: { id: GameTextKey } = $props();
	const screenshots: Record<GameTextKey, string> = {
		wordys,
		readFaster,
		sortCards,
		trainAddition,
		passcodePractice,
		lotto,
		jigsawPuzzle,
		findLetter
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
