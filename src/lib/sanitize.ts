import DOMPurify from 'dompurify'

export interface SanitizeConfig {
  allowedTags?: string[]
  allowedAttributes?: Record<string, string[]>
  allowDataAttributes?: boolean
  allowStyles?: boolean
}

const DANGEROUS_CSS_PATTERNS = [
  /javascript\s*:/gi,
  /expression\s*\(/gi,
  /behavior\s*:/gi,
  /-moz-binding\s*:/gi,
  /url\s*\(/gi,
]

const SAFE_STYLE_PROPERTIES = [
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'font-style',
  'text-align',
  'text-decoration',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border',
  'border-color',
  'border-width',
  'border-style',
  'width',
  'height',
  'max-width',
  'max-height',
  'min-width',
  'min-height',
  'line-height',
  'letter-spacing',
  'word-spacing',
  'white-space',
  'vertical-align',
  'display',
  'visibility',
  'opacity',
  'float',
  'clear',
  'list-style-type',
  'list-style-position',
]

function sanitizeStyleValue(styleValue: string): string {
  if (!styleValue || typeof styleValue !== 'string') {
    return ''
  }

  for (const pattern of DANGEROUS_CSS_PATTERNS) {
    if (pattern.test(styleValue)) {
      return ''
    }
  }

  const safeStyles: string[] = []
  const declarations = styleValue.split(';')

  for (const declaration of declarations) {
    const trimmed = declaration.trim()
    if (!trimmed) continue

    const colonIndex = trimmed.indexOf(':')
    if (colonIndex === -1) continue

    const property = trimmed.slice(0, colonIndex).trim().toLowerCase()
    const value = trimmed.slice(colonIndex + 1).trim()

    if (!SAFE_STYLE_PROPERTIES.includes(property)) {
      continue
    }

    if (/[<>\"'()]/.test(value)) {
      continue
    }

    safeStyles.push(`${property}: ${value}`)
  }

  return safeStyles.join('; ')
}

const DEFAULT_ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'span',
  'div',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'blockquote',
  'code',
  'pre',
]

const DEFAULT_ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  a: ['href', 'title', 'target', 'rel'],
  img: ['src', 'alt', 'title', 'width', 'height'],
  span: ['class'],
  div: ['class'],
  p: ['class'],
  h1: ['class'],
  h2: ['class'],
  h3: ['class'],
  h4: ['class'],
  h5: ['class'],
  h6: ['class'],
  table: ['class'],
  td: ['class', 'colspan', 'rowspan'],
  th: ['class', 'colspan', 'rowspan'],
  ul: ['class'],
  ol: ['class'],
  li: ['class'],
  blockquote: ['class'],
  code: ['class'],
  pre: ['class'],
}

const STYLE_ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  a: ['href', 'title', 'target', 'rel'],
  img: ['src', 'alt', 'title', 'width', 'height'],
  span: ['style', 'class'],
  div: ['style', 'class'],
  p: ['style', 'class'],
  h1: ['style', 'class'],
  h2: ['style', 'class'],
  h3: ['style', 'class'],
  h4: ['style', 'class'],
  h5: ['style', 'class'],
  h6: ['style', 'class'],
  table: ['style', 'class'],
  td: ['style', 'class', 'colspan', 'rowspan'],
  th: ['style', 'class', 'colspan', 'rowspan'],
  ul: ['style', 'class'],
  ol: ['style', 'class'],
  li: ['style', 'class'],
  blockquote: ['style', 'class'],
  code: ['style', 'class'],
  pre: ['style', 'class'],
}

export function sanitizeHtml(
  dirtyHtml: string,
  config: SanitizeConfig = {}
): string {
  const { 
    allowedTags = DEFAULT_ALLOWED_TAGS, 
    allowedAttributes = DEFAULT_ALLOWED_ATTRIBUTES, 
    allowDataAttributes = false,
    allowStyles = false,
  } = config

  const finalAttributes = allowStyles 
    ? STYLE_ALLOWED_ATTRIBUTES 
    : allowedAttributes

  if (allowStyles) {
    DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
      if (data.attrName === 'style') {
        const sanitizedStyle = sanitizeStyleValue(data.attrValue || '')
        if (sanitizedStyle) {
          data.attrValue = sanitizedStyle
        } else {
          data.keepAttr = false
        }
      }
    })
  }

  try {
    const sanitized = DOMPurify.sanitize(dirtyHtml, {
      ALLOWED_TAGS: allowedTags,
      ALLOWED_ATTR: Object.values(finalAttributes).flat(),
      ALLOW_DATA_ATTR: allowDataAttributes,
      ADD_ATTR: allowDataAttributes ? ['data-*'] : [],
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
    })

    return sanitized
  } finally {
    if (allowStyles) {
      DOMPurify.removeHook('uponSanitizeAttribute')
    }
  }
}

export function sanitizeHtmlStrict(dirtyHtml: string): string {
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's'],
    ALLOWED_ATTR: [],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
  })
}

export function sanitizeHtmlWithLinks(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: [...DEFAULT_ALLOWED_TAGS],
    allowedAttributes: DEFAULT_ALLOWED_ATTRIBUTES,
    allowDataAttributes: false,
  })
}

export function sanitizeHtmlWithStyles(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: DEFAULT_ALLOWED_TAGS,
    allowedAttributes: STYLE_ALLOWED_ATTRIBUTES,
    allowDataAttributes: false,
    allowStyles: true,
  })
}

export function stripAllHtml(dirtyHtml: string): string {
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  })
}

export function isValidHtml(html: string): boolean {
  const sanitized = sanitizeHtml(html)
  return sanitized === html
}

export function getSanitizationDiff(dirtyHtml: string): {
  original: string
  sanitized: string
  wasModified: boolean
} {
  const sanitized = sanitizeHtml(dirtyHtml)
  return {
    original: dirtyHtml,
    sanitized,
    wasModified: dirtyHtml !== sanitized,
  }
}

export default {
  sanitizeHtml,
  sanitizeHtmlStrict,
  sanitizeHtmlWithLinks,
  sanitizeHtmlWithStyles,
  stripAllHtml,
  isValidHtml,
  getSanitizationDiff,
}
