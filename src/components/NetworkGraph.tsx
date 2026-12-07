import { memo, useEffect, useMemo } from 'react';
import { Background, BackgroundVariant, ConnectionMode, Handle, Position, ReactFlow, useReactFlow, useNodesState, type Connection, type Node, type NodeProps } from '@xyflow/react';
import { Expand, GitBranch, Minus, MousePointer2, Plus } from 'lucide-react';
import { type Network, type Person, type Relationship } from '../model';
import { Avatar } from './PersonPanel';
import { useGroups } from './GroupsContext';

type PersonNodeType = Node<{ person: Person; dimmed: boolean; highlighted: boolean }, 'person'>;
const PersonNode = memo(function PersonNode({ data, selected }: NodeProps<PersonNodeType>) {
  const { person, dimmed, highlighted } = data;
  const { colorFor } = useGroups();
  return <div className={`person-node ${selected ? 'node-selected' : ''} ${dimmed ? 'node-dimmed' : ''} ${highlighted ? 'node-highlighted' : ''}`} style={{ '--person-color': colorFor(person.group) } as React.CSSProperties}>
    <Handle type="source" position={Position.Top} id="top" /><Handle type="source" position={Position.Left} id="left" />
    <div className="node-main"><Avatar person={person} /><div><strong>{person.name}</strong><p>{person.role || person.company || 'No role added'}</p></div></div>
    <div className="node-bottom"><span><i className="dot" />{person.group}</span>{person.company && <small>{person.company}</small>}</div>
    <Handle type="source" position={Position.Right} id="right" /><Handle type="source" position={Position.Bottom} id="bottom" />
  </div>;
});
const nodeTypes = { person: PersonNode };

function handles(a: Person, b: Person): { sourceHandle: string; targetHandle: string } {
  const dx = b.position.x - a.position.x, dy = b.position.y - a.position.y;
  if (Math.abs(dx) > Math.abs(dy) * 1.2) return dx > 0 ? { sourceHandle: 'right', targetHandle: 'left' } : { sourceHandle: 'left', targetHandle: 'right' };
  return dy > 0 ? { sourceHandle: 'bottom', targetHandle: 'top' } : { sourceHandle: 'top', targetHandle: 'bottom' };
}

export function NetworkGraph({ network, matchingIds, filtering, selectedId, onSelect, onMove, onConnect, onRelationship, onLayout, fitKey }: { network: Network; matchingIds: Set<string>; filtering: boolean; selectedId: string | null; onSelect: (id: string | null) => void; onMove: (id: string, position: { x: number; y: number }) => void; onConnect: (connection: Connection) => void; onRelationship: (relationship: Relationship) => void; onLayout: () => void; fitKey: number }) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const peopleMap = useMemo(() => new Map(network.people.map(p => [p.id, p])), [network.people]);
  const initialNodes = useMemo(() => network.people.map(person => ({ id: person.id, type: 'person' as const, position: person.position, selected: person.id === selectedId, data: { person, dimmed: filtering && !matchingIds.has(person.id), highlighted: filtering && matchingIds.has(person.id) } })), [network.people, selectedId, filtering, matchingIds]);
  const [nodes, setNodes, onNodesChange] = useNodesState<PersonNodeType>(initialNodes);
  useEffect(() => { setNodes(initialNodes); }, [initialNodes, setNodes]);
  useEffect(() => { const timer = setTimeout(() => fitView({ padding: 0.16, maxZoom: 1.1, duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300 }), 100); return () => clearTimeout(timer); }, [fitKey, fitView]);
  const edges = useMemo(() => network.relationships.map(r => {
    const related = r.source === selectedId || r.target === selectedId;
    const matches = !filtering || matchingIds.has(r.source) || matchingIds.has(r.target);
    return { ...r, ...handles(peopleMap.get(r.source)!, peopleMap.get(r.target)!), type: 'default', label: r.label, focusable: true,
      style: { stroke: related ? '#ba735c' : '#bcbfb6', strokeWidth: related ? 1.7 : 1.3, opacity: matches ? 1 : 0.18 },
      labelStyle: { fill: related ? '#945b46' : '#767b71', fontSize: 10, fontFamily: 'DM Sans Variable, sans-serif', fontWeight: 500 },
      labelBgStyle: { fill: '#f8f9f5', fillOpacity: 0.97 }, labelBgPadding: [7, 4] as [number, number], labelBgBorderRadius: 4,
      ariaLabel: `${peopleMap.get(r.source)!.name} ${r.label} ${peopleMap.get(r.target)!.name}`,
    };
  }), [network.relationships, peopleMap, selectedId, filtering, matchingIds]);
  return <div className="graph-wrap">
    <ReactFlow<PersonNodeType> nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onNodeClick={(_, node) => onSelect(node.id)} onPaneClick={() => onSelect(null)} onNodeDragStop={(_, node) => onMove(node.id, node.position)} onConnect={onConnect} onEdgeClick={(_, edge) => { const r = network.relationships.find(r => r.id === edge.id); if (r) onRelationship(r); }} connectionMode={ConnectionMode.Loose} fitView fitViewOptions={{ padding: 0.16, maxZoom: 1.1 }} minZoom={0.15} maxZoom={2} deleteKeyCode={null} selectionOnDrag={false} panOnDrag proOptions={{ hideAttribution: true }} onInit={() => fitView({ padding: 0.16 })}>
      <Background variant={BackgroundVariant.Dots} color="#d5d9d0" gap={22} size={1} />
    </ReactFlow>
    <div className="canvas-bottom"><div className="canvas-controls"><button aria-label="Zoom in" title="Zoom in" onClick={() => zoomIn({ duration: 150 })}><Plus size={17} /></button><button aria-label="Zoom out" title="Zoom out" onClick={() => zoomOut({ duration: 150 })}><Minus size={17} /></button><span /><button aria-label="Fit network to view" title="Fit to view" onClick={() => fitView({ padding: 0.16, duration: 250 })}><Expand size={16} /></button><span /><button aria-label="Arrange network" title="Arrange network" onClick={onLayout}><GitBranch size={16} /></button></div><span className="canvas-hint"><MousePointer2 size={13} />Drag to explore · Scroll to zoom</span></div>
  </div>;
}
