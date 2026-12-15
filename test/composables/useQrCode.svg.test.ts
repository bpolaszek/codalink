// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import {
  DEFAULT_QR_STYLE,
  useQrCode,
  type QrStyle,
} from '../../app/composables/useQrCode'

const DOTS_TYPES: QrStyle['dotsType'][] = ['square', 'rounded', 'dots']

async function exportSvg(dotsType: QrStyle['dotsType']) {
  const { getBlob } = useQrCode(
    ref(null),
    ref('https://example.com/'),
    ref({ ...DEFAULT_QR_STYLE, color: '#123456', dotsType }),
  )
  return (await getBlob('svg')).text()
}

describe('useQrCode SVG export', () => {
  it.each(DOTS_TYPES)('is valid XML without clip paths (%s)', async (type) => {
    const svg = await exportSvg(type)
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')

    expect(doc.querySelector('parsererror')).toBeNull()
    expect(svg).not.toMatch(/clip-path|clipPath|clip-rule/i)
    // Background, modules, 3 finder rings and 3 finder centers
    expect(doc.querySelectorAll('svg > g[fill]')).toHaveLength(8)
  })

  it('keeps the draw order and the fill colors', async () => {
    const doc = new DOMParser().parseFromString(
      await exportSvg('square'),
      'image/svg+xml',
    )
    const fills = [...doc.querySelectorAll('svg > g')].map((g) =>
      g.getAttribute('fill'),
    )

    expect(fills).toEqual(['#ffffff', '#123456', ...Array(6).fill('#123456')])
  })

  it('keeps finder rings hollow with fill-rule instead of clip-rule', async () => {
    const svg = await exportSvg('square')

    expect(svg).toContain('fill-rule="evenodd"')
  })
})
