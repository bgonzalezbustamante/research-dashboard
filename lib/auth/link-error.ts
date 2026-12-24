// Email links report a problem in their address. The pages show these fixed
// texts, because anyone can write an address.
export function getLinkError(
  ...sources: URLSearchParams[]
) {
  const get = (name: string) =>
    sources
      .map((source) =>
        source.get(name)
      )
      .find(Boolean)

  if (
    get('error_code') ===
    'otp_expired'
  ) {
    return 'This link has expired or was already used.'
  }

  return get('error') ||
    get('error_code') ||
    get('error_description')
    ? 'This link could not be verified.'
    : null
}
