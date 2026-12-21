import type { Snippet } from 'svelte';

/** שדה חלופי למשחק המנהל טיוטה מספרית משלו. משך הפרס מועבר במילישניות. */
export type BoosterInput = Snippet<[{
    id: string;
    label: string;
    field: 'turnsPerReward' | 'rewardDisplayDurationMs';
    value: number;
    oncommit: (value: number) => void;
}]>;
