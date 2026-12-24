// Formatting of paper text: what is markup and what stays as typed.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  formatMathSource,
  inlineTokenPattern,
} from '../../lib/papers/research-text.ts'

const tokens = (value) =>
  [...value.matchAll(inlineTokenPattern)].map((match) => match[0])

test('names and amounts are not read as formatting', () => {
  for (const value of [
    'We fit run_model_v2 and run_model_v3.',
    'path/to_the_file.py and __init__py',
    'año_más_ñu',
    'from $5 million to $8 million',
    'between $5 and $8',
    'costs $5-$8 each',
    'a single $ or _ sign',
  ]) {
    assert.deepEqual(tokens(value), [], value)
  }
})

test('emphasis, code, links and maths still work', () => {
  assert.deepEqual(
    tokens('_One_ and (_two words_), __bold__, **bold**, *it*, `code_with_marks`.'),
    ['_One_', '_two words_', '__bold__', '**bold**', '*it*', '`code_with_marks`']
  )
  assert.deepEqual(
    tokens('Given $\\beta_1$, $x^2$ and \\(n = 5\\), see [the site](https://example.com/a_b_c).'),
    ['$\\beta_1$', '$x^2$', '\\(n = 5\\)', '[the site](https://example.com/a_b_c)']
  )
  assert.deepEqual(tokens('\\textbf{a} \\emph{b} \\texttt{c}'), ['\\textbf{a}', '\\emph{b}', '\\texttt{c}'])
})

test('LaTeX symbols are replaced with or without a subscript', () => {
  assert.equal(formatMathSource(' \\beta_1 + \\alpha_0 '), 'β₁ + α₀')
  assert.equal(formatMathSource('\\sigma^2 \\leq 3 \\times 10'), 'σ² ≤ 3 × 10')
  assert.equal(formatMathSource('\\alphabet \\constructor'), '\\alphabet \\constructor')
})
