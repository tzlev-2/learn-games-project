// סכמות הנתונים של האירועים שנשמרו החל ב־1ab595c. אין לשנות בדיעבד.
import { type } from 'arktype';

export const attempt = type({
	type: "'question.attempt'",
	data: {
		question: 'string',
		target: 'string',
		selected: 'string',
		correct: 'boolean',
		attempt: 'number.integer >= 1',
		elapsedMs: 'number >= 0',
	},
});

export const navigationSignal = type({
	type: "'journey.start' | 'route.missed' | 'collision'",
	data: {},
})
	.or({ type: "'purchase'", data: { cost: 'number >= 0' } })
	.or({ type: "'home.reached'", data: { meters: 'number > 0', reference: 'number > 0' } });

export const note = type({
	type: "'note.expected' | 'note.played'",
	data: { pitch: '0 <= number.integer <= 127', startMs: 'number >= 0', durationMs: 'number >= 0' },
});

export const steps = ['tomato', 'cucumber', 'wash', 'cut', 'bowl', 'mix'] as const;
export type Step = (typeof steps)[number];
export type Action = Step | 'hint' | 'skip';
export const action = type({
	type: "'task.action'",
	data: { action: type.enumerated(...steps, 'hint', 'skip'), 'position?': '0 <= number <= 100' },
});

export const gingimEvent = type({ type: "'turn.started'", data: { game: "'tidy_up' | 'touch_go'" } }).or(
	{ type: "'level.animation'", data: { game: "'transport'" } },
);
