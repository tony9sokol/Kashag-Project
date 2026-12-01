import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { createTest } from '../../db/testsRepository'

const createTestSchema = z.object({
  name: z.string().trim().min(1, 'צריך לתת שם למבחן').max(60, 'שם ארוך מדי'),
})

type CreateTestValues = z.infer<typeof createTestSchema>

export function CreateTestForm() {
  const navigate = useNavigate()
  const { register, handleSubmit, formState } = useForm<CreateTestValues>({
    resolver: zodResolver(createTestSchema),
    defaultValues: { name: '' },
  })

  async function handleCreate(values: CreateTestValues) {
    const testId = await createTest({ name: values.name, kind: 'alon' })
    await navigate(`/tests/${testId}/roster`)
  }

  return (
    <form className="card stacked-form" onSubmit={handleSubmit(handleCreate)}>
      <label htmlFor="new-test-name">מבחן חדש</label>
      <div className="inline-form">
        <input id="new-test-name" placeholder="שם המבחן, למשל מחזור מרץ" {...register('name')} />
        <button type="submit" disabled={formState.isSubmitting}>
          יצירה
        </button>
      </div>
      {formState.errors.name && <p className="field-error">{formState.errors.name.message}</p>}
      <p className="hint-text">הצוותים מועתקים מהמבחן האחרון.</p>
    </form>
  )
}
