import type { InputPolicy } from './input-model';

export interface AssignedMedia {
	image?: string;
	audio?: string;
	vocalizedText?: string;
	spokenText?: string;
}
export interface SessionCard {
	media?: AssignedMedia;
	id: string;
	word: string;
	contentRevision: string;
}
export interface Occurrence {
	occurrenceId: string;
	cardId: string;
	targetWord: string;
	contentRevision: string;
}
export interface SessionPolicy extends InputPolicy {
	cardRepetitions: number;
	autoBoosterLoop: boolean;
	boosterEnabled: boolean;
	turnsPerReward: number;
	hintEnabled: boolean;
	hintDuration: number;
	hintCooldown: number;
	speakLetters: boolean;
}
export type ActivePhase = 'idle' | 'preparing' | 'answering' | 'feedback' | 'reward' | 'completed';
export interface RewardIntent {
	id: string;
	amount: number;
	status: 'running' | 'failed';
	after: 'advance' | 'stay';
}
export interface SessionState {
	key: string;
	generation: number;
	phase: ActivePhase | 'paused';
	resumePhase: ActivePhase;
	cards: readonly SessionCard[];
	queue: readonly Occurrence[];
	current: Occurrence | null;
	cursor: number;
	round: number;
	roundRepetitions: number;
	roundLoop: boolean;
	nextOrdinal: number;
	completedCount: number;
	winsSinceLastReward: number;
	typedValue: string;
	inputError: boolean;
	effectSequence: number;
	pendingEffectId: string | null;
	reward: RewardIntent | null;
	rewardError: boolean;
	audioError: boolean;
	hint: { id: string; until: number; cooldownUntil: number } | null;
	hintCooldownUntil: number;
}
export type SessionEvent =
	| { type: 'restart' }
	| { type: 'exit' }
	| { type: 'pause' }
	| { type: 'resume' }
	| { type: 'content-reconciled'; cards: readonly SessionCard[] }
	| { type: 'round-prepared'; generation: number; order: readonly Occurrence[] }
	| { type: 'choice-prepared'; generation: number; cardId: string }
	| {
			type: 'edit';
			generation: number;
			occurrenceId: string;
			value: string;
			source: 'paste' | 'physical' | 'virtual' | 'composition';
			now: number;
			letter?: string;
	  }
	| { type: 'hint-requested'; now: number }
	| { type: 'hint-expired'; generation: number; occurrenceId: string; effectId: string }
	| {
			type: 'feedback-settled';
			generation: number;
			occurrenceId: string;
			effectId: string;
			failed: boolean;
	  }
	| { type: 'reward-settled'; generation: number; rewardId: string; failed: boolean }
	| { type: 'retry-reward' }
	| { type: 'manual-reward' }
	| { type: 'speak-current' }
	| { type: 'audio-failed'; generation: number };
export type SessionCommand =
	| { type: 'cancel-effects' }
	| { type: 'prepare-round'; generation: number; occurrences: readonly Occurrence[] }
	| { type: 'choose-card'; generation: number; cards: readonly SessionCard[] }
	| { type: 'feedback'; generation: number; effectId: string; occurrence: Occurrence }
	| { type: 'sound'; generation: number; sound: 'none' | 'error' | 'letter'; letter?: string }
	| { type: 'speak'; generation: number; occurrence: Occurrence }
	| {
			type: 'schedule-hint';
			generation: number;
			occurrenceId: string;
			effectId: string;
			until: number;
	  }
	| { type: 'reward'; rewardId: string };
export interface Transition {
	state: SessionState;
	commands: SessionCommand[];
	diagnostics: string[];
}
export interface SessionContentError {
	kind: 'empty-selection' | 'invalid-content';
}
