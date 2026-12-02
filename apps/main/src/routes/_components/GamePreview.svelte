<script lang="ts">
	import './game-preview.css';
	import StarIcon from 'learn-booster-kit/ui/primitives/icons/StarIcon.svelte';
	import type { GameTextKey } from '$lib/services/language';
	import { language } from '$lib/services/language';
	import apple from '$lib/assets/previews/apple.jpg';
	import locomotive from '$lib/assets/previews/locomotive.svg';
	import blueCar from '$lib/assets/previews/car-blue.svg';
	import greenCar from '$lib/assets/previews/car-green.svg';
	let { id }: { id: GameTextKey } = $props();
</script>

<div class={`activity-preview activity-preview--${id}`} aria-hidden="true">
	{#if id === 'wordys'}
		<div class="word-card">
			<img src={apple} alt="" width="64" height="64" />
			<span>{language.previews.apple}</span>
		</div>
		<div class="letter-slots">
			{#each language.previews.appleLetters as letter, i (i)}<span>{letter}</span>{/each}
		</div>
	{:else if id === 'readFaster'}
		<div class="reading-lines">
			{#each language.previews.readingWords as word, i (i)}<span class:reading-active={i === 1}
					>{word}</span
				>{/each}
		</div>
	{:else if id === 'sortCards'}
		<div class="sort-group">
			<span class="shape circle"></span><span class="shape triangle"></span><span
				class="shape square"
			></span>
		</div>
		<div class="sort-boxes">
			<div><span class="shape circle"></span></div>
			<div><span class="shape triangle"></span></div>
			<div><span class="shape square"></span></div>
		</div>
	{:else if id === 'trainAddition'}
		<div class="train" dir="ltr">
			<img class="locomotive" src={locomotive} alt="" />
			<div class="car"><img src={blueCar} alt="" /><span>2</span></div>
			<div class="car"><img src={greenCar} alt="" /><span>3</span></div>
		</div>
		<div class="train-sum" dir="ltr">2 + 3 = <span>5</span></div>
	{:else if id === 'passcodePractice'}
		<div class="keypad">
			<div class="pin-dots"><i></i><i></i><i></i><i class="empty-dot"></i></div>
			<div class="keys" dir="ltr">
				{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as digit (digit)}<span>{digit}</span>{/each}
			</div>
		</div>
	{:else if id === 'lotto'}
		<div class="matching-cards">
			<div class="match"><StarIcon size={28} /></div>
			<div class="card-back"><span></span></div>
			<div class="match"><StarIcon size={28} /></div>
			<div class="card-back"><span></span></div>
		</div>
	{:else if id === 'jigsawPuzzle'}
		<svg class="puzzle" width="166" height="100" viewBox="0 0 166 100" fill="none">
			<rect width="166" height="100" rx="8" fill="#d5e8e7" />
			<circle cx="128" cy="25" r="11" fill="#edcb77" />
			<path d="M0 65 43 23 107 100H0Z" fill="#a4bca1" /><path
				d="M54 100 114 47 166 85v15Z"
				fill="#698d75"
			/>
			<path
				d="M83 0v18c-16-9-16 20 0 13v19h19c-9 16 20 16 13 0h51M0 50h20c-9-16 20-16 13 0h50v19c16-9 16 20 0 13v18"
				stroke="#fffefa"
				stroke-width="3"
			/>
		</svg>
	{:else if id === 'findLetter'}
		<div class="letter-board">
			{#each language.previews.letters as letter, i (i)}<span class:chosen-letter={i === 1}
					>{letter}</span
				>{/each}
		</div>
	{/if}
</div>
