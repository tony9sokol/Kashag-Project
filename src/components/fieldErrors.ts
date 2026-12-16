export function fieldClass(base: string, message?: string): string {
  return message ? `${base} is-invalid` : base
}

// Scrolls to and focuses the first field with a problem, in the order the form shows them.
export function focusFirstInvalid(
  order: string[],
  errors: Record<string, string | undefined>,
  form: HTMLElement | null,
) {
  const first = order.find((field) => errors[field])
  if (!first || !form) return
  const target = form.querySelector<HTMLElement>(`[data-field="${first}"]`)
  target?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  const focusable = target?.matches('input, select, textarea, button')
    ? target
    : target?.querySelector<HTMLElement>('input, select, textarea, button')
  focusable?.focus({ preventScroll: true })
}
