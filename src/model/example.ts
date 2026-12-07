import { createBlock, createEmptyCv } from './cv'
import { richTextFromPlain } from './richText'
import type { Cv, CvLanguage } from './types'

export function createExampleCv(language: CvLanguage): Cv {
  const en = language === 'en'
  const cv = createEmptyCv(en ? 'Camille Example CV' : 'CV de Camille Exemple', 'lateral-gauche', language)
  cv.basics.name.value = en ? 'Camille Example' : 'Camille Exemple'
  cv.basics.label.value = en ? 'Digital Project Manager' : 'Chargée de projet numérique'
  cv.basics.location.value = en ? 'London' : 'Lyon'
  cv.basics.email.value = en ? 'camille@example.com' : 'camille@exemple.fr'

  const summary = createBlock('summary', 'main', language)
  if (summary.type === 'summary') {
    summary.text = richTextFromPlain(en ? 'I coordinate useful and accessible digital projects.' : 'Je coordonne des projets numériques utiles et accessibles.')
  }
  const experience = createBlock('experience', 'main', language)
  if (experience.type === 'experience') {
    experience.items.push({
      id: crypto.randomUUID(),
      position: en ? 'Digital Project Manager' : 'Chargée de projet numérique',
      organization: en ? 'Example Association' : 'Association Exemple',
      location: en ? 'London' : 'Lyon',
      startDate: '2021-09',
      endDate: '',
      current: true,
      description: {
        type: 'doc',
        content: [{
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: en ? 'Project coordination.' : 'Coordination de projets.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: en ? 'Supporting teams.' : 'Accompagnement des équipes.' }] }] },
          ],
        }],
      },
    })
  }
  const education = createBlock('education', 'main', language)
  if (education.type === 'education') {
    education.items.push({
      id: crypto.randomUUID(),
      degree: en ? 'Master’s in Project Management' : 'Master en gestion de projet',
      institution: en ? 'Example University' : 'Université Exemple',
      location: en ? 'London' : 'Lyon',
      startDate: '2018-09',
      endDate: '2020-06',
      description: richTextFromPlain(en ? 'Training in project management.' : 'Formation à la conduite de projets.'),
    })
  }
  const skills = createBlock('skills', 'side', language)
  if (skills.type === 'skills') {
    skills.items.push({
      id: crypto.randomUUID(),
      name: en ? 'Project management' : 'Gestion de projet',
      level: en ? 'Advanced' : 'Confirmé',
      description: richTextFromPlain(en ? 'Organisation and coordination.' : 'Organisation et coordination.'),
    })
  }
  cv.blocks = [createBlock('identity', 'side', language), summary, experience, education, skills]
  return cv
}
