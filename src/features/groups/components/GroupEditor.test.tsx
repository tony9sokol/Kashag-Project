import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from '../../../App'

function openEditorWithGroup(groupName: string) {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'עריכת קבוצות' }))
  fireEvent.change(screen.getByLabelText('שם קבוצה חדשה'), { target: { value: groupName } })
  fireEvent.click(screen.getByRole('button', { name: 'הוספה' }))
}

describe('GroupEditor', () => {
  it('renames a group', () => {
    openEditorWithGroup('first')
    fireEvent.click(screen.getByRole('button', { name: 'שינוי שם first' }))
    fireEvent.change(screen.getByLabelText('שם חדש לקבוצה first'), { target: { value: 'alpha' } })
    fireEvent.click(screen.getByRole('button', { name: 'שמירה' }))
    fireEvent.click(screen.getByRole('button', { name: 'סיום עריכה' }))

    expect(screen.getByRole('button', { name: 'alpha' })).toBeInTheDocument()
  })

  it('saves runner names when leaving the names box', () => {
    openEditorWithGroup('first')
    const namesBox = screen.getByLabelText('שמות בקבוצה first')
    fireEvent.change(namesBox, { target: { value: 'Dana\n\n Noam ' } })
    fireEvent.blur(namesBox)

    expect(namesBox).toHaveValue('Dana\nNoam')
    expect(screen.getByText('שמות (2)')).toBeInTheDocument()
    expect(JSON.parse(window.localStorage.getItem('runTimer.groups') ?? '[]')).toEqual([
      { name: 'first', runnerNames: ['Dana', 'Noam'] },
    ])
  })

  it('needs two presses to delete a group', () => {
    openEditorWithGroup('first')
    fireEvent.click(screen.getByRole('button', { name: 'מחיקה' }))
    expect(screen.getByText('first')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'למחוק?' }))
    expect(screen.queryByText('first')).not.toBeInTheDocument()
  })

  it('keeps the rename form closed when cancelled', () => {
    openEditorWithGroup('first')
    fireEvent.click(screen.getByRole('button', { name: 'שינוי שם first' }))
    fireEvent.click(screen.getByRole('button', { name: 'ביטול' }))
    expect(screen.getByText('first')).toBeInTheDocument()
    expect(screen.queryByLabelText('שם חדש לקבוצה first')).not.toBeInTheDocument()
  })
})
