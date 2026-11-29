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
    <path d="M7 6h10a4 4 0 0 1 4 3.4l1 7a2.5 2.5 0 0 1-4.2 2.2L15 16H9l-2.8 2.6A2.5 2.5 0 0 1 2 16.4l1-7A4 4 0 0 1 7 6Z" />
    <path d="M7 9v5m-2.5-2.5h5" />
    <circle cx="16" cy="10" r="0.6" fill="currentColor" stroke="none" />
    <circle cx="18.5" cy="12.5" r="0.6" fill="currentColor" stroke="none" />
</svg>
