import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("calls")
      .select(`
        *,
        call_results (*),
        agent_configs (*)
      `)
      .eq("id", id)
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error fetching call:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch call" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, started_at, completed_at } = body

    const supabase = await createClient()

    const { data, error } = await supabase
      .from("calls")
      .update({
        status,
        started_at,
        completed_at,
      })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error updating call:", error)
    return NextResponse.json({ success: false, error: "Failed to update call" }, { status: 500 })
  }
}
