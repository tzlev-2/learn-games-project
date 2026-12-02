import type { Shelf, Box, Card } from '$lib/types';
import { getCardImage } from '$lib/services/assets';

export function getBoxCoverCard(box: Box): Card | null {
	return (
		(box.coverCardId ? box.cards.find((card) => card.id === box.coverCardId) : box.cards[0]) ?? null
	);
}
export function getShelfCoverCard(shelf: Shelf): Card | null {
	const box = shelf.coverBoxId
		? shelf.boxes.find((box) => box.id === shelf.coverBoxId)
		: shelf.boxes[0];
	return box ? getBoxCoverCard(box) : null;
}
/** תאימות ל-getters ישנים; אינם מפעילים IO. */
export function getBoxImage(box: Box): string | null {
	const card = getBoxCoverCard(box);
	return card ? getCardImage(card) || null : null;
}
export function getShelfImage(shelf: Shelf): string | null {
	const card = getShelfCoverCard(shelf);
	return card ? getCardImage(card) || null : null;
}
