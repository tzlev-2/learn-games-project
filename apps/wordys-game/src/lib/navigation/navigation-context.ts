import { getContext, setContext } from 'svelte';
import type { SessionNavigation } from './session-navigation';

const NAVIGATION_CONTEXT = Symbol('wordys-navigation');
export function provideNavigation(navigation: SessionNavigation): SessionNavigation {
	return setContext(NAVIGATION_CONTEXT, navigation);
}
export function useNavigation(): SessionNavigation {
	return getContext<SessionNavigation>(NAVIGATION_CONTEXT);
}
