import { type } from 'arktype';

// הרחבה ליומן הקיים. אירועי המילה הוותיקים נשארים תקפים.
export const typingSignal = type({
	type: "'word.edit'",
	data: {
		'+': 'reject',
		word: 'string > 0',
		source: "'physical' | 'virtual' | 'composition' | 'paste'",
		position: '1 <= number.integer <= 48',
		added: 'string <= 96',
		removed: 'string <= 96',
		errorAt: '0 <= number.integer <= 48',
		blocked: 'boolean',
	},
});

export const filteredSignal = type({
	type: "'word.filtered'",
	data: { '+': 'reject', word: 'string > 0' },
});
