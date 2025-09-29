import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { callId, driverName, phoneNumber, loadNumber, agentConfigId } = body

    const supabase = await createClient()

    const { error: updateError } = await supabase
      .from("calls")
      .update({
        status: "in_progress",
        started_at: new Date().toISOString(),
      })
      .eq("id", callId)

    if (updateError) throw updateError

    console.log(`[v0] Starting call to ${driverName} at ${phoneNumber} for load ${loadNumber}`)

    setTimeout(async () => {
      try {
        const supabase = await createClient()

        await supabase
          .from("calls")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .eq("id", callId)

        await supabase.from("call_results").insert({
          call_id: callId,
          transcript: `Agent: Hello, this is an automated call regarding your load ${loadNumber}. May I speak with ${driverName}?\n\nDriver: Yes, this is ${driverName}.\n\nAgent: Thank you. What is the current status of your load?\n\nDriver: I'm currently en route, about 2 hours out from delivery.\n\nAgent: Are you experiencing any delays or issues?\n\nDriver: No issues, everything is on schedule.\n\nAgent: What is your estimated delivery time?\n\nDriver: I should arrive around 3 PM today.\n\nAgent: Thank you for the update. Have a safe trip!`,
          extracted_data: {
            "Load Status": "En route",
            ETA: "3 PM today",
            Delays: "None",
            Issues: "None",
            "Distance to Delivery": "2 hours",
          },
          summary: `Driver ${driverName} is en route with load ${loadNumber}, approximately 2 hours from delivery with an ETA of 3 PM today. No delays or issues reported.`,
          success: true,
        })

        console.log(`[v0] Call ${callId} completed successfully`)
      } catch (error) {
        console.error(`[v0] Error completing call ${callId}:`, error)
      }
    }, 5000) // 5 second delay to simulate call duration

    return NextResponse.json({
      success: true,
      message: "Call started successfully",
      callId,
    })
  } catch (error) {
    console.error("[v0] Error starting call:", error)
    return NextResponse.json({ success: false, error: "Failed to start call" }, { status: 500 })
  }
}
