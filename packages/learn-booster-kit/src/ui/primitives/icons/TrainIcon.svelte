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
    <path d="M5 9h6v10H5V9Zm6 4h7l3 4v2H11M7 9V5h3v4M4 19h18M6 5h5M17 13V8h3v8" />
    <circle cx="7" cy="20" r="2" /><circle cx="17" cy="20" r="2" />
    <path d="M5 2h2M9 2h2" />
</svg>
