function stableHash(value: string): string {
  let hash = 0x811c9dc5

  for (const character of value) {
    hash ^= character.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193)
  }

  return (hash >>> 0).toString(36).padStart(7, "0")
}

function slugify(value: string, fallback: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)

  return slug || fallback
}

export function generatedDeckId(name: string, nativeLanguage: string): string {
  const identity = `${name.trim()}\u0000${nativeLanguage.trim()}`
  return `${slugify(name, "deck")}-${stableHash(identity)}`
}

export function generatedCardId(card: {
  simplified: string
  traditional?: string
  pinyin: string
  translation: string
}): string {
  const identity = [card.simplified, card.traditional ?? "", card.pinyin, card.translation]
    .map((value) => value.trim())
    .join("\u0000")
  return `${slugify(card.simplified, "card")}-${stableHash(identity)}`
}

export function disambiguateId(id: string, identity: string): string {
  return `${id}-${stableHash(identity)}`
}
