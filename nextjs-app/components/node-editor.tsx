"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Plus, Trash2, ArrowRight, MessageSquare, Database, StopCircle } from "lucide-react"
import type { ConversationNode, ConversationEdge, NodeBasedConversationFlow } from "@/lib/types"

interface NodeEditorProps {
  flow: NodeBasedConversationFlow
  onChange: (flow: NodeBasedConversationFlow) => void
}

export function NodeEditor({ flow, onChange }: NodeEditorProps) {
  const [selectedNode, setSelectedNode] = useState<ConversationNode | null>(null)
  const [isAddNodeModalOpen, setIsAddNodeModalOpen] = useState(false)
  const [newNodeType, setNewNodeType] = useState<"conversation" | "extract_dv" | "end">("conversation")
  const [newNodeId, setNewNodeId] = useState("")

  const addNode = () => {
    if (!newNodeId.trim()) return

    const newNode: ConversationNode = {
      id: newNodeId,
      type: newNodeType,
      ...(newNodeType === "conversation" && {
        instruction: {
          type: "prompt",
          text: "Enter your conversation prompt here",
        },
      }),
      ...(newNodeType === "extract_dv" && {
        variables: [],
      }),
      edges: newNodeType !== "end" ? [] : undefined,
    }

    const updatedFlow = {
      ...flow,
      nodes: [...flow.nodes, newNode],
      start_node_id: flow.nodes.length === 0 ? newNodeId : flow.start_node_id,
    }

    onChange(updatedFlow)
    setIsAddNodeModalOpen(false)
    setNewNodeId("")
    setSelectedNode(newNode)
  }

  const deleteNode = (nodeId: string) => {
    const updatedNodes = flow.nodes.filter((n) => n.id !== nodeId)
    const updatedFlow = {
      ...flow,
      nodes: updatedNodes,
      start_node_id: flow.start_node_id === nodeId ? updatedNodes[0]?.id || "" : flow.start_node_id,
    }

    // Remove edges pointing to deleted node
    updatedFlow.nodes = updatedFlow.nodes.map((node) => ({
      ...node,
      edges: node.edges?.filter((edge) => edge.destination_node_id !== nodeId),
    }))

    onChange(updatedFlow)
    if (selectedNode?.id === nodeId) {
      setSelectedNode(null)
    }
  }

  const updateNode = (nodeId: string, updates: Partial<ConversationNode>) => {
    const updatedFlow = {
      ...flow,
      nodes: flow.nodes.map((node) => (node.id === nodeId ? { ...node, ...updates } : node)),
    }
    onChange(updatedFlow)
    if (selectedNode?.id === nodeId) {
      setSelectedNode({ ...selectedNode, ...updates })
    }
  }

  const addEdge = (fromNodeId: string) => {
    const newEdge: ConversationEdge = {
      id: `edge_${Date.now()}`,
      destination_node_id: "",
      transition_condition: {
        type: "prompt",
        prompt: "Enter transition condition",
      },
    }

    updateNode(fromNodeId, {
      edges: [...(flow.nodes.find((n) => n.id === fromNodeId)?.edges || []), newEdge],
    })
  }

  const updateEdge = (nodeId: string, edgeId: string, updates: Partial<ConversationEdge>) => {
    const node = flow.nodes.find((n) => n.id === nodeId)
    if (!node?.edges) return

    const updatedEdges = node.edges.map((edge) => (edge.id === edgeId ? { ...edge, ...updates } : edge))

    updateNode(nodeId, { edges: updatedEdges })
  }

  const deleteEdge = (nodeId: string, edgeId: string) => {
    const node = flow.nodes.find((n) => n.id === nodeId)
    if (!node?.edges) return

    updateNode(nodeId, {
      edges: node.edges.filter((edge) => edge.id !== edgeId),
    })
  }

  const getNodeIcon = (type: string) => {
    switch (type) {
      case "conversation":
        return <MessageSquare className="h-4 w-4" />
      case "extract_dv":
        return <Database className="h-4 w-4" />
      case "end":
        return <StopCircle className="h-4 w-4" />
      default:
        return <MessageSquare className="h-4 w-4" />
    }
  }

  const getNodeColor = (type: string) => {
    switch (type) {
      case "conversation":
        return "bg-blue-500/20 border-blue-500/50 text-blue-700"
      case "extract_dv":
        return "bg-green-500/20 border-green-500/50 text-green-700"
      case "end":
        return "bg-red-500/20 border-red-500/50 text-red-700"
      default:
        return "bg-gray-500/20 border-gray-500/50 text-gray-700"
    }
  }

  return (
    <div className="space-y-6">
      {/* Global Settings */}
      <Card className="glass-effect border-border/50">
        <CardHeader>
          <CardTitle className="text-lg">Flow Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="global-prompt">Global Prompt</Label>
            <Textarea
              id="global-prompt"
              value={flow.global_prompt}
              onChange={(e) => onChange({ ...flow, global_prompt: e.target.value })}
              placeholder="Enter the global prompt for the conversation flow"
              rows={3}
              className="mt-2 input-framed"
            />
          </div>
          <div>
            <Label htmlFor="start-node">Start Node</Label>
            <Select value={flow.start_node_id} onValueChange={(value) => onChange({ ...flow, start_node_id: value })}>
              <SelectTrigger className="mt-2 input-framed">
                <SelectValue placeholder="Select start node" />
              </SelectTrigger>
              <SelectContent className="glass-effect border-border/50">
                {flow.nodes.map((node) => (
                  <SelectItem key={node.id} value={node.id}>
                    {node.id} ({node.type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Nodes Overview */}
      <Card className="glass-effect border-border/50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Conversation Nodes</CardTitle>
            <Dialog open={isAddNodeModalOpen} onOpenChange={setIsAddNodeModalOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gradient-primary">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Node
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-effect border-border/50">
                <DialogHeader>
                  <DialogTitle>Add New Node</DialogTitle>
                  <DialogDescription>Create a new conversation flow node.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="node-id">Node ID</Label>
                    <Input
                      id="node-id"
                      value={newNodeId}
                      onChange={(e) => setNewNodeId(e.target.value)}
                      placeholder="e.g., initial_check_in"
                      className="mt-2 input-framed"
                    />
                  </div>
                  <div>
                    <Label htmlFor="node-type">Node Type</Label>
                    <Select value={newNodeType} onValueChange={(value: any) => setNewNodeType(value)}>
                      <SelectTrigger className="mt-2 input-framed">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="glass-effect border-border/50">
                        <SelectItem value="conversation">Conversation</SelectItem>
                        <SelectItem value="extract_dv">Extract Data</SelectItem>
                        <SelectItem value="end">End Call</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddNodeModalOpen(false)} className="glass-effect">
                    Cancel
                  </Button>
                  <Button onClick={addNode} className="gradient-primary">
                    Add Node
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {flow.nodes.map((node) => (
              <Card
                key={node.id}
                className={`cursor-pointer transition-all duration-200 ${getNodeColor(node.type)} ${
                  selectedNode?.id === node.id ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => setSelectedNode(node)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getNodeIcon(node.type)}
                      <span className="font-medium">{node.id}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {flow.start_node_id === node.id && (
                        <Badge variant="secondary" className="text-xs">
                          START
                        </Badge>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-destructive/20">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="glass-effect border-border/50">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Node</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{node.id}"? This will also remove all edges pointing to
                              this node.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="glass-effect">Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteNode(node.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  <Badge variant="outline" className="w-fit text-xs">
                    {node.type.replace("_", " ").toUpperCase()}
                  </Badge>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-sm text-muted-foreground">
                    {node.type === "conversation" && node.instruction?.text && (
                      <p className="truncate">{node.instruction.text}</p>
                    )}
                    {node.type === "extract_dv" && <p>{node.variables?.length || 0} variables</p>}
                    {node.type === "end" && <p>End conversation</p>}
                  </div>
                  {node.edges && node.edges.length > 0 && (
                    <div className="flex items-center gap-1 mt-2">
                      <ArrowRight className="h-3 w-3" />
                      <span className="text-xs text-muted-foreground">
                        {node.edges.length} transition{node.edges.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Node Details */}
      {selectedNode && (
        <Card className="glass-effect border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {getNodeIcon(selectedNode.type)}
              {selectedNode.id} Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {selectedNode.type === "conversation" && (
              <div>
                <Label htmlFor="instruction-text">Conversation Prompt</Label>
                <Textarea
                  id="instruction-text"
                  value={selectedNode.instruction?.text || ""}
                  onChange={(e) =>
                    updateNode(selectedNode.id, {
                      instruction: { type: "prompt", text: e.target.value },
                    })
                  }
                  placeholder="Enter the conversation prompt"
                  rows={4}
                  className="mt-2 input-framed"
                />
              </div>
            )}

            {selectedNode.type === "extract_dv" && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Label>Data Variables</Label>
                  <Button
                    size="sm"
                    onClick={() => {
                      const newVariable = {
                        name: `variable_${(selectedNode.variables?.length || 0) + 1}`,
                        type: "text" as const,
                        description: "Enter description",
                      }
                      updateNode(selectedNode.id, {
                        variables: [...(selectedNode.variables || []), newVariable],
                      })
                    }}
                    className="gradient-primary"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Variable
                  </Button>
                </div>
                <div className="space-y-4">
                  {selectedNode.variables?.map((variable, index) => (
                    <Card key={index} className="p-4 border border-border/50">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label>Variable Name</Label>
                          <Input
                            value={variable.name}
                            onChange={(e) => {
                              const updatedVariables = [...(selectedNode.variables || [])]
                              updatedVariables[index] = { ...variable, name: e.target.value }
                              updateNode(selectedNode.id, { variables: updatedVariables })
                            }}
                            className="mt-1 input-framed"
                          />
                        </div>
                        <div>
                          <Label>Type</Label>
                          <Select
                            value={variable.type}
                            onValueChange={(value: any) => {
                              const updatedVariables = [...(selectedNode.variables || [])]
                              updatedVariables[index] = { ...variable, type: value }
                              updateNode(selectedNode.id, { variables: updatedVariables })
                            }}
                          >
                            <SelectTrigger className="mt-1 input-framed">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="glass-effect border-border/50">
                              <SelectItem value="text">Text</SelectItem>
                              <SelectItem value="enum">Enum</SelectItem>
                              <SelectItem value="boolean">Boolean</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-end">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const updatedVariables = selectedNode.variables?.filter((_, i) => i !== index) || []
                              updateNode(selectedNode.id, { variables: updatedVariables })
                            }}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3">
                        <Label>Description</Label>
                        <Input
                          value={variable.description}
                          onChange={(e) => {
                            const updatedVariables = [...(selectedNode.variables || [])]
                            updatedVariables[index] = { ...variable, description: e.target.value }
                            updateNode(selectedNode.id, { variables: updatedVariables })
                          }}
                          className="mt-1 input-framed"
                        />
                      </div>
                      {variable.type === "enum" && (
                        <div className="mt-3">
                          <Label>Options (comma-separated)</Label>
                          <Input
                            value={variable.options?.join(", ") || ""}
                            onChange={(e) => {
                              const updatedVariables = [...(selectedNode.variables || [])]
                              updatedVariables[index] = {
                                ...variable,
                                options: e.target.value
                                  .split(",")
                                  .map((opt) => opt.trim())
                                  .filter(Boolean),
                              }
                              updateNode(selectedNode.id, { variables: updatedVariables })
                            }}
                            placeholder="Option 1, Option 2, Option 3"
                            className="mt-1 input-framed"
                          />
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Transitions/Edges */}
            {selectedNode.type !== "end" && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Label>Transitions</Label>
                  <Button size="sm" onClick={() => addEdge(selectedNode.id)} className="gradient-primary">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Transition
                  </Button>
                </div>
                <div className="space-y-4">
                  {selectedNode.edges?.map((edge) => (
                    <Card key={edge.id} className="p-4 border border-border/50">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Condition</Label>
                          <Textarea
                            value={edge.transition_condition?.prompt || ""}
                            onChange={(e) =>
                              updateEdge(selectedNode.id, edge.id, {
                                transition_condition: { type: "prompt", prompt: e.target.value },
                              })
                            }
                            placeholder="When should this transition trigger?"
                            rows={2}
                            className="mt-1 input-framed"
                          />
                        </div>
                        <div>
                          <Label>Destination Node</Label>
                          <div className="flex gap-2 mt-1">
                            <Select
                              value={edge.destination_node_id}
                              onValueChange={(value) =>
                                updateEdge(selectedNode.id, edge.id, {
                                  destination_node_id: value,
                                })
                              }
                            >
                              <SelectTrigger className="input-framed">
                                <SelectValue placeholder="Select destination" />
                              </SelectTrigger>
                              <SelectContent className="glass-effect border-border/50">
                                {flow.nodes
                                  .filter((n) => n.id !== selectedNode.id)
                                  .map((node) => (
                                    <SelectItem key={node.id} value={node.id}>
                                      {node.id} ({node.type})
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteEdge(selectedNode.id, edge.id)}
                              className="text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
