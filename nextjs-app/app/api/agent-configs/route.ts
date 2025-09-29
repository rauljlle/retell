import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase.from("agent_configs").select("*").order("created_at", { ascending: false })

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error fetching agent configs:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch agent configurations" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, system_prompt, conversation_flow, voice_settings } = body

    const supabase = await createClient()

    const { data, error } = await supabase
      .from("agent_configs")
      .insert({
        name,
        system_prompt,
        conversation_flow,
        voice_settings,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error creating agent config:", error)
    return NextResponse.json({ success: false, error: "Failed to create agent configuration" }, { status: 500 })
  }
}
