// Record addresses use database IDs. Checking the format first turns an
// invalid address into "Not found" instead of a database error.
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(
  value: string
) {
  return uuidPattern.test(value)
}
