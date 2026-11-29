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
    <path d="M5 18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2" />
    <rect x="6" y="6" width="15" height="16" rx="2" />
    <path d="m13.5 10 3 4-3 4-3-4 3-4Z" />
</svg>
