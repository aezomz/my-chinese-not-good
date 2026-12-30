import { readJson, writeJson, type StorageResult } from "../shared/storage"
import { fontSizes, type FontSize } from "../shared/FontSizeControl"

export const PREFERENCES_KEY = "mcng:v1:preferences"

export interface Preferences {
  selectedDeckId: string | null
  shuffled: boolean
  fontSize: FontSize
  showTraditional: boolean
}

const defaultPreferences: Preferences = {
  selectedDeckId: null,
  shuffled: false,
  fontSize: "medium",
  showTraditional: true,
}

export function loadPreferences(storage: Storage): StorageResult<Preferences> {
  const loaded = readJson<unknown>(storage, PREFERENCES_KEY, defaultPreferences)
  if (!loaded.ok) return loaded

  const value = loaded.value
  if (
    typeof value !== "object"
    || value === null
    || !("selectedDeckId" in value)
    || !("shuffled" in value)
    || (value.selectedDeckId !== null && typeof value.selectedDeckId !== "string")
    || typeof value.shuffled !== "boolean"
    || ("fontSize" in value && !fontSizes.includes(value.fontSize as FontSize))
    || ("showTraditional" in value && typeof value.showTraditional !== "boolean")
  ) {
    return {
      ok: false,
      error: { kind: "corrupt", message: "Stored preferences are corrupt." },
    }
  }

  return {
    ok: true,
    value: {
      selectedDeckId: value.selectedDeckId,
      shuffled: value.shuffled,
      fontSize: "fontSize" in value ? value.fontSize as FontSize : defaultPreferences.fontSize,
      showTraditional: "showTraditional" in value ? value.showTraditional as boolean : defaultPreferences.showTraditional,
    },
  }
}

export function savePreferences(storage: Storage, preferences: Preferences): StorageResult<void> {
  return writeJson(storage, PREFERENCES_KEY, preferences)
}
