import { err, ok, type Result } from 'learn-booster-kit';
import type { SessionController } from '$lib/game/session-controller.svelte';

export type SessionNavigator = Pick<SessionController, 'state' | 'pause' | 'dispatch'>;
export interface NavigationError {
	kind: 'failed' | 'superseded';
}

/** מעטפת root: רק ניווט שהושלם מאפשר ל-afterNavigate לנקות את הסשן. */
export function createSessionNavigation(
	session: SessionNavigator,
	navigate: (target: string) => Promise<void>
) {
	let serial = 0;
	let recovery: { key: string; generation: number } | null = null;

	async function go(
		target: string,
		options: { pause?: boolean } = {}
	): Promise<Result<void, NavigationError>> {
		const attempt = ++serial;
		const before = session.state;
		if (before && before.phase !== 'paused') {
			recovery = { key: before.key, generation: before.generation };
		} else if (
			!before ||
			recovery?.key !== before.key ||
			before.generation !== recovery.generation + 1
		) {
			recovery = null;
		}
		if (options.pause) session.pause();
		try {
			await navigate(target);
			if (attempt !== serial) return err({ kind: 'superseded' });
			recovery = null;
			return ok(undefined);
		} catch {
			if (attempt !== serial) return err({ kind: 'superseded' });
			const current = session.state;
			if (
				recovery &&
				current?.phase === 'paused' &&
				current.key === recovery.key &&
				current.generation === recovery.generation + 1
			) {
				session.dispatch({ type: 'resume' });
			}
			recovery = null;
			return err({ kind: 'failed' });
		}
	}
	return {
		go,
		dispose() {
			serial += 1;
			recovery = null;
		}
	};
}
export type SessionNavigation = ReturnType<typeof createSessionNavigation>;
