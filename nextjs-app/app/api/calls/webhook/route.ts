import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { callId, status, transcript, extractedData, summary, success } = body

    const supabase = await createClient()

    const { error: updateError } = await supabase
      .from("calls")
      .update({
        status: status,
        completed_at: status === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", callId)

    if (updateError) throw updateError

    if (transcript || extractedData || summary !== undefined) {
      const { error: resultError } = await supabase.from("call_results").upsert({
        call_id: callId,
        transcript: transcript || null,
        extracted_data: extractedData || {},
        summary: summary || null,
        success: success || false,
      })

      if (resultError) throw resultError
    }

    console.log(`[v0] Webhook processed for call ${callId}: ${status}`)

    return NextResponse.json({
      success: true,
      message: "Webhook processed successfully",
    })
  } catch (error) {
    console.error("[v0] Error processing webhook:", error)
    return NextResponse.json({ success: false, error: "Failed to process webhook" }, { status: 500 })
  }
}
