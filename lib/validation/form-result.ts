// What a save returns to components/ui/action-form.tsx. A refused save returns
// its reason; a successful one redirects and returns nothing.
export type FormResult = {
  error: string
} | void
