import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { ProgressWidget } from 'learn-booster-kit';
import RewardProgress from '../../routes/(no-settings)/game/[shelfId]/[boxId]/_components/RewardProgress.svelte';
import { language } from '$lib/services/language';

describe('תצוגת התקדמות בפס העליון', () => {
	it('מציג התקדמות נגישה במופע קומפקטי ומתעדכן', async () => {
		const view = render(RewardProgress, {
			value: 2,
			max: 14,
			label: language.game.roundProgress
		});
		const bar = page.getByRole('progressbar', { name: language.game.roundProgress });
		await expect.element(bar).toHaveAttribute('aria-valuenow', '2');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '14');
		await view.rerender({ value: 3 });
		await expect.element(bar).toHaveAttribute('aria-valuenow', '3');
	});
	it('שומר את מבנה המופע הקיים כשאין בחירת תצוגה קומפקטית', async () => {
		const view = render(ProgressWidget, { value: 2, max: 5, label: language.game.progress });
		await expect.element(page.getByText('2/5', { exact: true })).toBeVisible();
		expect(view.container.querySelector('[data-variant="compact"]')).toBeNull();
		expect(view.container.firstElementChild?.classList.contains('h-[300px]')).toBe(true);
	});
});
