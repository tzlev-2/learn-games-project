<script lang="ts">
	import { language } from '$lib/services/language';
	import SettingsControls from './_components/SettingsControls.svelte';
</script>

<div class="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
	<h2 class="text-xl font-semibold text-slate-700 mb-4">{language.settings.title}</h2>
	<SettingsControls />
</div>
