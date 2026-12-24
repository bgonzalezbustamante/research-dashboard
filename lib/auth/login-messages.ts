// The sign-in page shows only these texts. The address carries a key, so a
// crafted link cannot put its own words on the page.
const loginErrors = {
  credentials:
    'Invalid email or password',
} as const

const loginNotices = {
  'password-updated':
    'Password updated. Please sign in with your new password.',
} as const

export type LoginError =
  keyof typeof loginErrors

export type LoginNotice =
  keyof typeof loginNotices

function lookUp(
  messages: Record<string, string>,
  key: string | undefined
) {
  return key &&
    Object.hasOwn(messages, key)
    ? messages[key]
    : null
}

export function getLoginError(
  key: string | undefined
) {
  return lookUp(loginErrors, key)
}

export function getLoginNotice(
  key: string | undefined
) {
  return lookUp(loginNotices, key)
}
