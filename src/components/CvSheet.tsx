import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Dispatch, RefObject } from 'react'
import { PAGE_HEIGHT, PAGE_WIDTH, bandMinimums, fitLayout, pageCapacity, pageGrid, zoneWidthPercents } from '../model/pageMetrics'
import { paginate } from '../model/pagination'
import type { BlockHeights } from '../model/pagination'
import { zoneLabels } from '../model/labels'
import { isFirstPageOnly, templateZones, templates } from '../model/templates'
import type { Cv, LayoutBand, ZoneId } from '../model/types'
import type { CvAction } from '../state/cvReducer'
import { BlockContent } from './BlockContent'
import { PageZone, ZoneSeparator } from './Page'
import { SheetScaleContext } from './sheetScale'
import type { DragSource, DropTarget } from './pageUtils'

const FALLBACK_HEIGHT = 54
const ITEM_MARGIN = 8

function measure(root: HTMLElement): Record<string, BlockHeights> {
  const result: Record<string, BlockHeights> = {}
  for (const slot of root.querySelectorAll<HTMLElement>('[data-measure-block]')) {
    const id = slot.dataset.measureBlock as string
    const box = slot.getBoundingClientRect()
    const items = Array.from(slot.querySelectorAll<HTMLElement>('.cv-item'))
    if (items.length === 0) { result[id] = { total: box.height }; continue }
    const starts = items.map((item) => item.getBoundingClientRect().top - ITEM_MARGIN)
    const last = items[items.length - 1].getBoundingClientRect()
    result[id] = {
      title: starts[0] - box.top,
      items: starts.map((start, index) => (index + 1 < starts.length ? starts[index + 1] : last.bottom) - start),
      tail: box.bottom - last.bottom,
    }
  }
  return result
}

const bandAxes: [ZoneId, LayoutBand][] = [
  ['header', 'headerHeight'], ['top', 'topHeight'], ['bottom', 'bottomHeight'], ['footer', 'footerHeight'],
]

