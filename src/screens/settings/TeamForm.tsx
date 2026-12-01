import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useToast } from '../../components/toast/toastContext'
import type { Team } from '../../db/schema'
import { addTeam, updateTeam, type TeamSaveResult } from '../../db/teamsRepository'

const teamSchema = z.object({
  name: z.string().trim().min(1, 'צריך שם צוות'),
  company: z.string().trim().min(1, 'צריך פלוגה'),
})

type TeamValues = z.infer<typeof teamSchema>

interface TeamFormProps {
  testId: string
  editedTeam: Team | null
  companies: string[]
  onDone: () => void
}

export function TeamForm({ testId, editedTeam, companies, onDone }: TeamFormProps) {
  const showToast = useToast()
  const { register, handleSubmit, reset, formState } = useForm<TeamValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: editedTeam?.name ?? '', company: editedTeam?.company ?? '' },
  })

  async function handleSave(values: TeamValues) {
    const result = await saveTeam(testId, editedTeam, values)
    if (!result.isSaved) {
      showToast('כבר יש צוות בשם הזה', 'error')
      return
    }
    reset({ name: '', company: values.company })
    onDone()
  }

  return (
    <form className="team-form" onSubmit={handleSubmit(handleSave)}>
      <input aria-label="שם צוות" placeholder="צוות" {...register('name')} />
      <input aria-label="פלוגה" placeholder="פלוגה" list="company-options" {...register('company')} />
      <datalist id="company-options">
        {companies.map((company) => (
          <option key={company} value={company} />
        ))}
      </datalist>
      <button type="submit" className="small-button primary">
        {editedTeam ? 'שמירה' : 'הוספה'}
      </button>
      {editedTeam && (
        <button type="button" className="small-button" onClick={onDone}>
          ביטול
        </button>
      )}
      {(formState.errors.name || formState.errors.company) && (
        <p className="field-error">{formState.errors.name?.message ?? formState.errors.company?.message}</p>
      )}
    </form>
  )
}

function saveTeam(testId: string, editedTeam: Team | null, values: TeamValues): Promise<TeamSaveResult> {
  return editedTeam ? updateTeam(editedTeam, values.name, values.company) : addTeam(testId, values.name, values.company)
}
