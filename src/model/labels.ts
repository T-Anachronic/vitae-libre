import type { BlockType, CvLanguage, ZoneId } from './types'

export const zoneLabels: Record<CvLanguage, Record<ZoneId, string>> = {
  fr: {
    header: 'Bandeau', top: 'Haut', side: 'Colonne étroite', main: 'Zone principale',
    col1: 'Colonne 1', col2: 'Colonne 2', bottom: 'Bas', bottom2: 'Bas à droite', footer: 'Pied de page',
  },
  en: {
    header: 'Banner', top: 'Top', side: 'Narrow column', main: 'Main area',
    col1: 'Column 1', col2: 'Column 2', bottom: 'Bottom', bottom2: 'Bottom right', footer: 'Footer',
  },
}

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

export const cvBlockTitles: Record<CvLanguage, Record<BlockType, string>> = {
  fr: {
    identity: blockLabels.identity.title, summary: blockLabels.summary.title, experience: blockLabels.experience.title,
    volunteer: blockLabels.volunteer.title, education: blockLabels.education.title, certificates: blockLabels.certificates.title,
    skills: blockLabels.skills.title, computerSkills: blockLabels.computerSkills.title, softSkills: blockLabels.softSkills.title,
    languages: blockLabels.languages.title, awards: blockLabels.awards.title, references: blockLabels.references.title,
    interests: blockLabels.interests.title, free: blockLabels.free.title,
  },
  en: {
    identity: 'Identity', summary: 'Profile', experience: 'Work Experience', volunteer: 'Volunteer Experience',
    education: 'Education', certificates: 'Certifications', skills: 'Skills', computerSkills: 'Technical Skills',
    softSkills: 'Soft Skills', languages: 'Languages', awards: 'Achievements', references: 'References',
    interests: 'Interests', free: 'Additional Information',
  },
}

export function defaultBlockTitle(type: BlockType, language: CvLanguage): string {
  return cvBlockTitles[language][type]
}

export function levelSuggestions(type: BlockType, language: CvLanguage): string[] {
  if (type === 'languages') return language === 'fr'
    ? ['Langue maternelle', 'Bilingue', 'Courant (C1)', 'Avancé (B2)', 'Intermédiaire (B1)', 'Notions (A2)']
    : ['Native', 'Bilingual', 'Fluent (C1)', 'Advanced (B2)', 'Intermediate (B1)', 'Basic (A2)']
  if (type === 'skills' || type === 'computerSkills') return language === 'fr'
    ? ['Expert', 'Confirmé', 'Intermédiaire', 'Débutant']
    : ['Expert', 'Advanced', 'Intermediate', 'Beginner']
  return []
}
