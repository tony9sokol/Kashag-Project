import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useToast } from '../../components/toast/toastContext'
import type { Soldier, TestData } from '../../db/schema'
import { soldierFormSchema, toSoldierInput, type SoldierFormValues } from '../../db/soldierValidation'
import { saveSoldier, type SoldierSaveResult } from '../../db/soldiersRepository'

export function useSoldierForm(testData: TestData, editedSoldier: Soldier | null, onDone: () => void) {
  const showToast = useToast()
  const form = useForm<SoldierFormValues>({
    resolver: zodResolver(soldierFormSchema),
    defaultValues: buildDefaultValues(editedSoldier),
  })

  async function handleSave(values: SoldierFormValues) {
    const existing = editedSoldier ? { soldierId: editedSoldier.id, expectedUpdatedAt: editedSoldier.updatedAt } : null
    const input = toSoldierInput(values, editedSoldier?.bib ?? null)
    const result = await saveSoldier(testData.test.id, input, existing)
    if (!result.isSaved) {
      showToast(describeSaveConflict(result), 'error')
      return
    }
    showToast(`${values.name.trim()} נשמר`)
    form.reset({ ...buildDefaultValues(null), teamId: values.teamId })
    onDone()
  }

  return { form, handleSave: form.handleSubmit(handleSave) }
}

export function describeSaveConflict(result: Exclude<SoldierSaveResult, { isSaved: true }>): string {
  switch (result.reason) {
    case 'numTaken':
      return `המספר כבר שייך ל${result.takenByName}`
    case 'cadetTaken':
      return result.existingBib === null
        ? 'החייל הזה כבר רשום בצוות'
        : `החייל הזה כבר רשום בצוות עם מספר ${result.existingBib}`
    case 'moved':
      return 'הרישום השתנה בינתיים. פותחים אותו מחדש מהרשימה.'
  }
}

function buildDefaultValues(soldier: Soldier | null): SoldierFormValues {
  return {
    name: soldier?.name ?? '',
    teamId: soldier?.teamId ?? '',
    gender: soldier?.gender ?? '',
    track: soldier?.track ?? '',
    mark: soldier?.mark ?? '',
  }
}
