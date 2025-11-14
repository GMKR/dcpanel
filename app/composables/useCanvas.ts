import type { AppResponse } from './useApps'

export interface CanvasNode {
  id: string
  type: 'service'
  position: { x: number; y: number }
  data: AppResponse['services'][0]
}

export interface CanvasEdge {
  id: string
  source: string
  target: string
  label?: string | null
}

export function useCanvas() {
  const nodes = ref<CanvasNode[]>([])
  const edges = ref<CanvasEdge[]>([])

  function setNodesFromServices(services: AppResponse['services']) {
    // Auto-layout services in a grid
    const gridCols = Math.ceil(Math.sqrt(services.length))
    const nodeWidth = 280
    const nodeHeight = 200
    const horizontalGap = 150
    const verticalGap = 100

    nodes.value = services.map((service, index) => {
      const col = index % gridCols
      const row = Math.floor(index / gridCols)

      return {
        id: service.id,
        type: 'service' as const,
        position: {
          x: col * (nodeWidth + horizontalGap),
          y: row * (nodeHeight + verticalGap)
        },
        data: service
      }
    })

    // Create edges from dependencies
    edges.value = []
    services.forEach(service => {
      service.dependencies?.forEach(dep => {
        edges.value.push({
          id: `${service.id}-${dep.dependencyServiceId}`,
          source: dep.dependencyServiceId,
          target: service.id,
          label: dep.condition
        })
      })
    })
  }

  function updateNodePosition(nodeId: string, position: { x: number; y: number }) {
    const node = nodes.value.find(n => n.id === nodeId)
    if (node) {
      node.position = position
    }
  }

  function addNode(service: AppResponse['services'][0]) {
    const maxY = nodes.value.reduce((max, node) => Math.max(max, node.position.y), 0)

    nodes.value.push({
      id: service.id,
      type: 'service',
      position: {
        x: 100,
        y: maxY + 300
      },
      data: service
    })
  }

  function removeNode(nodeId: string) {
    nodes.value = nodes.value.filter(n => n.id !== nodeId)
    edges.value = edges.value.filter(e => e.source !== nodeId && e.target !== nodeId)
  }

  function updateNode(serviceId: string, service: AppResponse['services'][0]) {
    const node = nodes.value.find(n => n.id === serviceId)
    if (node) {
      node.data = service
    }
  }

  return {
    nodes,
    edges,
    setNodesFromServices,
    updateNodePosition,
    addNode,
    removeNode,
    updateNode
  }
}
