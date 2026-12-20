import { localLearning } from 'learning-kit';
import { reading } from 'learning-evaluators';

export const learning = localLearning({
	gameId: 'read-faster',
	skillId: 'exposure',
	evaluator: reading
});
