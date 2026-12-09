import React, { useState, useEffect, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ShieldAlert,
  FileWarning,
  Flame,
  Layers,
  GitPullRequest,
  Bot,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';
import { fetchBlastRadius, triggerGuardAgent } from './forgeApi';

const categoryStyles = {
  PR: { bg: '#eff6ff', border: '#2563eb', badge: '#1d4ed8', icon: GitPullRequest },
  ADR: { bg: '#fef2f2', border: '#dc2626', badge: '#b91c1c', icon: FileWarning },
  INCIDENT: { bg: '#fff7ed', border: '#ea580c', badge: '#c2410c', icon: Flame },
  EPIC: { bg: '#fefce8', border: '#ca8a04', badge: '#a16207', icon: Layers },
};

const FILTERS = [
  { key: 'ALL', label: 'All Nodes' },
  { key: 'ADR', label: 'Violated Rules' },
  { key: 'INCIDENT', label: 'Past Crashes' },
  { key: 'EPIC', label: 'Impacted Epics' },
];

function formatGraphNodes(rawNodes, activeFilter) {
  return rawNodes
    .filter((n) => activeFilter === 'ALL' || n.data.category === 'PR' || n.data.category === activeFilter)
    .map((n) => {
      const theme = categoryStyles[n.data.category] || categoryStyles.PR;
      const Icon = theme.icon;
      return {
        ...n,
        style: {
          background: theme.bg,
          border: `2px solid ${theme.border}`,
          borderRadius: '10px',
          padding: '10px 12px',
          width: 215,
          boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
          fontFamily: 'Inter, system-ui, sans-serif',
        },
        data: {
          ...n.data,
          label: (
            <div style={{ textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12, color: '#0f172a' }}>
                <Icon size={14} color={theme.border} />
                <span>{n.data.label}</span>
              </div>
              <div style={{ fontSize: 11, color: '#334155', marginTop: 3 }}>{n.data.subtitle}</div>
              <span
                style={{
                  display: 'inline-block',
                  marginTop: 6,
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 4,
                  background: theme.badge,
                  color: '#fff',
                }}
              >
                {n.data.status}
              </span>
            </div>
          ),
        },
      };
    });
}

export default function App() {
  const [graphData, setGraphData] = useState(null);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [selectedNode, setSelectedNode] = useState(null);
  const [agentStatus, setAgentStatus] = useState('idle');
  const [agentMessage, setAgentMessage] = useState('');

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    fetchBlastRadius('PAY-204').then((res) => {
      setGraphData(res);
      setEdges(res.edges);
    });
  }, [setEdges]);

  const formattedNodes = useMemo(() => {
    if (!graphData) return [];
    return formatGraphNodes(graphData.nodes, activeFilter);
  }, [graphData, activeFilter]);

  useEffect(() => {
    setNodes(formattedNodes);
  }, [formattedNodes, setNodes]);

  const handleTriggerRovo = async () => {
    setAgentStatus('running');
    const res = await triggerGuardAgent(graphData.issueKey);
    setAgentMessage(res.message);
    setAgentStatus('done');
  };

  if (!graphData) {
    return <div style={{ padding: 24, fontFamily: 'Inter, system-ui, sans-serif' }}>Scanning Senior Rules & Past Crashes...</div>;
  }

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', background: '#f8fafc', minHeight: '100vh', padding: 16 }}>
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 12,
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              background: '#fef2f2',
              border: '2px solid #dc2626',
              borderRadius: 10,
              padding: '8px 12px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, color: '#991b1b' }}>RISK SCORE</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#dc2626', lineHeight: 1.1 }}>{graphData.riskScore}/100</div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert size={18} color="#dc2626" />
              <strong style={{ fontSize: 15, color: '#0f172a' }}>BlastRadius AI · {graphData.issueKey}</strong>
              <span style={{ background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999 }}>
                {graphData.riskLevel}
              </span>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#475569', maxWidth: 640 }}>{graphData.summary}</p>
            {graphData.semanticMatch && (
              <div
                style={{
                  marginTop: 6,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#fef3c7',
                  border: '1px solid #f59e0b',
                  borderRadius: 6,
                  padding: '3px 8px',
                  fontSize: 11.5,
                  color: '#92400e',
                  fontWeight: 600,
                }}
              >
                <span>AI Semantic Match:</span>
                <code>{graphData.semanticMatch.jiraPhrase}</code>
                <span>≈</span>
                <code>{graphData.semanticMatch.rulePhrase}</code>
                <span>({graphData.semanticMatch.confidence})</span>
              </div>
            )}
          </div>
        </div>

        <div>
          {agentStatus === 'idle' && (
            <button
              onClick={handleTriggerRovo}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: '#0052cc',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 14px',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <Bot size={16} />
              Trigger @BlastRadiusGuard
            </button>
          )}
          {agentStatus === 'running' && (
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0052cc', padding: '10px 14px' }}>
              Running @BlastRadiusGuard Rovo Agent...
            </div>
          )}
          {agentStatus === 'done' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: '#ecfdf5',
                border: '1px solid #10b981',
                color: '#065f46',
                borderRadius: 8,
                padding: '8px 12px',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={16} color="#059669" />
              {agentMessage}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        {FILTERS.map((f) => {
          const active = activeFilter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setActiveFilter(f.key)}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                border: active ? '1px solid #0052cc' : '1px solid #cbd5e1',
                background: active ? '#0052cc' : '#ffffff',
                color: active ? '#ffffff' : '#334155',
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 12, height: 450 }}>
        <div
          style={{
            flex: 1,
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_, node) => {
              const raw = graphData.nodes.find((item) => item.id === node.id);
              setSelectedNode(raw);
            }}
            fitView
          >
            <Background color="#cbd5e1" gap={18} />
            <Controls />
          </ReactFlow>
        </div>

        {selectedNode && (
          <div
            style={{
              width: 300,
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>{selectedNode.data.category} NODE</span>
                <button
                  onClick={() => setSelectedNode(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                >
                  <X size={16} />
                </button>
              </div>
              <h3 style={{ margin: '8px 0 4px', fontSize: 15, color: '#0f172a' }}>{selectedNode.data.label}</h3>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#dc2626', marginBottom: 10 }}>
                Status: {selectedNode.data.status}
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', marginBottom: 14 }}>{selectedNode.data.details}</p>

              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: 8,
                  padding: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, color: '#1d4ed8', marginBottom: 4 }}>
                  <Sparkles size={13} />
                  ROVO AI RECOMMENDED FIX
                </div>
                <p style={{ fontSize: 12, lineHeight: 1.45, color: '#1e3a8a', margin: 0 }}>{selectedNode.data.remediation}</p>
              </div>
            </div>

            <div style={{ fontSize: 11, color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
              Source: Atlassian Teamwork Graph & Rovo MCP
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
