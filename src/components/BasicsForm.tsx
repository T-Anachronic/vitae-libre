import { useState } from 'react'
import { isValidBirthAge, isValidIsoDate } from '../model/dates'
import type { Basics, CvLanguage, VisibleField } from '../model/types'
import { DatePicker } from './DatePicker'
import { PhotoField } from './PhotoField'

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

export function BasicsForm({ basics, language, onChange }: {
  basics: Basics; language: CvLanguage; onChange: (partial: Partial<Basics>) => void
}) {
  const [birthMode, setBirthMode] = useState<'date' | 'age'>(() => basics.birthDate.value.startsWith('age:') ? 'age' : 'date')
  function update(key: BasicsKey, field: VisibleField) {
    onChange({ [key]: field })
  }

  return (
    <div className="basics-form">
      {language === 'en' && (basics.birthDate.visible || basics.photo.visible) && <div className="english-advice">
        <span className="english-advice-icon" aria-hidden="true">i</span>
        <div><p>CV en anglais : au Royaume-Uni et aux États-Unis, on n'indique en général ni photo, ni date de naissance, ni âge.</p>
          <button type="button" onClick={() => onChange({
            birthDate: { ...basics.birthDate, visible: false },
            photo: { ...basics.photo, visible: false },
          })}>Masquer ces champs sur ce CV</button>
        </div>
      </div>}
      <p>Coche « Visible » pour afficher le champ sur le CV.</p>
      <div className="form-photo"><span className="form-photo-title">Photo</span>
        <PhotoField photo={basics.photo} onChange={(photo) => onChange({ photo })} compact />
        <p className="photo-note">Elle reste dans ton navigateur, recadrée en carré. Elle s'affiche à côté de ton nom (pas sur le n° 30).</p>
      </div>
      {fields.map(({ key, label }) => key === 'birthDate' ? (
        <div className="birth-field" key={key}>
          <div className="birth-heading"><span>{label}</span>
            <label className="check-field"><input type="checkbox" aria-label={`Visible : ${label}`} checked={basics.birthDate.visible}
              onChange={(event) => update('birthDate', { ...basics.birthDate, visible: event.target.checked })} />Visible</label>
          </div>
          <fieldset className="birth-mode"><legend className="visually-hidden">Format de la naissance</legend>
            <label><input type="radio" name="birth-mode" checked={birthMode === 'date'} onChange={() => setBirthMode('date')} /> Date</label>
            <label><input type="radio" name="birth-mode" checked={birthMode === 'age'} onChange={() => setBirthMode('age')} /> Âge seulement</label>
          </fieldset>
          {birthMode === 'date' ? <DatePicker label="Date de naissance" value={basics.birthDate.value}
            onChange={(value) => update('birthDate', { ...basics.birthDate, value })} /> :
            <label className="form-field">Âge
              <input type="number" lang={language} spellCheck min="16" max="99" step="1"
                value={basics.birthDate.value.startsWith('age:') ? basics.birthDate.value.slice(4) : ''}
                aria-invalid={!isValidBirthAge(basics.birthDate.value)}
                onChange={(event) => update('birthDate', { ...basics.birthDate, value: event.target.value ? `age:${event.target.value}` : '' })} />
            </label>}
          {!isValidBirthAge(basics.birthDate.value) && <p className="date-error" role="alert">L’âge doit être compris entre 16 et 99 ans.</p>}
          {basics.birthDate.value && !isValidIsoDate(basics.birthDate.value) && !basics.birthDate.value.startsWith('age:') &&
            <p>Valeur existante : {basics.birthDate.value}</p>}
        </div>
      ) : (
        <div className="basics-row" key={key}>
          <label className="form-field">
            {label}
            <input type="text" lang={language} spellCheck value={basics[key].value} onChange={(event) => update(key, { ...basics[key], value: event.target.value })} />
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
