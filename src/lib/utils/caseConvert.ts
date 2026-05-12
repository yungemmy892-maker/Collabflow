type AnyObject = Record<string, unknown>

function toCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
}

function toSnake(str: string): string {
  return str.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
}

export function snakeToCamel(obj: AnyObject): AnyObject {
  if (Array.isArray(obj)) return obj.map(snakeToCamel) as unknown as AnyObject
  if (obj === null || typeof obj !== 'object') return obj
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [
      toCamel(k),
      v !== null && typeof v === 'object' ? snakeToCamel(v as AnyObject) : v,
    ])
  )
}

export function camelToSnake(obj: AnyObject): AnyObject {
  if (Array.isArray(obj)) return obj.map(camelToSnake) as unknown as AnyObject
  if (obj === null || typeof obj !== 'object') return obj
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [
      toSnake(k),
      v !== null && typeof v === 'object' ? camelToSnake(v as AnyObject) : v,
    ])
  )
}
