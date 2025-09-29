"use client"

import { Label } from "@/components/ui/label"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Phone,
  Search,
  Filter,
  Download,
  Eye,
  BarChart3,
  TrendingUp,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { CallWithResult } from "@/lib/types"

export function ResultsSection() {
  const [calls, setCalls] = useState<CallWithResult[]>([])
  const [filteredCalls, setFilteredCalls] = useState<CallWithResult[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedCall, setSelectedCall] = useState<CallWithResult | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    loadCalls()
  }, [])

  useEffect(() => {
    filterCalls()
  }, [calls, searchTerm, statusFilter])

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

  const filterCalls = () => {
    let filtered = calls

    if (searchTerm) {
      filtered = filtered.filter(
        (call) =>
          call.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          call.load_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
          call.phone_number.includes(searchTerm),
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((call) => call.status === statusFilter)
    }

    setFilteredCalls(filtered)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "in_progress":
        return <Clock className="h-4 w-4 text-yellow-500 animate-pulse" />
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500/10 text-green-500 border-green-500/20"
      case "failed":
        return "bg-red-500/10 text-red-500 border-red-500/20"
      case "in_progress":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
      default:
        return "bg-muted-foreground/10 text-muted-foreground border-muted-foreground/20"
    }
  }

  const getSuccessRate = () => {
    const completedCalls = calls.filter((call) => call.status === "completed")
    const successfulCalls = completedCalls.filter((call) => call.call_results && call.call_results[0]?.success)
    return completedCalls.length > 0 ? Math.round((successfulCalls.length / completedCalls.length) * 100) : 0
  }

  const getAverageCallDuration = () => {
    const completedCalls = calls.filter((call) => call.started_at && call.completed_at)
    if (completedCalls.length === 0) return "N/A"

    const totalDuration = completedCalls.reduce((acc, call) => {
      const start = new Date(call.started_at!).getTime()
      const end = new Date(call.completed_at!).getTime()
      return acc + (end - start)
    }, 0)

    const avgMs = totalDuration / completedCalls.length
    const avgMinutes = Math.round(avgMs / 60000)
    return `${avgMinutes}m`
  }

  const exportResults = () => {
    const csvContent = [
      ["Date", "Driver Name", "Phone", "Load Number", "Status", "Success", "Summary"].join(","),
      ...filteredCalls.map((call) =>
        [
          new Date(call.created_at).toLocaleDateString(),
          call.driver_name,
          call.phone_number,
          call.load_number,
          call.status,
          call.call_results?.[0]?.success ? "Yes" : "No",
          `"${call.call_results?.[0]?.summary || ""}"`,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `call-results-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="animate-pulse space-y-2">
            <div className="h-6 bg-muted rounded w-1/3" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </div>
        </CardHeader>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Analytics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Calls</p>
                <p className="text-2xl font-bold">{calls.length}</p>
              </div>
              <Phone className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Success Rate</p>
                <p className="text-2xl font-bold text-green-500">{getSuccessRate()}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Duration</p>
                <p className="text-2xl font-bold">{getAverageCallDuration()}</p>
              </div>
              <Clock className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Calls</p>
                <p className="text-2xl font-bold text-yellow-500">
                  {calls.filter((call) => call.status === "in_progress").length}
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Results Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Call Results & Analysis
              </CardTitle>
              <CardDescription>View and analyze completed voice agent calls</CardDescription>
            </div>
            <Button onClick={exportResults} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1 section-frame p-3 rounded-lg">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by driver name, load number, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 input-framed border-0 bg-transparent"
                />
              </div>
            </div>
            <div className="section-frame p-3 rounded-lg">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48 input-framed border-0 bg-transparent">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-effect border-border/50">
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {filteredCalls.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Phone className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg mb-2">
                {calls.length === 0 ? "No calls have been made yet" : "No calls match your filters"}
              </p>
              <p className="text-sm">
                {calls.length === 0 ? "Start a test call to see results here" : "Try adjusting your search criteria"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCalls.map((call) => (
                <div key={call.id} className="section-frame rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(call.status)}
                      <div>
                        <h4 className="font-medium text-foreground">{call.driver_name}</h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Load #{call.load_number}</span>
                          <span>{call.phone_number}</span>
                          <span>{call.agent_configs?.name}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(call.status)}>{call.status.replace("_", " ")}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {new Date(call.created_at).toLocaleDateString()}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedCall(call)
                          setShowDetails(true)
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {call.call_results && call.call_results.length > 0 && (
                    <div className="card-enhanced rounded-md p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Call Summary</span>
                        <Badge variant={call.call_results[0].success ? "default" : "destructive"}>
                          {call.call_results[0].success ? "Success" : "Failed"}
                        </Badge>
                      </div>

                      {call.call_results[0].summary && (
                        <p className="text-sm text-muted-foreground">{call.call_results[0].summary}</p>
                      )}

                      {call.call_results[0].extracted_data &&
                        Object.keys(call.call_results[0].extracted_data).length > 0 && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                            {Object.entries(call.call_results[0].extracted_data).map(([key, value]) => (
                              <div key={key} className="bg-background rounded p-2">
                                <span className="text-muted-foreground block">{key}</span>
                                <span className="text-foreground font-medium">{String(value)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Call Details Modal */}
      {showDetails && selectedCall && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Call Details - {selectedCall.driver_name}</CardTitle>
                <CardDescription>Load #{selectedCall.load_number}</CardDescription>
              </div>
              <Button variant="ghost" onClick={() => setShowDetails(false)}>
                ×
              </Button>
            </CardHeader>
            <CardContent className="overflow-y-auto">
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="summary">Summary</TabsTrigger>
                  <TabsTrigger value="transcript">Transcript</TabsTrigger>
                  <TabsTrigger value="data">Extracted Data</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium">Driver Name</Label>
                      <p className="text-sm text-muted-foreground">{selectedCall.driver_name}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Phone Number</Label>
                      <p className="text-sm text-muted-foreground">{selectedCall.phone_number}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Load Number</Label>
                      <p className="text-sm text-muted-foreground">{selectedCall.load_number}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Status</Label>
                      <Badge className={getStatusColor(selectedCall.status)}>
                        {selectedCall.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>

                  {selectedCall.call_results?.[0]?.summary && (
                    <div>
                      <Label className="text-sm font-medium">Summary</Label>
                      <p className="text-sm text-muted-foreground mt-1">{selectedCall.call_results[0].summary}</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="transcript">
                  {selectedCall.call_results?.[0]?.transcript ? (
                    <div className="bg-muted/50 rounded-md p-4">
                      <pre className="text-sm whitespace-pre-wrap font-mono">
                        {selectedCall.call_results[0].transcript}
                      </pre>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No transcript available</p>
                  )}
                </TabsContent>

                <TabsContent value="data">
                  {selectedCall.call_results?.[0]?.extracted_data &&
                  Object.keys(selectedCall.call_results[0].extracted_data).length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Object.entries(selectedCall.call_results[0].extracted_data).map(([key, value]) => (
                        <div key={key} className="bg-muted/50 rounded-md p-3">
                          <Label className="text-sm font-medium">{key}</Label>
                          <p className="text-sm text-muted-foreground mt-1">{String(value)}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No extracted data available</p>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
