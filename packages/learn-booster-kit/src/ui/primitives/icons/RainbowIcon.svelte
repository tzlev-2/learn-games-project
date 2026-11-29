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
    <path d="M3 20v-7a9 9 0 0 1 18 0v7M6 20v-7a6 6 0 0 1 12 0v7M9 20v-7a3 3 0 0 1 6 0v7" />
</svg>
