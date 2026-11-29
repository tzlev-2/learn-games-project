<script lang="ts">
    interface Props {
        size?: number | string;
        class?: string;
    }
    let { size = 24, class: className = "" }: Props = $props();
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
    <path d="m3 13 3-5 1-5h4v3H9l-1 5 3 1c1-2 3-3 5-3 3 0 5 2 5 5 0 4-4 7-9 7-3 0-6-1-8-3l-1-5Z" />
    <path d="M11 12c1 1 2 2 2 4M6 8l2 3" />
</svg>
