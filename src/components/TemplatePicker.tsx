import { defaultLayout } from '../model/cv'
import { pageGrid } from '../model/pageMetrics'
import { templateList, templateZones } from '../model/templates'
import type { Template } from '../model/templates'
import type { TemplateId } from '../model/types'

export function TemplateThumbnail({ template }: { template: Template }) {
  const grid = pageGrid(template, defaultLayout(template.id), 0)
  return <span className="template-thumbnail" aria-hidden="true" style={{ ...grid }}>
    {templateZones(template).map((zone) =>
      <span key={zone.id} className={`thumbnail-${zone.id}`} style={{ gridArea: zone.id }} />)}
  </span>
}

export function TemplatePicker({ selected, onSelect, compact = false }: {
  selected: TemplateId | null
  onSelect: (templateId: TemplateId) => void
  compact?: boolean
}) {
  return <div className={`template-picker${compact ? ' compact' : ''}`}>
    <div className="template-choices" role="list">
        {templateList.map((template) => <button key={template.id} type="button" role="listitem"
          className={selected === template.id ? 'selected' : undefined}
          aria-pressed={selected === template.id} onClick={() => onSelect(template.id)}>
          <TemplateThumbnail template={template} />
          <span><small>n° {template.number}</small> {template.name}</span>
          {selected === template.id && <em>Choisi</em>}
        </button>)}
      </div>
  </div>
}
