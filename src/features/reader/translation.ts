interface BrowserTranslator {
  translate: (text: string) => Promise<string>
  destroy: () => void
}

export interface TranslatorFactory {
  create: (options: { sourceLanguage: string; targetLanguage: string; monitor: (monitor: {
    addEventListener: (name: "downloadprogress", listener: (event: { loaded: number }) => void) => void
  }) => void }) => Promise<BrowserTranslator>
}

export const translationUnavailable = "English translation is unavailable in this browser. Try a recent desktop Chrome with on-device translation enabled. You can still read the pinyin here."

export async function translateEnglish(text: string, onProgress: (message: string) => void): Promise<string> {
  const factory = (globalThis as typeof globalThis & { Translator?: TranslatorFactory }).Translator
  if (!factory) throw new Error(translationUnavailable)
  // Create directly from the button click: downloading a language pack requires user activation.
  const translator = await factory.create({
    sourceLanguage: "zh", targetLanguage: "en",
    monitor(monitor) {
      monitor.addEventListener("downloadprogress", (event) => {
        onProgress(event.loaded < 1 ? `Downloading translation model… ${Math.round(event.loaded * 100)}%` : "Translating…")
      })
    },
  })
  try {
    onProgress("Translating…")
    return await translator.translate(text)
  } finally {
    translator.destroy()
  }
}
