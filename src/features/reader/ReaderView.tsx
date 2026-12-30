import { useMemo, useRef, useState, useEffect } from "react"
import { pinyin } from "pinyin-pro"

import { SpeakButton } from "../../shared/SpeakButton"
import { FontSizeControl, type FontSize } from "../../shared/FontSizeControl"
import { translateEnglish, translationUnavailable } from "./translation"

const maxLength = 5000

export function ReaderView({ active = true, fontSize = "medium", onFontSizeChange }: { active?: boolean; fontSize?: FontSize; onFontSizeChange?: (size: FontSize) => void }) {
  const [text, setText] = useState("")
  const [english, setEnglish] = useState("")
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const request = useRef(0)
  const hasChinese = /\p{Script=Han}/u.test(text)
  const tokens = useMemo(() => pinyin(text, { type: "all" }), [text])

  useEffect(() => () => { request.current += 1 }, [])

  const changeText = (value: string) => {
    request.current += 1
    setText(value)
    setEnglish("")
    setStatus("")
    setError("")
    // An outstanding model download may still finish; keep one translation at a time.
  }

  const translate = async () => {
    const revision = ++request.current
    setBusy(true)
    setError("")
    setStatus("Preparing English translation…")
    try {
      const result = await translateEnglish(text, (message) => {
        if (revision === request.current) setStatus(message)
      })
      if (revision === request.current) { setEnglish(result); setStatus("") }
    } catch (cause) {
      if (revision === request.current) {
        setStatus("")
        setError(cause instanceof Error && cause.message === translationUnavailable
          ? cause.message : "Could not translate this passage. Check your connection for the initial language-model download, then try again.")
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="feature-view reader-view" aria-labelledby="reader-heading">
      <div className="view-heading"><div>
        <p className="eyebrow">Read at your own pace</p>
        <h1 id="reader-heading">Read text</h1>
        <p className="view-subtitle">Paste Chinese text to see pinyin beneath each character.</p>
      </div></div>
      <div className="study-display-controls"><FontSizeControl value={fontSize} onChange={onFontSizeChange} /></div>
      <label className="reader-input-label" htmlFor="reader-input">Chinese text</label>
      <textarea id="reader-input" className="reader-input" value={text} maxLength={maxLength} rows={5}
        placeholder="Paste simplified or traditional Chinese here…" onChange={(event) => changeText(event.target.value)} />
      <p className="reader-note">{text.length.toLocaleString()} / {maxLength.toLocaleString()} characters · Text stays in this tab and is not saved.</p>
      {text.trim() ? <>
        <div className="reader-actions">
          <SpeakButton text={text} active={active} />
          <button type="button" className="primary-button" disabled={!hasChinese || busy} onClick={() => void translate()}>{busy ? "Working…" : "Translate to English"}</button>
        </div>
        <div className="reader-passage" lang="zh" aria-label="Chinese text with pinyin">
          {tokens.map((token, index) => /\p{Script=Han}/u.test(token.origin)
            ? <ruby key={index}>{token.origin}<rp> (</rp><rt>{token.pinyin}</rt><rp>) </rp></ruby>
            : <span key={index}>{token.origin}</span>)}
        </div>
        <section className="reader-translation" aria-labelledby="english-heading">
          <h2 id="english-heading">English translation</h2>
          {status ? <p role="status">{status}</p> : null}
          {error ? <p role="alert">{error}</p> : null}
          {english ? <p lang="en">{english}</p> : !status && !error ? <p>Choose Translate to English to translate this passage on your device. The first use may download a language model.</p> : null}
        </section>
      </> : <p className="reader-empty">A message, interview question, or unfamiliar sentence—paste it above to start reading.</p>}
    </section>
  )
}
