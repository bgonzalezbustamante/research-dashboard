// Formatting rules of paper text (abstracts, notes). The component that
// builds the page elements is components/papers/research-text-enhancer.tsx.

const wordCharacter =
  '[\\p{L}\\p{N}_]'

// Underscores mark emphasis only around whole words, so a name such as
// run_model_v2 stays as typed. A dollar pair is maths only when it hugs its
// content and no digit follows, so "$5 million to $8 million" stays as typed.
const inlineTokens = [
  '\\*\\*[^*]+\\*\\*',
  `(?<!${wordCharacter})__[^_]+__(?!${wordCharacter})`,
  '`[^`]+`',
  '\\$(?!\\s)[^$\\n]+(?<!\\s)\\$(?!\\d)',
  '\\\\\\([^\\n]+?\\\\\\)',
  '\\\\textbf\\{[^{}]+\\}',
  '\\\\emph\\{[^{}]+\\}',
  '\\\\texttt\\{[^{}]+\\}',
  '\\[[^\\]]+\\]\\(https?:\\/\\/[^)\\s]+\\)',
  '\\*[^*\\n]+\\*',
  `(?<!${wordCharacter})_[^_\\n]+_(?!${wordCharacter})`,
]

export const inlineTokenPattern =
  new RegExp(
    inlineTokens.join('|'),
    'gu'
  )

const latexSymbols: Record<
  string,
  string
> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  Delta: 'Δ',
  epsilon: 'ε',
  theta: 'θ',
  lambda: 'λ',
  mu: 'μ',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  Sigma: 'Σ',
  tau: 'τ',
  phi: 'φ',
  omega: 'ω',
  Omega: 'Ω',
  times: '×',
  cdot: '·',
  pm: '±',
  leq: '≤',
  geq: '≥',
  neq: '≠',
  approx: '≈',
  rightarrow: '→',
  leftarrow: '←',
  infty: '∞',
  sum: '∑',
  prod: '∏',
}

export function formatMathSource(
  value: string
) {
  return value
    .trim()
    // A command ends at the first character that is not a letter, so the
    // subscript in \beta_1 does not hide the symbol.
    .replace(
      /\\([A-Za-z]+)/g,
      (command, name: string) =>
        Object.hasOwn(
          latexSymbols,
          name
        )
          ? latexSymbols[name]
          : command
    )
    .replace(/\^2\b/g, '²')
    .replace(/\^3\b/g, '³')
    .replace(/_0\b/g, '₀')
    .replace(/_1\b/g, '₁')
    .replace(/_2\b/g, '₂')
    .replace(/_3\b/g, '₃')
}
