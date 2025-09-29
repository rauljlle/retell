import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const days = Number.parseInt(searchParams.get("days") || "30")

    const supabase = await createClient()

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const { data: calls, error: callsError } = await supabase
      .from("calls")
      .select(`
        *,
        call_results (success)
      `)
      .gte("created_at", startDate.toISOString())

    if (callsError) throw callsError

    const { data: totalCalls, error: totalError } = await supabase
      .from("calls")
      .select("id", { count: "exact" })
      .gte("created_at", startDate.toISOString())

    if (totalError) throw totalError

    const completedCalls = calls?.filter((call) => call.status === "completed") || []
    const successfulCalls = completedCalls.filter((call) => call.call_results?.[0]?.success) || []
    const activeCalls = calls?.filter((call) => call.status === "in_progress") || []

    const avgDuration =
      completedCalls.length > 0
        ? completedCalls.reduce((acc, call) => {
            if (call.started_at && call.completed_at) {
              const duration = new Date(call.completed_at).getTime() - new Date(call.started_at).getTime()
              return acc + duration
            }
            return acc
          }, 0) / completedCalls.length
        : 0

    const analytics = {
      totalCalls: totalCalls?.length || 0,
      completedCalls: completedCalls.length,
      successfulCalls: successfulCalls.length,
      activeCalls: activeCalls.length,
      successRate: completedCalls.length > 0 ? Math.round((successfulCalls.length / completedCalls.length) * 100) : 0,
      averageDuration: Math.round(avgDuration / 60000), // Convert to minutes
      callsByDay:
        calls?.reduce((acc: Record<string, number>, call) => {
          const date = new Date(call.created_at).toISOString().split("T")[0]
          acc[date] = (acc[date] || 0) + 1
          return acc
        }, {}) || {},
      callsByStatus:
        calls?.reduce((acc: Record<string, number>, call) => {
          acc[call.status] = (acc[call.status] || 0) + 1
          return acc
        }, {}) || {},
    }

    return NextResponse.json({ success: true, data: analytics })
  } catch (error) {
    console.error("[v0] Error fetching analytics:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch analytics" }, { status: 500 })
  }
}
