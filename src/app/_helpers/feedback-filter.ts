// @ts-nocheck
import { ProfanityEngine } from "@coffeeandfun/google-profanity-words"



let profanityEngine: ProfanityEngine | null = null

// Lazy-init ProfanityEngine (English locale, fallback built-in)
async function getProfanityEngine() {
  if (!profanityEngine) {
    profanityEngine = new ProfanityEngine({ language: "en" })
  }
  return profanityEngine
}

function getUnique(s: string) {
  return Array.from(new Set(s)).join("")
}

function getBaseLog(x: number, y: number) {
  if (x <= 1) return 0
  return Math.log(y) / Math.log(x)
}

function getDeviationScore(
  percentage: number,
  lowerBound: number,
  upperBound: number
) {
  if (percentage < lowerBound) {
    return getBaseLog(lowerBound - percentage + 1, lowerBound) * 100
  } else if (percentage > upperBound) {
    return getBaseLog(percentage - upperBound + 1, 100 - upperBound) * 100
  }
  return 0
}

export async function detectFeedback(
  input: string
): Promise<FeedbackDetectionResult> {
  if (!input || !input.trim()) {
    return { score: 0, isProfane: false }
  }

  // PROFANITY CHECK (uses google-profanity-words list)
  const engine = await getProfanityEngine()
  const isProfane = await engine.hasCurseWords(input) // true/false :contentReference[oaicite:1]{index=1}

  // GIBBERISH SCORING
  const cleanText = input.replace(/[^a-zA-Z]/g, "")
  if (!cleanText.length) {
    return { score: 100, isProfane }
  }

  const uniqueChars =
    (getUnique(cleanText).length / cleanText.length) * 100

  const vowels =
    (cleanText.match(/[aeiou]/gi) || []).length

  const vowelFreq = (vowels / cleanText.length) * 100

  const words = input.trim().split(/\s+/)
  const wordRatio = (words.length / Math.max(1, input.length)) * 100

  const dev1 = Math.max(1, getDeviationScore(uniqueChars, 45, 50))
  const dev2 = Math.max(1, getDeviationScore(vowelFreq, 35, 45))
  const dev3 = Math.max(1, getDeviationScore(wordRatio, 15, 20))

  const finalScore =
    ((Math.log10(dev1) +
      Math.log10(dev2) +
      Math.log10(dev3)) /
      6) *
    100

  return {
    score: Math.min(100, Math.max(1, finalScore)),
    isProfane,
  }
}
