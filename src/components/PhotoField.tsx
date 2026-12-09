import { useRef, useState } from 'react'
import type { Basics } from '../model/types'

// Taille de la photo enregistrée : un carré assez net pour l'impression, assez léger pour le navigateur
const PHOTO_SIZE = 400

// Recadre l'image au centre en carré et la réduit, entièrement dans le navigateur
async function toSquarePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const side = Math.min(image.naturalWidth, image.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = PHOTO_SIZE
    canvas.height = PHOTO_SIZE
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Dessin impossible')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE)
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE)
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(url)
  }
}

type Photo = Basics['photo']

// Choix de la photo, dans « Mes informations » (un seul endroit : jamais deux boutons qui font la même chose)
export function PhotoField({ photo, onChange, compact = false }: { photo: Photo; onChange: (photo: Photo) => void; compact?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')

  async function choose(file: File | undefined) {
    if (!file) return
    setError('')
    try {
      onChange({ dataUrl: await toSquarePhoto(file), visible: true })
    } catch {
      setError('Ce fichier n\'est pas une image lisible. Essaie une photo en JPG ou en PNG.')
    }
  }

  return <div className={`photo-field${compact ? ' compact' : ''}`}>
    <div className="photo-preview">
      {photo.dataUrl ? <img src={photo.dataUrl} alt="Ta photo" /> : <span>Pas encore de photo</span>}
    </div>
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Fichier de la photo"
      onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = '' }} />
    <div className="photo-actions">
      <button type="button" className="save-editor" onClick={() => inputRef.current?.click()}>
        {photo.dataUrl ? 'Changer la photo' : 'Choisir une photo'}
      </button>
      {photo.dataUrl && <button type="button" className="cancel-editor" onClick={() => {
        if (window.confirm('Retirer la photo de ce CV ?')) onChange({ dataUrl: null, visible: true })
      }}>Retirer la photo</button>}
    </div>
    {photo.dataUrl && <label className="photo-toggle">
      <input type="checkbox" checked={photo.visible} onChange={(event) => onChange({ ...photo, visible: event.target.checked })} />
      Afficher la photo sur le CV
    </label>}
    {error && <p className="photo-error" role="alert">{error}</p>}
  </div>
}
