// מבנה המקור ב־26cf8a9. מספר הגרסה טרם נשמר ברשומה.
import { type } from 'arktype';

export const item = type({ id: 'string', display: 'string' });
export const question = type({
	id: 'string',
	session: 'string',
	at: 'number',
	target: item,
	board: item.array(),
	choices: item.array(),
	voice: 'boolean',
});
export const history = type({ enabled: 'boolean', 'adaptive?': 'boolean', questions: question.array() });
