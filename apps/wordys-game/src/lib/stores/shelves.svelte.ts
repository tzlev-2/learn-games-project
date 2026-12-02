import { browser } from '$app/environment';
import { err, type Result } from 'learn-booster-kit';
import { defaultShelves } from '$lib/data/words';
import {
	applyContentChange,
	cloneShelves,
	type ContentChange,
	type Shelf
} from '$lib/content/content-model';
import {
	createContentPersistence,
	type ContentSnapshot,
	type PersistenceError
} from '$lib/content/persistence';

const colors = [
	'#FCA5A5',
	'#FDBA74',
	'#FDE047',
	'#86EFAC',
	'#93C5FD',
	'#C4B5FD',
	'#F9A8D4',
	'#E2E8F0'
];

class ShelvesStore {
	shelves = $state<Shelf[]>(cloneShelves(defaultShelves));
	revision = $state(0);
	error = $state<PersistenceError | null>(null);
	private persistence = createContentPersistence(() => localStorage, defaultShelves);
	constructor() {
		if (browser) this.load();
	}
	private publish(snapshot: ContentSnapshot) {
		this.shelves = snapshot.shelves;
		this.revision = snapshot.revision;
		this.error = null;
	}
	/** קורא שוב בלי לדרוס raw פגום או עתידי. */
	load() {
		const result = this.persistence.load();
		if (result.isOk()) this.publish(result.value);
		else this.error = result.error;
		return result;
	}
	snapshot() {
		return this.persistence.snapshot();
	}
	check(expected: ContentSnapshot) {
		return this.persistence.check(expected);
	}
	/** מפרסם רק תמונת מצב שנכתבה בהצלחה. */
	commit(shelves: readonly Shelf[], expected: ContentSnapshot) {
		const result = this.persistence.commit(shelves, expected);
		if (result.isOk()) this.publish(result.value);
		return result;
	}
	private change(change: ContentChange): Result<ContentSnapshot, PersistenceError> {
		const snapshot = this.snapshot();
		const candidate = applyContentChange(snapshot.shelves, change);
		if (candidate.isErr()) return err(candidate.error);
		return this.commit(candidate.value.shelves, snapshot);
	}
	addShelf(name: string) {
		return this.change({
			kind: 'add-shelf',
			shelf: { id: crypto.randomUUID(), name, boxes: [], color: this.randomColor() }
		});
	}
	updateShelf(shelfId: string, name: string, color?: string, coverBoxId?: string) {
		return this.change({ kind: 'update-shelf', shelfId, name, color, coverBoxId });
	}
	addBox(shelfId: string, name: string) {
		return this.change({
			kind: 'add-box',
			shelfId,
			box: { id: crypto.randomUUID(), name, cards: [], color: this.randomColor() }
		});
	}
	updateBox(shelfId: string, boxId: string, name: string, color?: string, coverCardId?: string) {
		return this.change({ kind: 'update-box', shelfId, boxId, name, color, coverCardId });
	}
	private randomColor() {
		return colors[Math.floor(Math.random() * colors.length)];
	}
}
export const shelvesStore = new ShelvesStore();
