import { type } from 'arktype';

export const assessment = type({
  type: "'assessment.start'",
  data: {
    '+': 'reject',
    version: '1',
    curriculum: 'string > 0',
    seed: '0 <= number.integer <= 65535'
  }
})
  .or({
    type: "'assessment.response'",
    data: {
      '+': 'reject',
      step: 'number.integer >= 0',
      skill: 'string > 0',
      item: 'string > 0',
      selected: 'string',
      choice: 'number.integer >= -1',
      correct: 'boolean',
      size: 'number.integer >= 2',
      reason: "'probe' | 'simplify' | 'advance' | 'confirm'",
      elapsed: 'number.integer >= 0',
      repeats: 'number.integer >= 0',
      assisted: 'boolean',
      manual: 'boolean'
    }
  })
  .or({
    type: "'assessment.pause' | 'assessment.resume' | 'assessment.finish'",
    data: { '+': 'reject', step: 'number.integer >= 0' }
  });
