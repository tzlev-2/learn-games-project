<script>
  import "./app.css";
  import favicon from "$lib/assets/favicon.svg";
  import { language } from "$lib/services/language";
  let { children } = $props();
</script>

<svelte:head>
  <title>{language.pageTitle}</title>
  <link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
