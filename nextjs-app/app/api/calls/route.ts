import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    const supabase = await createClient()

    let query = supabase
      .from("calls")
      .select(`
        *,
        call_results (*),
        agent_configs (name)
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (status && status !== "all") {
      query = query.eq("status", status)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error fetching calls:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch calls" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { agent_config_id, driver_name, phone_number, load_number } = body

    const supabase = await createClient()

    const { data, error } = await supabase
      .from("calls")
      .insert({
        agent_config_id,
        driver_name,
        phone_number,
        load_number,
        status: "pending",
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error creating call:", error)
    return NextResponse.json({ success: false, error: "Failed to create call" }, { status: 500 })
  }
}
