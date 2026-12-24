// The consolidation functions explain most refusals themselves, under these
// codes. A name that is already taken only raises the index's own error.
const explainedCodes = new Set([
  '22023',
  '23514',
  '42501',
  'P0002',
])

export function getMergeErrorMessage(
  error: {
    code?: string
    message?: string
  },
  fallback: string
) {
  if (error.code === '23505') {
    return 'A label with that name already exists. Choose another name.'
  }

  const message =
    error.message?.trim()

  return message &&
    explainedCodes.has(
      error.code ?? ''
    )
    ? `${message}.`
    : fallback
}
