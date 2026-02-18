"use client"

import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import { type FeedbackDetectionResult } from "@/app/_types/feedback-filter"

type Classification = {
  label: string
  description: string
  color: string
  bgColor: string
  ringColor: string
}

function classify(score: number, isProfane: boolean): Classification {
  if (isProfane) {
    return {
      label: "Policy Violation",
      description:
        "Profanity detected — violates standard Google Business Profile and business policies.",
      color: "text-fuchsia-400",
      bgColor: "bg-fuchsia-950/60",
      ringColor: "ring-fuchsia-500/40",
    }
  }
  if (score > 60) {
    return {
      label: "Definite Gibberish",
      description:
        "Keyboard mashes or extreme character repetition. Safe to auto-block.",
      color: "text-red-400",
      bgColor: "bg-red-950/60",
      ringColor: "ring-red-500/40",
    }
  }
  if (score >= 40) {
    return {
      label: "Suspicious",
      description:
        "Mild gibberish — valid words in nonsensical combinations. Flag for manual review.",
      color: "text-amber-400",
      bgColor: "bg-amber-950/60",
      ringColor: "ring-amber-500/40",
    }
  }
  return {
    label: "Likely Legitimate",
    description:
      "Natural language with expected vowel and character patterns.",
    color: "text-emerald-400",
    bgColor: "bg-emerald-950/60",
    ringColor: "ring-emerald-500/40",
  }
}

function scoreBarColor(score: number): string {
  if (score > 60) return "bg-red-500"
  if (score >= 40) return "bg-amber-500"
  return "bg-emerald-500"
}

function scoreGlowColor(score: number): string {
  if (score > 60) return "shadow-red-500/40"
  if (score >= 40) return "shadow-amber-500/40"
  return "shadow-emerald-500/40"
}

export default function Home() {
  const [input, setInput] = useState("")
  const [result, setResult] = useState<FeedbackDetectionResult | null>(null)
  const [isPending, startTransition] = useTransition()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const analyse = useCallback((text: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!text.trim()) {
      setResult(null)
      return
    }
    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        const res = await fetch("/api/feedback", {
          method: "POST",
          body: JSON.stringify({ text }),
        })
        if (!res.ok) {
          throw new Error("Failed to fetch feedback")
        }
        const data = await res.json();
        // console.log(data)
        setResult(data)
      })
    }, 250)
  }, [])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setInput(val)
    analyse(val)
  }

  const classification = result ? classify(result?.score ?? 0, result?.isProfane ?? false) : null

  return (
    <div className="min-h-screen bg-[#09090b] text-gray-100 flex flex-col items-center px-4 py-12 sm:py-20">
      <div className="w-full max-w-2xl space-y-8">
        {/* Header */}
        <header className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Feedback Filter
          </h1>
          <p className="text-gray-400 text-sm sm:text-base leading-relaxed max-w-lg">
            Paste or type a message below. The detector scores it for gibberish
            and checks for profanity — in real time.
          </p>
        </header>

        {/* Input */}
        <div className="relative">
          <textarea
            value={input}
            onChange={handleChange}
            rows={5}
            placeholder="Type or paste a message to analyse…"
            className="w-full rounded-xl border border-gray-800 bg-gray-950 px-4 py-3 text-base text-gray-100 placeholder-gray-600 outline-none transition focus:border-gray-600 focus:ring-2 focus:ring-gray-700/50 resize-none"
          />
          {isPending && (
            <div className="absolute top-3 right-3">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-600 border-t-gray-300" />
            </div>
          )}
        </div>

        {/* Results */}
        {result && classification && (
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Score bar */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium uppercase tracking-widest text-gray-500">
                  Gibberish Score
                </span>
                <span
                  className={`text-2xl font-mono font-bold tabular-nums ${classification.color}`}
                >
                  {Math.round(result?.score ?? 0)}
                  <span className="text-sm font-normal text-gray-500">
                    /100
                  </span>
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out shadow-lg ${scoreBarColor(result?.score ?? 0)} ${scoreGlowColor(result?.score ?? 0)}`}
                  style={{ width: `${Math.round(result?.score ?? 0)}%` }}
                />
              </div>
              {/* Scale labels */}
              <div className="flex justify-between text-[10px] text-gray-600 font-mono">
                <span>0 — Legitimate</span>
                <span>40</span>
                <span>60</span>
                <span>100 — Gibberish</span>
              </div>
            </div>

            {/* Classification badge */}
            <div
              className={`rounded-xl p-4 ring-1 ${classification.bgColor} ${classification.ringColor}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full ${scoreBarColor(result?.score ?? 0)} ${result?.isProfane ? "bg-fuchsia-500" : ""}`}
                />
                <span
                  className={`text-sm font-semibold tracking-wide ${classification.color}`}
                >
                  {classification.label}
                </span>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed">
                {classification.description}
              </p>
            </div>

            {/* Profanity flag */}
            {result?.isProfane && (
              <div className="rounded-xl p-4 ring-1 bg-fuchsia-950/40 ring-fuchsia-500/30 flex items-start gap-3">
                <span className="mt-0.5 text-lg">⚠</span>
                <div>
                  <p className="text-sm font-semibold text-fuchsia-300">
                    Profanity Detected
                  </p>
                  <p className="text-sm text-gray-400 mt-0.5">
                    This message contains profane language and should be blocked
                    regardless of the gibberish score.
                  </p>
                </div>
              </div>
            )}

            {/* Score breakdown legend */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <LegendCard
                range="&gt; 60"
                label="Definite Gibberish"
                color="bg-red-500"
                description="Auto-block"
              />
              <LegendCard
                range="40 – 60"
                label="Suspicious"
                color="bg-amber-500"
                description="Manual review"
              />
              <LegendCard
                range="&lt; 40"
                label="Likely Legitimate"
                color="bg-emerald-500"
                description="Pass"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function LegendCard({
  range,
  label,
  color,
  description,
}: {
  range: string
  label: string
  color: string
  description: string
}) {
  return (
    <div className="rounded-lg border border-gray-800 bg-gray-950 p-3 space-y-1">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${color}`} />
        <span
          className="font-semibold text-gray-300"
          dangerouslySetInnerHTML={{ __html: `Score ${range}` }}
        />
      </div>
      <p className="text-gray-500">
        {label} — {description}
      </p>
    </div>
  )
}
