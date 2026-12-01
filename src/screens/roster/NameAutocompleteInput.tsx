import type { ChangeEvent } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { useKnownSoldiers, type KnownSoldier } from '../../db/hooks'
import type { Gender, Team } from '../../db/schema'
import { normalizeSoldierName } from '../../db/soldiersRepository'

export interface KnownSoldierDetails {
  gender: Gender
  teamId: string | null
}

interface NameAutocompleteInputProps {
  teams: Team[]
  registration: UseFormRegisterReturn<'name'>
  onKnownSoldierPicked: (details: KnownSoldierDetails) => void
}

export function NameAutocompleteInput({ teams, registration, onKnownSoldierPicked }: NameAutocompleteInputProps) {
  const knownSoldiers = useKnownSoldiers()
  const knownNames = [...new Set(knownSoldiers.map((soldier) => soldier.name))]

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    void registration.onChange(event)
    const details = findKnownSoldierDetails(knownSoldiers, teams, event.target.value)
    if (details) onKnownSoldierPicked(details)
  }

  return (
    <>
      <input
        aria-label="שם מלא"
        placeholder="שם מלא"
        list="known-names"
        autoComplete="off"
        {...registration}
        onChange={handleChange}
      />
      <datalist id="known-names">
        {knownNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </>
  )
}

function findKnownSoldierDetails(
  knownSoldiers: KnownSoldier[],
  teams: Team[],
  typedName: string,
): KnownSoldierDetails | null {
  const name = normalizeSoldierName(typedName)
  const match = knownSoldiers.find((soldier) => soldier.name === name)
  if (!match) return null
  const sameTeam = teams.find((team) => team.name === match.teamName)
  return { gender: match.gender, teamId: sameTeam?.id ?? null }
}
