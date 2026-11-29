<script lang="ts">
	interface Props {
		size?: number | string;
		class?: string;
	}
	let { size = 24, class: className = '' }: Props = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2.2"
	stroke-linecap="round"
	stroke-linejoin="round"
	class={className}
	aria-hidden="true"
>
	<!-- מחיקת ספרה — אותו נתיב SVG של מוקאפ v3. -->
	<path d="M9 5H21v14H9l-7-7Z" />
	<path d="m12 9 6 6m0-6-6 6" />
</svg>
