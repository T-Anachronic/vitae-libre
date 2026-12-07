import type { BlockType } from './types'

export const blockLabels: Record<BlockType, { title: string; description: string }> = {
  identity: { title: 'Identité', description: 'Nom, contact, liens' },
  summary: { title: 'Titre / Accroche', description: 'Intitulé du poste et un court paragraphe' },
  experience: { title: 'Expériences professionnelles', description: 'Poste, employeur, dates, description' },
  volunteer: { title: 'Expériences associatives', description: 'Bénévolat, engagements' },
  education: { title: 'Formations', description: 'Diplôme, établissement, année' },
  certificates: { title: 'Diplômes complémentaires', description: 'Certifications, permis, habilitations' },
  skills: { title: 'Compétences', description: 'Savoir-faire, avec niveau facultatif' },
  computerSkills: { title: 'Compétences informatiques', description: 'Logiciels et outils, avec niveau' },
  softSkills: { title: 'Atouts / savoir-être', description: 'Qualités personnelles' },
  languages: { title: 'Langues', description: 'Langue et niveau' },
  awards: { title: 'Réalisations / distinctions', description: 'Prix, projets marquants' },
  references: { title: 'Références', description: 'Personnes à contacter, avec leur accord' },
  interests: { title: "Centres d'intérêt", description: 'Loisirs, passions' },
  free: { title: 'Bloc libre', description: 'Un titre et un texte, pour tout le reste' },
}
