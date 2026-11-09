export type StorageErrorKind = "unavailable" | "quota" | "corrupt" | "validation" | "conflict"

export interface StorageError {
  kind: StorageErrorKind
  message: string
  cause?: unknown
}

export type StorageResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: StorageError }

function classify(error: unknown, fallbackMessage: string): StorageError {
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return { kind: "quota", message: "Browser storage is full.", cause: error }
  }
  if (error instanceof DOMException && error.name === "SecurityError") {
    return { kind: "unavailable", message: "Browser storage is unavailable.", cause: error }
  }
  return { kind: "unavailable", message: fallbackMessage, cause: error }
}

export function readJson<T>(storage: Storage, key: string, fallback: T): StorageResult<T> {
  let raw: string | null
  try {
    raw = storage.getItem(key)
  } catch (error) {
    return { ok: false, error: classify(error, `Unable to read ${key}.`) }
  }

  if (raw === null) return { ok: true, value: fallback }

  try {
    return { ok: true, value: JSON.parse(raw) as T }
  } catch (error) {
    return { ok: false, error: { kind: "corrupt", message: `Stored data at ${key} is corrupt.`, cause: error } }
  }
}

export function writeJson<T>(storage: Storage, key: string, value: T): StorageResult<void> {
  try {
    storage.setItem(key, JSON.stringify(value))
    return { ok: true, value: undefined }
  } catch (error) {
    return { ok: false, error: classify(error, `Unable to write ${key}.`) }
  }
}

export function removeStoredValue(storage: Storage, key: string): StorageResult<void> {
  try {
    storage.removeItem(key)
    return { ok: true, value: undefined }
  } catch (error) {
    return { ok: false, error: classify(error, `Unable to remove ${key}.`) }
  }
}

export function storageFailure(kind: StorageErrorKind, message: string, cause?: unknown): StorageResult<never> {
  return { ok: false, error: { kind, message, cause } }
}
