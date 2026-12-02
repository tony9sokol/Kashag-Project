import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LoginScreen } from './LoginScreen'

function renderLogin(checkSpace: (code: string) => Promise<boolean>) {
  const onLogin = vi.fn()
  render(<LoginScreen checkSpace={checkSpace} onLogin={onLogin} />)
  return { onLogin }
}

function submitCode(text: string) {
  fireEvent.change(screen.getByLabelText('קוד צוות'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'כניסה' }))
}

describe('LoginScreen', () => {
  it('logs in with a code the server knows, ignoring case and spaces', async () => {
    const checkSpace = vi.fn(async (code: string) => code === 'kashag-a')
    const { onLogin } = renderLogin(checkSpace)
    submitCode('  Kashag-A ')
    await vi.waitFor(() => expect(onLogin).toHaveBeenCalledWith('kashag-a'))
  })

  it('says the code is wrong when the server does not know it', async () => {
    const { onLogin } = renderLogin(async () => false)
    submitCode('wrong-code')
    expect(await screen.findByRole('alert')).toHaveTextContent('הקוד לא נכון')
    expect(onLogin).not.toHaveBeenCalled()
  })

  it('explains that the first login needs internet when the server cannot be reached', async () => {
    renderLogin(async () => {
      throw new Error('offline')
    })
    submitCode('kashag-a')
    expect(await screen.findByRole('alert')).toHaveTextContent('בכניסה הראשונה צריך אינטרנט')
  })

  it('rejects a code that cannot be used as a team code without asking the server', async () => {
    const checkSpace = vi.fn(async () => true)
    renderLogin(checkSpace)
    submitCode('a/b/c')
    expect(await screen.findByRole('alert')).toHaveTextContent('/')
    expect(checkSpace).not.toHaveBeenCalled()
  })
})
