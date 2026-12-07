import type { Basics, VisibleField } from '../model/types'

type BasicsKey = Exclude<keyof Basics, 'photo'>

const fields: { key: BasicsKey; label: string }[] = [
  { key: 'name', label: 'Prénom et nom' },
  { key: 'label', label: 'Poste recherché' },
  { key: 'email', label: 'E-mail' },
  { key: 'phone', label: 'Téléphone' },
  { key: 'location', label: 'Ville ou région' },
  { key: 'birthDate', label: 'Date de naissance ou âge' },
  { key: 'drivingLicense', label: 'Permis de conduire' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'website', label: 'Site web ou portfolio' },
  { key: 'custom', label: 'Champ libre' },
]

export function BasicsForm({ basics, onChange }: {
  basics: Basics; onChange: (partial: Partial<Basics>) => void
}) {
  function update(key: BasicsKey, field: VisibleField) {
    onChange({ [key]: field })
  }

  return (
    <div className="basics-form">
      <p>Coche « Visible » pour afficher le champ sur le CV.</p>
      {fields.map(({ key, label }) => (
        <div className="basics-row" key={key}>
          <label className="form-field">
            {label}
            <input type="text" value={basics[key].value} onChange={(event) => update(key, { ...basics[key], value: event.target.value })} />
          </label>
          <label className="check-field">
            <input type="checkbox" aria-label={`Visible : ${label}`} checked={basics[key].visible} onChange={(event) => update(key, { ...basics[key], visible: event.target.checked })} />
            Visible
          </label>
        </div>
      ))}
    </div>
  )
}
