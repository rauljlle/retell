import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, system_prompt, conversation_flow, voice_settings } = body

    const supabase = await createClient()

    const { data, error } = await supabase
      .from("agent_configs")
      .update({
        name,
        system_prompt,
        conversation_flow,
        voice_settings,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error updating agent config:", error)
    return NextResponse.json({ success: false, error: "Failed to update agent configuration" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const { error } = await supabase.from("agent_configs").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true, message: "Agent configuration deleted successfully" })
  } catch (error) {
    console.error("[v0] Error deleting agent config:", error)
    return NextResponse.json({ success: false, error: "Failed to delete agent configuration" }, { status: 500 })
  }
}
