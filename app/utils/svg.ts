const SVG_NS = 'http://www.w3.org/2000/svg'
const XML_DECLARATION = '<?xml version="1.0" standalone="no"?>\r\n'
const CLIP_PATH_REFERENCE = /#([^'")\s]+)/

/**
 * Rewrites an SVG produced by qr-code-styling so it contains no clip path.
 *
 * The library paints solid rectangles and cuts the modules out with `<clipPath>`.
 * Some print drivers ignore the cut and print the whole rectangle (a black square).
 * Each clipped rectangle becomes a `<g fill>` holding the clip path's own shapes.
 *
 * Only solid fills are handled: gradients and logos are not offered by the app.
 */
export function flattenSvgClipPaths(svg: string): string {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = doc.documentElement
  if (doc.querySelector('parsererror')) {
    throw new Error('Invalid SVG')
  }

  const clipPaths = new Map(
    [...doc.querySelectorAll('clipPath')].map((clipPath) => [
      clipPath.getAttribute('id'),
      clipPath,
    ]),
  )

  for (const clipped of [...doc.querySelectorAll('[clip-path]')]) {
    const clipId = CLIP_PATH_REFERENCE.exec(
      clipped.getAttribute('clip-path') ?? '',
    )?.[1]
    const clipPath = clipId ? clipPaths.get(clipId) : undefined
    if (!clipPath) continue

    const group = doc.createElementNS(SVG_NS, 'g')
    for (const name of ['fill', 'fill-opacity', 'opacity']) {
      const value = clipped.getAttribute(name)
      if (value !== null) group.setAttribute(name, value)
    }
    for (const shape of clipPath.children) {
      const copy = shape.cloneNode(true) as Element
      // `clip-rule` only means something inside a clip path: its painted equivalent is `fill-rule`
      const clipRule = copy.getAttribute('clip-rule')
      if (clipRule !== null) {
        copy.removeAttribute('clip-rule')
        copy.setAttribute('fill-rule', clipRule)
      }
      group.append(copy)
    }
    clipped.replaceWith(group)
  }

  for (const clipPath of clipPaths.values()) clipPath.remove()
  for (const defs of root.querySelectorAll('defs')) {
    if (!defs.hasChildNodes()) defs.remove()
  }

  return XML_DECLARATION + new XMLSerializer().serializeToString(root)
}
