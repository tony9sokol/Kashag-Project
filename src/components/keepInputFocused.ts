import type { MouseEvent, PointerEvent } from 'react'

// A tap on a button beside the typing field leaves the phone's keyboard open. Safari on
// iPhone moves focus on the mouse event that follows a tap, not on the pointer event.
export function keepInputFocused(event: PointerEvent<HTMLButtonElement> | MouseEvent<HTMLButtonElement>): void {
  event.preventDefault()
}
