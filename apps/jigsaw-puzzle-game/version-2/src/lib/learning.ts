import { localLearning } from 'learning-kit';
import { puzzle } from 'learning-evaluators';

export const learning = localLearning({
	gameId: 'jigsaw-puzzle-game',
	skillId: 'assembly',
	evaluator: puzzle
});
