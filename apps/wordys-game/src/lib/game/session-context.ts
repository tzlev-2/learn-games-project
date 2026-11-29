import { getContext, setContext } from 'svelte';
import type { SessionController } from './session-controller.svelte';
const SESSION_CONTEXT = Symbol('wordys-session');
export function provideSession(controller: SessionController): SessionController {
	return setContext(SESSION_CONTEXT, controller);
}
export function useSession(): SessionController {
	return getContext<SessionController>(SESSION_CONTEXT);
}
