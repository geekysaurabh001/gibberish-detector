import { NextResponse } from "next/server"
import { detectFeedback } from "@/app/_helpers/feedback-filter"

export async function POST(req: Request) {
  const { text } = await req.json()
  const result = await detectFeedback(text ?? "")
  return NextResponse.json(result)
}
