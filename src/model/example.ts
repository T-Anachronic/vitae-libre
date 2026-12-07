import { createBlock, createEmptyCv } from './cv'
import type { Cv } from './types'

export function createExampleCv(): Cv {
  const cv = createEmptyCv('CV de Camille Exemple')
  cv.basics.name.value = 'Camille Exemple'
  cv.basics.label.value = 'Chargée de projet numérique'
  cv.basics.location.value = 'Lyon'
  cv.basics.email.value = 'camille@exemple.fr'

  const summary = createBlock('summary', 'main')
  if (summary.type === 'summary') {
    summary.text = 'Je coordonne des projets numériques utiles et accessibles.'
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
      description: 'Coordination de projets et accompagnement des équipes.',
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
      description: 'Formation à la conduite de projets.',
    })
  }
  const skills = createBlock('skills', 'side')
  if (skills.type === 'skills') {
    skills.items.push({
      id: crypto.randomUUID(),
      name: 'Gestion de projet',
      level: 'Confirmé',
      description: 'Organisation et coordination.',
    })
  }
  cv.blocks = [cv.blocks[0], summary, experience, education, skills]
  return cv
}
