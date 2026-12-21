import { expect, type Page } from '@playwright/test';

/** נתונים סינתטיים; המדיה מדמה אירועי סיום בלבד ואינה בדיקת איכות שמע. */
export async function prepareSessionQA(
	page: Page,
	options: {
		repetitions?: number;
		word?: string;
		keyboard?: 'full' | 'focused' | 'none';
		display?: 'letters' | 'word' | 'hidden';
		beginnerMode?: boolean;
	} = {}
) {
	await page.route('**/cards/apple.png', (route) =>
		route.fulfill({
			contentType: 'image/svg+xml',
			body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect x="8" y="8" width="80" height="80" fill="#f97316"/><circle cx="48" cy="48" r="24" fill="#fde047"/></svg>'
		})
	);
	await page.addInitScript(
		({ repetitions, word, keyboard, display, beginnerMode }) => {
			HTMLMediaElement.prototype.play = function () {
				setTimeout(() => this.dispatchEvent(new Event('ended')), 300);
				return Promise.resolve();
			};
			Object.defineProperty(window.speechSynthesis, 'speak', {
				value: (utterance: SpeechSynthesisUtterance) =>
					setTimeout(() => utterance.dispatchEvent(new Event('end')), 300),
				configurable: true
			});
			if (!localStorage.getItem('qa-session-seeded')) {
				localStorage.setItem('qa-session-seeded', 'true');
				localStorage.setItem(
					'wordys_shelves',
					JSON.stringify([
						{
							id: 'qa-session',
							name: 'בדיקת סשן',
							boxes: [{ id: 'qa-box', name: 'בדיקה', cards: [{ id: 'apple', word }] }]
						}
					])
				);
				localStorage.setItem(
					'wordys-settings',
					JSON.stringify({
						schemaVersion: 4,
						cardRepetitions: repetitions,
						boosterEnabled: false,
						wordDisplayMode: display,
						virtualKeyboardMode: keyboard,
						beginnerMode,
						highlightCurrentChar: true,
						errorFeedback: false,
						hintEnabled: true,
						hintDuration: 500,
						hintCooldown: 0
					})
				);
			}
		},
		{
			repetitions: options.repetitions ?? 2,
			word: options.word ?? 'בית-ספר 2',
			keyboard: options.keyboard ?? 'full',
			display: options.display ?? 'letters',
			beginnerMode: options.beginnerMode ?? false
		}
	);
}

async function assertRoundProgress(page: Page, completed: number, total: number) {
	const progress = page.getByRole('group', { name: 'מילים שהושלמו' });
	await expect(progress.locator('bdi')).toHaveText(`${completed}/${total}`);
}

export async function assertCompletionOnce(page: Page, baseURL: string) {
	await prepareSessionQA(page, { word: 'שוקולד' });
	await page.goto(`${baseURL}/game/qa-session/qa-box?cards=apple`);
	const input = page.getByRole('textbox', { name: 'הקלדת המילה', exact: true });
	await expect(input).toBeEnabled();
	await input.fill('שוקולד');
	await expect(input).toBeDisabled();
	await page.waitForTimeout(125);
	await input.evaluate((element: HTMLInputElement) => {
		element.value = 'שוקול';
		element.dispatchEvent(new InputEvent('input', { bubbles: true, data: null }));
		element.value = 'שוקולד';
		element.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'ד' }));
	});
	await expect(input).toBeEnabled();
	await expect(input).toHaveValue('');
	await assertRoundProgress(page, 1, 2);
	await input.fill('שוקולד');
	await expect(page.getByText('סיימת את כל הקלפים בקופסה זו.')).toBeVisible();
	await expect(page.getByRole('group', { name: 'מקלדת מסך' })).toHaveCount(0);
}

export async function assertCompositionAndHint(page: Page, baseURL: string) {
	await prepareSessionQA(page, {
		word: 'תה',
		display: 'hidden',
		repetitions: 1,
		keyboard: 'focused'
	});
	await page.goto(`${baseURL}/game/qa-session/qa-box?cards=apple`);
	const input = page.getByRole('textbox', { name: 'הקלדת המילה' });
	await expect(input).toBeEnabled();
	await page.getByRole('button', { name: 'קבל רמז', exact: true }).click();
	await page.getByRole('button', { name: 'ת', exact: true }).click();
	await expect(input).toHaveValue('ת');
	await input.evaluate((element: HTMLInputElement) => {
		element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		element.value = 'תה';
		element.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, data: 'ה' }));
	});
	await expect(input).toBeEnabled();
	await assertRoundProgress(page, 0, 1);
	await input.dispatchEvent('compositionend', { data: 'ה' });
	await expect(page.getByText('סיימת את כל הקלפים בקופסה זו.')).toBeVisible();
}

