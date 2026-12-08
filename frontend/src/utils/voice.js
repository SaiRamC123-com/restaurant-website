const THANK_YOU_TEXT =
  'Thank you for choosing Sharada Cafe! Your order has been successfully confirmed. We hope you enjoy every bite. Thank you for visiting us. We look forward to welcoming you again. Have a wonderful day!'

function pickFemaleVoice(voices) {
  const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'))
  const preferredNames = ['samantha', 'victoria', 'zira', 'karen', 'moira', 'tessa', 'female', 'woman']
  for (const name of preferredNames) {
    const match = enVoices.find((v) => v.name.toLowerCase().includes(name))
    if (match) return match
  }
  return enVoices[0] || voices[0] || null
}

export function speakThankYou() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(THANK_YOU_TEXT)
    utter.rate = 0.92
    utter.pitch = 1.08
    utter.volume = 1

    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      const chosen = pickFemaleVoice(voices)
      if (chosen) utter.voice = chosen
      window.speechSynthesis.speak(utter)
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        const loaded = window.speechSynthesis.getVoices()
        const chosen = pickFemaleVoice(loaded)
        if (chosen) utter.voice = chosen
        window.speechSynthesis.speak(utter)
        window.speechSynthesis.onvoiceschanged = null
      }
    }
  } catch {
    // Ignore browser speech synthesis errors
  }
}

export function speakOrderAlert(message) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !message) return
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(message)
    utter.rate = 0.95
    utter.pitch = 1.05
    utter.volume = 1
    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      const chosen = pickFemaleVoice(voices)
      if (chosen) utter.voice = chosen
    }
    window.speechSynthesis.speak(utter)
  } catch {
    // Ignore browser speech synthesis errors
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}
