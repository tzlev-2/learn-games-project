<script lang="ts">
	import BookOpenIcon from 'learn-booster-kit/ui/primitives/icons/BookOpenIcon.svelte';
	import { AVAILABLE_GAMES } from '$lib/defaults';
	import { language } from '$lib/services/language';
	import GameCard from './_components/GameCard.svelte';
	import ExternalLinkIcon from './_components/ExternalLinkIcon.svelte';
</script>

<svelte:head>
	<title>{language.pageTitle}</title>
	<meta name="description" content={language.heroDescription} />
</svelte:head>

<div class="activities-shell">
	<main class="activities">
		<header class="page-header">
			<div class="brand"><BookOpenIcon size={25} /><span>{language.pageTitle}</span></div>
			<p class="activity-count"><bdi>{AVAILABLE_GAMES.length}</bdi> {language.gamesCountLabel}</p>
		</header>
		<section aria-labelledby="activities-title">
			<div class="section-heading">
				<h1 id="activities-title">{language.heroTitle}</h1>
				<p>{language.heroDescription}</p>
			</div>
			<div class="games-grid">
				{#each AVAILABLE_GAMES as game (game.id)}
					<GameCard {game} />
				{/each}
			</div>
		</section>
		<details class="staff-tools">
			<summary>{language.staffToolsLabel}</summary>
			<p class="staff-description">{language.staffToolsDescription}</p>
			<div class="staff-games">
				{#each AVAILABLE_GAMES as game (game.id)}
					<div class="staff-game">
						<span class="staff-title"><bdi>{language.games[game.id].title}</bdi></span>
						<code dir="ltr">{game.appPath}</code>
						{#if game.devHref}
							<a
								href={game.devHref}
								target="_blank"
								rel="noreferrer"
								aria-label={`${language.openDevLabel}: ${language.games[game.id].title}, ${language.newTabLabel}`}
							>
								{language.openDevLabel}<ExternalLinkIcon />
							</a>
						{/if}
					</div>
				{/each}
			</div>
		</details>
		<footer>{language.footerNote}</footer>
	</main>
</div>

<style>
	.activities-shell {
		min-height: 100vh;
		background: #f7f7f2;
		font-family: 'Heebo', Arial, sans-serif;
	}
	.activities {
		max-width: 1360px;
		margin-inline: auto;
		padding: 24px 32px 28px;
		color: #233d36;
	}
	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		padding-block-end: 20px;
		border-block-end: 1px solid #dcded6;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 19px;
		font-weight: 500;
	}
	.activity-count {
		margin: 0;
		color: #65756a;
		font-size: 15px;
		white-space: nowrap;
	}
	.section-heading {
		padding-block: 24px 22px;
	}
	h1 {
		margin: 0;
		font-size: 36px;
		line-height: 1.3;
		font-weight: 500;
	}
	.section-heading p {
		margin: 8px 0 0;
		color: #65756a;
		font-size: 18px;
		line-height: 1.6;
	}
	.games-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 20px;
	}
	.staff-tools {
		margin-block-start: 30px;
		border-block-start: 1px solid #dcded6;
		padding-block-start: 8px;
	}
	summary {
		width: fit-content;
		min-height: 48px;
		align-content: center;
		cursor: pointer;
		color: #52665a;
		font-size: 15px;
		border-radius: 6px;
	}
	.staff-description {
		margin: 0 0 16px;
		color: #65756a;
		font-size: 15px;
	}
	.staff-games {
		display: grid;
		gap: 0;
	}
	.staff-game {
		display: grid;
		grid-template-columns: 1fr 2fr 1fr;
		align-items: center;
		gap: 16px;
		min-height: 56px;
		padding-block: 8px;
		border-block-end: 1px solid #e3e5de;
	}
	.staff-title {
		font-weight: 500;
	}
	code {
		font-size: 13px;
		overflow-wrap: anywhere;
		color: #65756a;
	}
	.staff-game a {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		color: #235d4f;
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	footer {
		padding-block-start: 24px;
		color: #65756a;
		font-size: 14px;
	}
	summary:focus-visible,
	.staff-game a:focus-visible {
		outline: 3px solid #b9742f;
		outline-offset: 4px;
	}
	@media (max-width: 959px) {
		.games-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 599px) {
		.activities {
			padding: 20px 20px 24px;
		}
		.brand {
			font-size: 17px;
		}
		.activity-count {
			font-size: 14px;
		}
		.section-heading {
			padding-block: 24px 20px;
		}
		h1 {
			font-size: 32px;
		}
		.section-heading p {
			font-size: 16px;
		}
		.games-grid {
			grid-template-columns: minmax(0, 1fr);
			gap: 20px;
		}
		.staff-game {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
			padding-block: 14px;
		}
	}
</style>
