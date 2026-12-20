import type { Curriculum, Item } from './index';
import { content as c } from './language';

const rotate = (all: string[], i: number) =>
  [0, 1, 2, 3].map((offset) => all[(i + offset) % all.length]);
function stage(skill: string, make: (i: number) => Omit<Item, 'id'>) {
  return {
    skill,
    items: Array.from({ length: 5 }, (_, i) => ({ id: skill + '-' + i, ...make(i) }))
  };
}
export const reading: Curriculum = {
  id: 'he-reading-v1',
  stages: [
    stage('orientation', (i) => ({
      prompt: c.listen,
      speech: c.find + c.names[i],
      options: rotate(c.pictures, i)
    })),
    stage('letters', (i) => ({
      prompt: c.listen,
      speech: c.letter + c.letterNames[i],
      options: rotate(c.letters, i)
    })),
    stage('vowels', (i) => ({
      prompt: c.listen,
      speech: c.syllables[i][0],
      options: c.syllables[i]
    })),
    stage('words', (i) => ({
      prompt: c.words[i + 5],
      speech: c.match,
      options: rotate(c.pictures, i + 5)
    })),
    stage('decoding', (i) => ({ prompt: c.novel[i][0], speech: c.sound, options: c.novel[i] }))
  ]
};
