<script lang="ts">
	import PlayIcon from 'learn-booster-kit/ui/primitives/icons/PlayIcon.svelte';
	import type { AvailableGame } from '$lib/defaults';
	import { language } from '$lib/services/language';
	import GamePreview from './GamePreview.svelte';
	import ExternalLinkIcon from './ExternalLinkIcon.svelte';
	let { game }: { game: AvailableGame } = $props();
	const gameText = $derived(language.games[game.id]);
	const opensNewTab = $derived(!game.href.startsWith('/games/'));
</script>

<article class="game-card" data-game={game.id} aria-labelledby={`game-${game.id}`}>
	<GamePreview id={game.id} />
	<div class="card-content">
		<p class="category">{language.categories[game.category]}</p>
		<h2 id={`game-${game.id}`}><bdi>{gameText.title}</bdi></h2>
		<p class="description">{gameText.description}</p>
		<a
			class="start-link"
			href={game.href}
			target={opensNewTab ? '_blank' : undefined}
			rel={opensNewTab ? 'noreferrer' : undefined}
			aria-label={`${language.openGameLabel}: ${gameText.title}${opensNewTab ? `, ${language.newTabLabel}` : ''}`}
		>
			<span>{language.openGameLabel}</span>
			{#if opensNewTab}<ExternalLinkIcon />{:else}<PlayIcon size={21} />{/if}
		</a>
	</div>
</article>

<style>
	.game-card {
		display: flex;
		min-width: 0;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid #dcded6;
		border-radius: 16px;
		background: #fffefa;
	}
	.card-content {
		display: flex;
		flex: 1;
		flex-direction: column;
		padding: 18px;
	}
	.category {
		margin: 0 0 4px;
		color: #65756a;
		font-size: 13px;
		line-height: 1.5;
	}
	h2 {
		margin: 0;
		color: #233d36;
		font-size: 23px;
		font-weight: 500;
		line-height: 1.4;
	}
	.description {
		flex: 1;
		margin: 9px 0 18px;
		color: #52645b;
		font-size: 16px;
		line-height: 1.6;
	}
	.start-link {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 70px;
		padding: 12px 20px;
		border: 1px solid #255b4b;
		border-radius: 10px;
		background: #255b4b;
		color: #fffefa;
		text-decoration: none;
		font-size: 20px;
		font-weight: 500;
		transition:
			background-color 140ms ease,
			border-color 140ms ease;
	}
	.start-link:hover {
		background: #1b483b;
		border-color: #1b483b;
	}
	.start-link:focus-visible {
		outline: 3px solid #b9742f;
		outline-offset: 4px;
	}
	@media (prefers-reduced-motion: reduce) {
		.start-link {
			transition: none;
		}
	}
</style>
