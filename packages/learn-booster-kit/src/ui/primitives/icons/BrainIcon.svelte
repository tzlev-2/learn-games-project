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
    <path d="M12 5C11 2 6 2 5 5c-3 0-4 4-2 6-2 3 0 6 3 6 0 4 5 5 6 2 1 3 6 2 6-2 3 0 5-3 3-6 2-2 1-6-2-6-1-3-6-3-7 0Z" />
    <path d="M12 5v14M5 5c0 2 1 3 3 3m-5 3c2 0 3 1 3 3m0 3c2 0 3-1 3-3m10-9c0 2-1 3-3 3m5 3c-2 0-3 1-3 3m0 3c-2 0-3-1-3-3" />
</svg>
