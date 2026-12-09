import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Dispatch, RefObject } from 'react'
import { PAGE_HEIGHT, PAGE_WIDTH, hasHeader, pageCapacity, zoneWidthPercents } from '../model/pageMetrics'
import { paginate } from '../model/pagination'
import type { BlockHeights } from '../model/pagination'
import { templates } from '../model/templates'
import type { Cv } from '../model/types'
import type { CvAction } from '../state/cvReducer'
import { BlockContent } from './BlockContent'
import { PageZone, ZoneSeparator } from './Page'
import { SheetScaleContext } from './sheetScale'
import type { DragSource, DropTarget } from './pageUtils'

const FALLBACK_HEIGHT = 54
const ITEM_MARGIN = 8

// Mesure la hauteur de chaque bloc (et de chaque élément) dans le conteneur caché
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

export function CvSheet({ cv, selectedBlockId, selectedButtonRef, editing, active, target, dispatch }: {
  cv: Cv; selectedBlockId: string | null; selectedButtonRef: RefObject<HTMLButtonElement | null>; editing: boolean
  active: DragSource | null; target: DropTarget | null; dispatch: Dispatch<CvAction>
}) {
  const template = templates[cv.templateId]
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

  // Mesure au premier rendu, puis avec un court anti-rebond quand le CV ou la mise en page change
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

  const pages = useMemo(() => {
    const known: Record<string, BlockHeights> = {}
    for (const block of cv.blocks) known[block.id] = heights[block.id] ?? { total: FALLBACK_HEIGHT }
    return paginate(
      template.zones.map((zone) => ({ zone: zone.id, blockIds: cv.blocks.filter((block) => block.zone === zone.id).map((block) => block.id) })),
      pageCapacity(cv.templateId, cv.layout), known)
  }, [cv.blocks, cv.layout, cv.templateId, heights, template])

  const tooLong = pages.flatMap((page) => Object.values(page.zones).flat()).find((piece) => piece?.tooLong)
  const tooLongTitle = tooLong ? cv.blocks.find((block) => block.id === tooLong.blockId)?.title : ''
  const widths = zoneWidthPercents(cv.templateId, cv.layout)
  const headed = hasHeader(cv.templateId)
  const oneColumn = cv.templateId === 'une-colonne'

  return (
    <div className="sheet-viewport" ref={viewportRef}>
      <p className="preview-heading">Aperçu A4 · modèle {template.name}</p>
      {(pages.length > 1 || tooLong) && <div className="sheet-banner" role="status">
        {/* Les alertes de pages suivent la langue du CV */}
        {pages.length === 2 && <p className="info">{cv.language === 'en' ? 'Your CV is 2 pages long.' : 'Ton CV fait 2 pages.'}</p>}
        {pages.length >= 3 && <p className="warning">{cv.language === 'en'
          ? `Your CV is ${pages.length} pages long: a CV ideally fits on 1 or 2 pages. Consider shortening it.`
          : `Ton CV fait ${pages.length} pages : un CV tient idéalement sur 1 ou 2 pages. Pense à raccourcir.`}</p>}
        {tooLong && <p className="warning">{cv.language === 'en'
          ? `The “${tooLongTitle}” block is longer than a full page.`
          : `Le bloc « ${tooLongTitle} » est plus long qu'une page entière.`}</p>}
      </div>}
      <SheetScaleContext.Provider value={scale}>
        <div className="sheet-scaler" style={{ width: PAGE_WIDTH * scale, height: sheetHeight * scale, ['--scale' as string]: scale }}>
          <div className="sheet" ref={sheetRef} style={{ width: PAGE_WIDTH, transform: `scale(${scale})` }}>
            {pages.map((page, pageIndex) => {
              const withHeader = headed && pageIndex === 0
              return (
                <div className="sheet-page-wrap" key={pageIndex}>
                  <p className="page-label" lang="fr">Page {pageIndex + 1}</p>
                  <div className={`page page-${cv.templateId}`} lang={cv.language}
                    style={{
                      gridTemplateColumns: oneColumn ? '100%' : `${cv.layout.columnSplit}% ${100 - cv.layout.columnSplit}%`,
                      gridTemplateRows: withHeader ? `${cv.layout.headerHeight}% ${100 - cv.layout.headerHeight}%` : 'minmax(0, 1fr)',
                    }}
                    onClick={(event) => {
                      if (event.target instanceof Element && !event.target.closest('button, a, [role="separator"]')) dispatch({ type: 'select', blockId: null })
                    }}>
                    {template.zones.filter((zone) => zone.id !== 'header' || withHeader).map((zone) => (
                      <PageZone key={zone.id} zone={zone.id} pageIndex={pageIndex} pieces={page.zones[zone.id] ?? []}
                        isLast={!pages.slice(pageIndex + 1).some((later) => later.zones[zone.id])} cv={cv}
                        selectedBlockId={selectedBlockId} selectedButtonRef={selectedButtonRef} editing={editing}
                        active={active} target={target} dispatch={dispatch} />
                    ))}
                    {!oneColumn && <ZoneSeparator axis="columnSplit" cv={cv} pageIndex={pageIndex} dispatch={dispatch} />}
                    {withHeader && (oneColumn || cv.templateId === 'bandeau-deux-colonnes') && <ZoneSeparator axis="headerHeight" cv={cv} pageIndex={pageIndex} dispatch={dispatch} />}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </SheetScaleContext.Provider>
      <div className="measure-box" ref={measureRef} aria-hidden="true">
        {template.zones.map((zone) => (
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
