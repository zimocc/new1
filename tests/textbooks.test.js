import assert from 'node:assert/strict'
import test from 'node:test'
import { data as secondGrade } from '../src/data/2Bns.js'
import { data as fourthGrade } from '../src/data/4B.js'

const unitBoundaries = book => book.map(({ unit, name, words }) =>
  [unit, name, words.length, words[0].word, words.at(-1).word])

test('新启航二年级下册保留五个单元，附录名 Sid 收在最后', () => {
  assert.deepEqual(unitBoundaries(secondGrade), [
    [1, 'Abilities', 10, 'sing', 'draw'],
    [2, 'Seasons', 10, 'spring', 'seed'],
    [3, 'Clothes', 12, 'Chinese', 'think'],
    [4, 'Subjects', 11, 'PE', 'but'],
    [5, 'My week', 13, 'Monday', 'Sid'],
  ])
})

test('人教 PEP 四年级下册六个单元后单列数字附录', () => {
  assert.deepEqual(unitBoundaries(fourthGrade), [
    [1, 'Class rules', 23, 'sorry', 'workbook'],
    [2, 'Family rules', 22, 'watch', 'feel'],
    [3, 'Time for school', 14, 'over', 'minute'],
    [4, 'Going shopping', 21, 'trousers', 'any'],
    [5, 'Farms and us', 13, 'cow', 'a box of'],
    [6, 'From farm to table', 18, 'feed', 'salad'],
    ['附录', 'Numbers', 28, 'one', 'hundred'],
  ])
})
