import { type } from 'arktype';
import { get, update, del } from 'idb-keyval';
import { getActiveProfile } from 'learn-booster-kit';
import { historySchema, record, type Question, type History } from 'learning-core';

const key = (id: string) => 'find-letter:learning:v1:' + id;
export const storageStatus = $state({ failed: false });

function parse(raw: unknown) {
	const history = historySchema(raw === undefined ? { enabled: false, questions: [] } : raw);
	return history instanceof type.errors ? undefined : history;
}

// מטמון לפרופיל הפעיל בלבד מאפשר להתחיל מיד בלחיצה גם לפני תשובת האחסון.
let cached: { id: string; history: History } | undefined;

export function currentHistory() {
	return cached && cached.id === getActiveProfile()?.id ? cached.history : undefined;
}

export async function readHistory(id: string) {
	try {
		const history = parse(await get(key(id)));
		if (getActiveProfile()?.id === id) cached = history ? { id, history } : undefined;
		return history;
	} catch {
		return undefined;
	}
}

async function change(id: string, transform: (history: History) => History) {
	try {
		let next: History | undefined;
		await update(key(id), raw => {
			const history = parse(raw);
			if (!history) return raw;
			next = transform(history);
			return next;
		});
		if (next && getActiveProfile()?.id === id) cached = { id, history: next };
		return !!next;
	} catch {
		return false;
	}
}

export function setTracking(id: string, enabled: boolean) {
	return change(id, history => ({ ...history, enabled }));
}

export function setAdaptive(id: string, adaptive: boolean) {
	return change(id, history => ({ ...history, adaptive }));
}

export async function clearHistory(id: string) {
	try {
		await del(key(id));
		if (cached?.id === id) cached = undefined;
		return true;
	} catch {
		return false;
	}
}

type Card = Question['target'];
const snapshot = ({ id, display }: Card) => ({ id, display });
const uid = () => crypto.getRandomValues(new Uint32Array(4)).join('-');

export function startSession() {
	const profile = getActiveProfile()?.id;
	if (!profile) return;
	const session = uid();
	// אין כתיבה במצב הדגמה. בודקים שוב בתוך העסקה למקרה של השהיה בטאב אחר.
	const enabled = readHistory(profile).then(history => {
		if (!history) storageStatus.failed = true;
		return history?.enabled;
	});
	return (target: Card, board: Card[], voice: boolean) => {
		const entry: Question = {
			session, id: uid(), at: Date.now(), target: snapshot(target),
			board: board.map(snapshot), choices: [], voice
		};
		return (choice: Card) => {
			if (getActiveProfile()?.id !== profile) return;
			entry.choices.push(snapshot(choice));
			const current = { ...entry, choices: [...entry.choices] };
			void enabled.then(async active => {
				if (active && !await change(profile, history => record(history, current))) {
					storageStatus.failed = true;
				}
			});
		};
	};
}
