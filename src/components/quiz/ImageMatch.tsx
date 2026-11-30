import { useRef, useState, type PointerEvent } from 'react'
import { MousePointerClick } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { QuestionOption } from '@/types/quiz'

interface ImageMatchProps {
  images: string[]
  imageLabels?: string[]
  options: QuestionOption[]
  selectedKeys: string[]
  correctKeys?: string[]
  disabled: boolean
  onSelect: (keys: string[]) => void
}

export function ImageMatch({ images, imageLabels, options, selectedKeys, correctKeys, disabled, onSelect }: ImageMatchProps) {
  const { locale, t } = useI18n()
  const [active, setActive] = useState<number | null>(null)
  const [preview, setPreview] = useState<{ from: number; to: number } | null>(null)
  const pointer = useRef<{ id: number; from: number; x: number; y: number } | null>(null)
  const moved = useRef(false)
  const leftCount = images.length
  const rowCount = Math.max(leftCount, options.length)
  const isLeft = (endpoint: number) => endpoint < leftCount
  const opposite = (a: number, b: number) => isLeft(a) !== isLeft(b)
  const row = (endpoint: number) => isLeft(endpoint) ? endpoint : endpoint - leftCount

  const targetAt = (event: PointerEvent<HTMLDivElement>) => {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-match-endpoint]')
    return target && event.currentTarget.contains(target) ? Number(target.dataset.matchEndpoint) : null
  }

  const connect = (first: number, second: number) => {
    const left = isLeft(first) ? first : second
    const right = options[row(isLeft(first) ? second : first)]
    const next = images.map((_, index) => {
      if (index === left) return selectedKeys[index] === right.key ? '' : right.key
      const key = selectedKeys[index]
      return key !== right.key && options.some((option) => option.key === key) ? key : ''
    })
    while (next.length && !next[next.length - 1]) next.pop()
    onSelect(next)
    setActive(null)
  }

  const activate = (endpoint: number) => {
    if (disabled) return
    if (active !== null && opposite(active, endpoint)) connect(active, endpoint)
    else setActive(active === endpoint ? null : endpoint)
  }

  const startDrag = (event: PointerEvent<HTMLButtonElement>, from: number) => {
    if (disabled || !event.isPrimary || event.button !== 0) return
    moved.current = false
    pointer.current = { id: event.pointerId, from, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = pointer.current
    if (disabled || !drag || drag.id !== event.pointerId) return
    if (!moved.current && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return
    moved.current = true
    setActive(drag.from)
    const to = targetAt(event)
    setPreview(to !== null && opposite(drag.from, to) ? { from: drag.from, to } : null)
  }

  const clearDrag = () => {
    pointer.current = null
    setPreview(null)
  }

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = pointer.current
    if (!drag || drag.id !== event.pointerId) return
    clearDrag()
    if (disabled || !moved.current) return
    const to = targetAt(event)
    if (to !== null && opposite(drag.from, to)) connect(drag.from, to)
    else setActive(null)
  }

  const line = (left: number, right: number, state: string) => {
    const start = left * 100 + 50
    const end = right * 100 + 50
    return <path key={state + left} className={state} d={`M 0 ${start} C 43 ${start}, 57 ${end}, 100 ${end}`} vectorEffect="non-scaling-stroke" />
  }

  const leftLabel = (index: number) => imageLabels?.[index] ?? t('Hình ' + (index + 1), 'Image ' + (index + 1))
  const renderTile = (endpoint: number, label: string, url?: string, partner?: string) => {
    const left = isLeft(endpoint)
    return (
      <button
        type="button"
        key={endpoint}
        className={cn('dv-match-tile', left ? 'is-left' : 'is-right', active === endpoint && !disabled && 'is-active', partner && 'is-linked')}
        style={{ gridColumn: left ? 1 : 3, gridRow: row(endpoint) + 1 }}
        data-match-endpoint={endpoint}
        aria-label={partner ? label + t(', nối với ', ', matched with ') + partner : label}
        aria-pressed={!disabled && active === endpoint}
        onPointerDown={(event) => startDrag(event, endpoint)}
        onClick={(event) => {
          if (event.detail === 0 || !moved.current) activate(endpoint)
        }}
        disabled={disabled}
      >
        {url && <img src={url} alt="" draggable={false} />}
        {(!url || (!left && locale === 'en')) && <span>{label}</span>}
      </button>
    )
  }

  return (
    <>
      {!correctKeys && <p className="dv-instruction"><MousePointerClick aria-hidden />{t('Kéo từ hình này sang hình kia hoặc chạm lần lượt hai hình để nối.', 'Drag between images or tap two images to connect them.')}</p>}
      {correctKeys && <p className="dv-match-legend">{t('Nét liền là cặp bạn đã nối. Nét đứt là cặp đúng cần sửa.', 'Solid lines show your matches. Dashed lines show the correct matches for any mistakes.')}</p>}
      <div
        className="dv-match-board"
        style={{ gridTemplateRows: `repeat(${rowCount}, minmax(0, 1fr))` }}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={() => { clearDrag(); setActive(null) }}
        onLostPointerCapture={clearDrag}
      >
        <svg className="dv-match-lines" style={{ gridRow: `1 / span ${rowCount}` }} viewBox={`0 0 100 ${rowCount * 100}`} preserveAspectRatio="none" aria-hidden="true">
          {selectedKeys.map((key, left) => {
            const right = options.findIndex((option) => option.key === key)
            if (right < 0 || left >= leftCount) return null
            return line(left, right, correctKeys ? (correctKeys[left] === key ? 'is-correct' : 'is-wrong') : 'is-linked')
          })}
          {correctKeys?.map((key, left) => {
            const right = options.findIndex((option) => option.key === key)
            return right >= 0 && selectedKeys[left] !== key ? line(left, right, 'is-solution') : null
          })}
          {preview && !disabled && (isLeft(preview.from)
            ? line(preview.from, row(preview.to), 'is-preview')
            : line(preview.to, row(preview.from), 'is-preview'))}
        </svg>
        {images.map((url, index) => renderTile(index, leftLabel(index), url, options.find((option) => option.key === selectedKeys[index])?.text))}
        {options.map((option, index) => {
          const match = selectedKeys.indexOf(option.key)
          return renderTile(leftCount + index, option.text, option.imageUrl, match >= 0 ? leftLabel(match) : undefined)
        })}
      </div>
    </>
  )
}
