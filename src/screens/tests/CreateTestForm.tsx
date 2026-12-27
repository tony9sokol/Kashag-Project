import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { FieldMessage } from '../../components/FieldMessage'
import { fieldClass } from '../../components/fieldErrors'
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
    await navigate(`/tests/${testId}/settings`)
  }

  return (
    <form className="form" onSubmit={handleSubmit(handleCreate)}>
      <label className={fieldClass('form-field', formState.errors.name?.message)}>
        <span>שם המבחן</span>
        <input aria-label="שם המבחן" autoFocus autoComplete="off" {...register('name')} />
        <FieldMessage id="new-test-name-error" message={formState.errors.name?.message} />
      </label>
      <button type="submit" className="button primary" disabled={formState.isSubmitting}>
        יצירה
      </button>
    </form>
  )
}