export async function assertUnicodeKeyboard(page: Page, baseURL: string) {
	const word = '🧩א-2';
	await prepareSessionQA(page, {
		word,
		repetitions: 1,
		keyboard: 'focused',
		beginnerMode: true
	});
	await page.goto(`${baseURL}/game/qa-session/qa-box?cards=apple`);
	const input = page.getByRole('textbox', { name: 'הקלדת המילה' });
	const cubes = page.locator('.cube');
	await expect(input).toBeEnabled();
	await expect(cubes).toHaveCount(4);
	await expect(cubes.nth(0)).toHaveClass(/current/);
	await input.fill('🥕');
	await expect(input).toHaveValue('');
	await expect(cubes.nth(0)).toHaveClass(/current/);
	await page.getByRole('button', { name: '🧩', exact: true }).click();
	await expect(input).toHaveValue('🧩');
	await expect(cubes.nth(0)).toHaveClass(/completed/);
	await expect(cubes.nth(1)).toHaveClass(/current/);
	await page.getByRole('button', { name: 'מחק', exact: true }).click();
	await expect(input).toHaveValue('');
	await expect(cubes.nth(0)).toHaveClass(/current/);
	await assertRoundProgress(page, 0, 1);
	for (const char of word) await page.getByRole('button', { name: char, exact: true }).click();
	await expect(page.getByText('סיימת את כל הקלפים בקופסה זו.')).toBeVisible();
}

export async function assertPauseAndSettings(page: Page, baseURL: string) {
	await prepareSessionQA(page);
	const target = '/game/qa-session/qa-box?cards=apple&extra=keep';
	await page.goto(baseURL + target);
	const input = page.getByRole('textbox', { name: 'הקלדת המילה' });
	await expect(input).toBeEnabled();
	await input.fill('בית-ספר 2');
	await assertRoundProgress(page, 1, 2);
	await expect(input).toBeEnabled();
	await input.fill('בית');
	const gate = page.getByRole('button', { name: 'הגדרות', exact: true });
	await gate.click();
	await page.waitForTimeout(1100);
	await gate.dblclick({ delay: 100 });
	await expect(page.getByRole('heading', { name: 'ממשק ניהול' })).toBeVisible();
	expect(new URL(page.url()).searchParams.get('returnUrl')).toBe(target);
	const beginner = page.getByRole('switch', { name: 'מצב מתחילים', exact: true });
	await beginner.focus();
	await beginner.press('Space');
	await expect(beginner).toBeChecked();
	await page.getByRole('combobox', { name: 'חזרות לכרטיס', exact: true }).selectOption('10');
	await page.getByRole('link', { name: 'ניהול מדפים', exact: true }).click();
	await page.getByRole('link', { name: 'פתח מדף', exact: true }).click();
	await page.getByRole('link', { name: 'פתח קופסה', exact: true }).click();
	await page.getByRole('link', { name: 'חזרה למשחק', exact: true }).click();
	await expect(input).toHaveValue('בית');
	await assertRoundProgress(page, 1, 2);
	expect(new URL(page.url()).search).toBe('?cards=apple&extra=keep');
	await page.goBack();
	await expect(page.getByRole('heading', { name: 'ממשק ניהול' })).toBeVisible();
	await page.goForward();
	await expect(input).toHaveValue('בית');
}

