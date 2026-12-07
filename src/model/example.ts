import { createBlock, createEmptyCv } from './cv'
import { richTextFromPlain } from './richText'
import type { Cv, CvLanguage } from './types'

export function createExampleCv(language: CvLanguage): Cv {
  const cv = createEmptyCv('CV de Camille Exemple', 'lateral-gauche', language)
  cv.basics.name.value = 'Camille Exemple'
  cv.basics.label.value = 'Chargée de projet numérique'
  cv.basics.location.value = 'Lyon'
  cv.basics.email.value = 'camille@exemple.fr'

  const summary = createBlock('summary', 'main')
  if (summary.type === 'summary') {
    summary.text = richTextFromPlain('Je coordonne des projets numériques utiles et accessibles.')
  }
  const experience = createBlock('experience', 'main')
  if (experience.type === 'experience') {
    experience.items.push({
      id: crypto.randomUUID(),
      position: 'Chargée de projet numérique',
      organization: 'Association Exemple',
      location: 'Lyon',
      startDate: '2021-09',
      endDate: '',
      current: true,
      description: {
        type: 'doc',
        content: [{
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Coordination de projets.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Accompagnement des équipes.' }] }] },
          ],
        }],
      },
    })
  }
  const education = createBlock('education', 'main')
  if (education.type === 'education') {
    education.items.push({
      id: crypto.randomUUID(),
      degree: 'Master en gestion de projet',
      institution: 'Université Exemple',
      location: 'Lyon',
      startDate: '2018-09',
      endDate: '2020-06',
      description: richTextFromPlain('Formation à la conduite de projets.'),
    })
  }
  const skills = createBlock('skills', 'side')
  if (skills.type === 'skills') {
    skills.items.push({
      id: crypto.randomUUID(),
      name: 'Gestion de projet',
      level: 'Confirmé',
      description: richTextFromPlain('Organisation et coordination.'),
    })
  }
  cv.blocks = [createBlock('identity', 'side'), summary, experience, education, skills]
  return cv
}