export function CvSheet({ cv, selectedBlockId, selectedButtonRef, editing, active, target, dispatch }: {
  cv: Cv; selectedBlockId: string | null; selectedButtonRef: RefObject<HTMLButtonElement | null>; editing: boolean
  active: DragSource | null; target: DropTarget | null; dispatch: Dispatch<CvAction>
}) {
  const template = templates[cv.templateId]
  const zones = templateZones(template)
  const viewportRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [sheetHeight, setSheetHeight] = useState(PAGE_HEIGHT)
  const [heights, setHeights] = useState<Record<string, BlockHeights>>({})
  const measured = useRef(false)

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const update = () => setScale(Math.min(1, Math.max(0.1, viewport.clientWidth / PAGE_WIDTH)))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const sheet = sheetRef.current
    if (!sheet) return
    const update = () => setSheetHeight(sheet.offsetHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const run = () => {
      const root = measureRef.current
      if (!root) return
      const next = measure(root)
      setHeights((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next)
    }
    let timer: number | undefined
    if (!measured.current) { measured.current = true; run() } else timer = window.setTimeout(run, 80)
    void document.fonts?.ready.then(run)
    return () => window.clearTimeout(timer)
  }, [cv.blocks, cv.basics, cv.layout, cv.templateId, cv.language])

  const known = useMemo(() => {
    const result: Record<string, BlockHeights> = {}
    for (const block of cv.blocks) result[block.id] = heights[block.id] ?? { total: FALLBACK_HEIGHT }
    return result
  }, [cv.blocks, heights])

  // Chaque bande grandit au moins jusqu'à son contenu : rien n'est jamais caché
  const minimums = useMemo(() => {
    const content: Partial<Record<ZoneId, number>> = {}
    for (const block of cv.blocks) {
      if (!isFirstPageOnly(block.zone)) continue
      const h = known[block.id]
      content[block.zone] = (content[block.zone] ?? 0) + ('total' in h ? h.total : h.title + h.items.reduce((sum, item) => sum + item, 0) + (h.tail ?? 0))
    }
    return bandMinimums(cv.templateId, content)
  }, [cv.blocks, cv.templateId, known])
  const layout = useMemo(() => fitLayout(cv.templateId, cv.layout, minimums), [cv.templateId, cv.layout, minimums])
  const shownCv = useMemo(() => ({ ...cv, layout }), [cv, layout])

  const pages = useMemo(() => paginate(
    zones.map((zone) => ({ zone: zone.id, blockIds: cv.blocks.filter((block) => block.zone === zone.id).map((block) => block.id) })),
    pageCapacity(cv.templateId, layout), known), [cv.blocks, layout, cv.templateId, known, zones])

  const overflowingZones = zones.filter((zone) =>
    isFirstPageOnly(zone.id) && pages[0]?.zones[zone.id]?.some((piece) => piece.tooLong))
  const tooLong = pages.flatMap((page) => Object.values(page.zones).flat()).find((piece) =>
    piece?.tooLong && !zones.some((zone) => isFirstPageOnly(zone.id) && pageHasPiece(pages[0], zone.id, piece.blockId)))
  const tooLongTitle = tooLong ? cv.blocks.find((block) => block.id === tooLong.blockId)?.title : ''
  const widths = zoneWidthPercents(cv.templateId, cv.layout)

  return (
    <div className="sheet-viewport" ref={viewportRef}>
      <p className="preview-heading">Aperçu A4 · n° {template.number} · {template.name}</p>
      {/* Bandeau d'alertes toujours présent, de hauteur réservée : la feuille ne saute pas quand une alerte apparaît pendant qu'on pousse une ligne */}
      <div className="sheet-banner" role="status">
        {pages.length === 2 && <p className="info">{cv.language === 'en' ? 'Your CV is 2 pages long.' : 'Ton CV fait 2 pages.'}</p>}
        {pages.length >= 3 && <p className="warning">{cv.language === 'en'
          ? `Your CV is ${pages.length} pages long: a CV ideally fits on 1 or 2 pages. Consider shortening it.`
          : `Ton CV fait ${pages.length} pages : un CV tient idéalement sur 1 ou 2 pages. Pense à raccourcir.`}</p>}
        {tooLong && <p className="warning">{cv.language === 'en'
          ? `The “${tooLongTitle}” block is longer than a full page.`
          : `Le bloc « ${tooLongTitle} » est plus long qu'une page entière.`}</p>}
        {overflowingZones.map((zone) => {
          // Une bande ne tient que sur la page 1 : en un clic, son dernier bloc part dans la zone principale, qui continue en page 2
          const last = cv.blocks.filter((block) => block.zone === zone.id).at(-1)
          const column = zones.find((item) => item.id === 'main' || item.id === 'col1')?.id
          return <p className="error" key={zone.id}>{cv.language === 'en'
            ? `The “${zoneLabels.en[zone.id]}” area is taller than the page.`
            : `La zone « ${zoneLabels.fr[zone.id]} » est plus haute que la page.`}
            {last && column && <button type="button" className="banner-action" onClick={() => dispatch({
              type: 'moveTo', blockId: last.id, zone: column, index: cv.blocks.filter((block) => block.zone === column).length,
            })}>{cv.language === 'en' ? `Move “${last.title}” to the ${zoneLabels.en[column].toLowerCase()}` : `Déplacer « ${last.title} » dans la ${zoneLabels.fr[column].toLowerCase()}`}</button>}
          </p>
        })}
      </div>
      <SheetScaleContext.Provider value={scale}>
        <div className="sheet-scaler" style={{ width: PAGE_WIDTH * scale, height: sheetHeight * scale, ['--scale' as string]: scale }}>
          <div className="sheet" ref={sheetRef} style={{ width: PAGE_WIDTH, transform: `scale(${scale})` }}>
            {pages.map((page, pageIndex) => {
              const grid = pageGrid(template, layout, pageIndex)
              const pageZones = zones.filter((zone) => pageIndex === 0 || !isFirstPageOnly(zone.id))
              return (
                <div className="sheet-page-wrap" key={pageIndex}>
                  <p className="page-label" lang="fr">Page {pageIndex + 1}</p>
                  <div className={`page page-${template.id}`} lang={cv.language}
                    style={{ ...grid }}
                    onClick={(event) => {
                      if (event.target instanceof Element && !event.target.closest('button, a, [role="separator"]')) {
                        dispatch({ type: 'select', blockId: null })
                      }
                    }}>
                    {pageZones.map((zone) => (
                      <PageZone key={zone.id} zone={zone.id} pageIndex={pageIndex} pieces={page.zones[zone.id] ?? []}
                        isLast={!pages.slice(pageIndex + 1).some((later) => later.zones[zone.id])} cv={cv}
                        selectedBlockId={selectedBlockId} selectedButtonRef={selectedButtonRef} editing={editing}
                        active={active} target={target} dispatch={dispatch} />
                    ))}
                    {pageIndex === 0 && (template.columns !== 'one' || template.bottomSplit) && <ZoneSeparator axis="columnSplit" cv={shownCv} pageIndex={pageIndex} dispatch={dispatch} />}
                    {pageIndex === 0 && bandAxes.filter(([zone]) => zones.some((item) => item.id === zone))
                      .map(([zone, axis]) => <ZoneSeparator key={zone} axis={axis} cv={shownCv} minimum={minimums[zone] ?? 0} pageIndex={pageIndex} dispatch={dispatch} />)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </SheetScaleContext.Provider>
      <div className="measure-box" ref={measureRef} aria-hidden="true">
        {zones.map((zone) => (
          <section key={zone.id} className={`page-zone zone-${zone.id}`} lang={cv.language}
            style={{ width: PAGE_WIDTH * (widths[zone.id] ?? 100) / 100 }}>
            <div className="zone-content">
              {cv.blocks.filter((block) => block.zone === zone.id).map((block) => (
                <div className="sortable-slot" key={block.id} data-measure-block={block.id}>
                  <div className="page-block-wrap"><div className="page-block-shell">
                    <div className="page-block-content"><BlockContent block={block} cv={cv} /></div>
                  </div></div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function pageHasPiece(page: { zones: Partial<Record<ZoneId, { blockId: string }[]>> }, zone: ZoneId, blockId: string): boolean {
  return page.zones[zone]?.some((piece) => piece.blockId === blockId) ?? false
}
