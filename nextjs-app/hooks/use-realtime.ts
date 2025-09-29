"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { CallWithResult } from "@/lib/types"

export function useRealtimeCalls() {
  const [calls, setCalls] = useState<CallWithResult[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    // Initial load
    loadCalls()

    // Set up real-time subscription
    const channel = supabase
      .channel("calls-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "calls",
        },
        (payload) => {
          console.log("[v0] Real-time call update:", payload)
          loadCalls() // Reload all calls when any change occurs
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "call_results",
        },
        (payload) => {
          console.log("[v0] Real-time call result update:", payload)
          loadCalls() // Reload all calls when results change
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const loadCalls = async () => {
    try {
      const { data, error } = await supabase
        .from("calls")
        .select(`
          *,
          call_results (*),
          agent_configs (name)
        `)
        .order("created_at", { ascending: false })

      if (error) throw error
      setCalls(data || [])
    } catch (error) {
      console.error("Error loading calls:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return { calls, isLoading, refetch: loadCalls }
}