export async function assertSmallKeyboardAndNumericDraft(page: Page, baseURL: string) {
	await page.setViewportSize({ width: 320, height: 568 });
	await prepareSessionQA(page, { repetitions: 1, display: 'hidden' });
	await page.goto(`${baseURL}/game/qa-session/qa-box?cards=apple`);
	const input = page.getByRole('textbox', { name: 'הקלדת המילה' });
	await expect(input).toBeEnabled();
	await input.fill('X');
	await expect(input).toHaveAttribute('aria-invalid', 'false');
	expect(await input.evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
	await input.fill('');
	for (const char of 'בית-ספר 2')
		await page.getByRole('button', { name: char === ' ' ? 'רווח' : char, exact: true }).click();
	await expect(page.getByText('סיימת את כל הקלפים בקופסה זו.')).toBeVisible();
	await page.goto(`${baseURL}/admin/settings`);
	const duration = page.getByRole('textbox', { name: 'משך הרמז (שניות)', exact: true });
	await duration.fill('-1');
	await duration.press('Tab');
	await expect(duration).toHaveValue('-1');
	await expect(duration).toHaveAttribute('aria-invalid', 'true');
	expect(
		await page.evaluate(
			() =>
				JSON.parse(localStorage.getItem('learn-booster-profiles:v1') ?? '{}').generalGameSettings?.[
					'wordys-game'
				]?.data?.hintDuration
		)
	).toBe(500);
	await duration.fill('0.6');
	await duration.press('Tab');
	await expect(duration).toHaveAttribute('aria-invalid', 'false');
	expect(
		await page.evaluate(
			() =>
				JSON.parse(localStorage.getItem('learn-booster-profiles:v1') ?? '{}').generalGameSettings?.[
					'wordys-game'
				]?.data?.hintDuration
		)
	).toBe(600);
	const toggle = page.getByRole('switch', { name: 'מצב מתחילים', exact: true });
	await toggle.check();
	await page.reload();
	await expect(toggle).toBeChecked();
}

export async function assertRouteRecovery(page: Page, baseURL: string) {
	await prepareSessionQA(page);
	await page.goto(`${baseURL}/game/missing/missing`);
	await page.getByRole('button', { name: 'חזרה לבחירת כרטיסים' }).click();
	await expect(page.getByRole('heading', { name: 'בחר מדף', exact: true })).toBeVisible();
	await page.goto(`${baseURL}/game/qa-session/qa-box?cards=`);
	await expect(page.getByText('לא נבחרו כרטיסים למשחק זה.')).toBeVisible();
	await expect(page.getByRole('textbox', { name: 'הקלדת המילה' })).toHaveCount(0);
	await page.goto(`${baseURL}/admin/settings?returnUrl=${encodeURIComponent('//evil.example')}`);
	await expect(page.getByRole('link', { name: 'חזרה למשחק', exact: true })).toHaveAttribute(
		'href',
		'/select'
	);
}

export async function assertBoosterNumericDraft(page: Page, baseURL: string) {
	await prepareSessionQA(page);
	await page.goto(`${baseURL}/admin/settings`);
	await page.getByRole('switch', { name: 'הפעלת חיזוקים', exact: true }).check();
	const turns = page.locator('#turnsPerVideo');
	await expect(turns).toBeVisible();
	const before = await turns.inputValue();
	await turns.fill('');
	await turns.press('Tab');
	await expect(turns).toHaveAttribute('aria-invalid', 'true');
	await page.locator('#mode').selectOption('site');
	await expect(page.locator('#boosterUrl')).toBeEnabled();
	await expect(turns).toHaveValue('');
	await turns.fill('2x');
	await turns.press('Tab');
	await expect(turns).toHaveAttribute('aria-invalid', 'true');
	const current = await page.evaluate(() => {
		const s = JSON.parse(localStorage.getItem('learn-booster-profiles:v1') ?? '{}');
		return s.profiles?.[s.activeProfileId]?.boosterConfig?.turnsPerReward;
	});
	expect(String(current)).toBe(before);
	await turns.fill('1');
	await turns.press('Tab');
	await expect(turns).toBeEnabled();
	await expect(turns).toHaveAttribute('aria-invalid', 'false');
	await expect
		.poll(() =>
			page.evaluate(() => {
				const s = JSON.parse(localStorage.getItem('learn-booster-profiles:v1') ?? '{}');
				return s.profiles?.[s.activeProfileId]?.boosterConfig?.turnsPerReward;
			})
		)
		.toBe(1);
	const duration = page.locator('#displayTime');
	await duration.fill('0');
	await duration.press('Tab');
	await expect(duration).toHaveAttribute('aria-invalid', 'true');
	await duration.fill('1.1');
	await duration.press('Tab');
	await expect(duration).toBeEnabled();
	await expect(duration).toHaveAttribute('aria-invalid', 'false');
	await expect
		.poll(() =>
			page.evaluate(() => {
				const s = JSON.parse(localStorage.getItem('learn-booster-profiles:v1') ?? '{}');
				return s.profiles?.[s.activeProfileId]?.boosterConfig?.rewardDisplayDurationMs;
			})
		)
		.toBe(1100);
}
