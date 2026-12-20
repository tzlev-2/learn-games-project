// יומן האירועים והיעדים מ־1ab595c.
import { type } from 'arktype';
import { history as previous } from './v2';

export const eventSchema = type({
	id: 'string > 0',
	session: 'string > 0',
	at: 'number >= 0',
	type: 'string > 0',
	data: 'Record<string, string | number | boolean>',
});
export const ledgerSchema = type({
	'events?': eventSchema.array(),
	'thresholds?': 'Record<string, number >= 0>',
	'partial?': 'string[]',
});
export const history = previous.and(ledgerSchema);
