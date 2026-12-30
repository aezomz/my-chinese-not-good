import { Volume2, Square } from "lucide-react"
import { useEffect, useRef, useState } from "react"

export function SpeakButton({ text, active = true }: { text: string; active?: boolean }) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  const voice = voices.find((item) => item.localService && /^zh[-_]CN$/i.test(item.lang))
    ?? voices.find((item) => item.localService && /^(zh|cmn)([-_]|$)/i.test(item.lang) && !/HK/i.test(item.lang))

  useEffect(() => {
    if (!supported) return
    const update = () => setVoices(window.speechSynthesis.getVoices())
    update()
    window.speechSynthesis.addEventListener("voiceschanged", update)
    return () => window.speechSynthesis.removeEventListener("voiceschanged", update)
  }, [supported])

  useEffect(() => {
    setSpeaking(false)
    setError(null)
    return () => {
      if (current.current) {
        current.current.onend = null
        current.current.onerror = null
        window.speechSynthesis.cancel()
        current.current = null
      }
    }
  }, [text, active])

  const toggle = () => {
    if (!supported || !voice) return
    if (speaking) {
      window.speechSynthesis.cancel()
      current.current = null
      setSpeaking(false)
      return
    }
    setError(null)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = 0.85
    utterance.onend = () => { current.current = null; setSpeaking(false) }
    utterance.onerror = (event) => {
      current.current = null
      setSpeaking(false)
      if (event.error !== "canceled" && event.error !== "interrupted") setError("Unable to play this text. Please try again.")
    }
    window.speechSynthesis.cancel()
    current.current = utterance
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  return (
    <div className="speech-control">
      <button type="button" className="secondary-button" disabled={!voice || !text.trim() || !active} onClick={toggle}>
        {speaking ? <Square size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
        {speaking ? "Stop" : "Listen"}
      </button>
      {!supported ? <span className="speech-note">Voice playback is unavailable in this browser.</span>
        : !voice ? <span className="speech-note">Enable a local Mandarin voice in your device’s speech settings to listen.</span> : null}
      {error ? <span className="speech-note" role="alert">{error}</span> : null}
    </div>
  )
}
