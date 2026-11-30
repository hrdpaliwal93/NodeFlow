import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Background, Controls, MiniMap, ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { TriggerNode, OrdinaryNode } from './CustomNode';
import Triggersheet from './Triggersheet';
import CredentialsSheet from './CredentialsSheet';
import TemplateDialog from './TemplateDialog';
import ExecutionInspector from './ExecutionInspector';
import { Button } from './ui/button';
import { useWorkflowstore, API_BASE } from '@/store';
import { Config } from './Config';
import { Terminal } from 'lucide-react';

const nodeTypes = {
  trigger: TriggerNode,
  ordinary: OrdinaryNode,
  condition: OrdinaryNode,
};

export default function Createworkflow() {
  const [searchParams, setSearchParams] = useSearchParams();

  const fetchnodes = useWorkflowstore((state) => state.fetchnodes);
  const nodes = useWorkflowstore((state) => state.nodes);
  const edges = useWorkflowstore((state) => state.edges);
  const workflowId = useWorkflowstore((state) => state.workflowId);
  const workflowTitle = useWorkflowstore((state) => state.workflowTitle);
  const setWorkflowTitle = useWorkflowstore((state) => state.setWorkflowTitle);
  const selectedNodeId = useWorkflowstore((state) => state.selectedNodeId);
  const clearcanvas = useWorkflowstore((state) => state.clearcanvas);
  const onNodesChange = useWorkflowstore((state) => state.onNodesChange);
  const onEdgesChange = useWorkflowstore((state) => state.onEdgesChange);
  const onConnect = useWorkflowstore((state) => state.onConnect);
  const setSelectedNode = useWorkflowstore((state) => state.setSelectedNode);
  const closeSelectedNode = useWorkflowstore((state) => state.closeSelectedNode);
  const saveWorkflow = useWorkflowstore((state) => state.saveWorkflow);
  const loadWorkflow = useWorkflowstore((state) => state.loadWorkflow);
  const runWorkflow = useWorkflowstore((state) => state.runWorkflow);
  const isSaving = useWorkflowstore((state) => state.isSaving);
  const isRunning = useWorkflowstore((state) => state.isRunning);
  const statusMessage = useWorkflowstore((state) => state.statusMessage);
  const setStatusMessage = useWorkflowstore((state) => state.setStatusMessage);
  const open = useWorkflowstore((state) => state.open);
  const fetchCredentials = useWorkflowstore((state) => state.fetchCredentials);
  const token = useWorkflowstore((state) => state.token);
  const isInspectorOpen = useWorkflowstore((state) => state.isInspectorOpen);
  const toggleInspector = useWorkflowstore((state) => state.toggleInspector);
  const executionSteps = useWorkflowstore((state) => state.executionSteps);
  const handleLiveWorkflowEvent = useWorkflowstore((state) => state.handleLiveWorkflowEvent);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  // Live SSE listener for background & scheduled workflow executions
  useEffect(() => {
    if (!workflowId) return;
    const eventSource = new EventSource(`${API_BASE}/workflows/${workflowId}/live`);

    eventSource.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data && data.type !== 'connected') {
          handleLiveWorkflowEvent(data);
        }
      } catch (err) {
        console.error('Failed to parse live workflow event:', err);
      }
    };

    return () => {
      eventSource.close();
    };
  }, [workflowId, handleLiveWorkflowEvent]);

  useEffect(() => {
    fetchnodes().catch((err) => {
      console.error('Failed to fetch node definitions:', err);
    });
    if (token) {
      fetchCredentials().catch((err) => {
        console.error('Failed to fetch user credentials:', err);
      });
    }
  }, [fetchnodes, fetchCredentials, token]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'NOTION_AUTH_SUCCESS') {
        fetchCredentials().catch(() => {});
        setStatusMessage({
          type: 'success',
          text: `Notion workspace "${e.data.workspace || 'Workspace'}" connected successfully!`,
        });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [fetchCredentials, setStatusMessage]);

  useEffect(() => {
    if (searchParams.get('notion') === 'connected') {
      fetchCredentials().catch(() => {});
      setStatusMessage({
        type: 'success',
        text: 'Notion connected successfully!',
      });
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('notion');
      setSearchParams(newParams);
    }
  }, [searchParams, fetchCredentials, setStatusMessage, setSearchParams]);

  useEffect(() => {
    const idFromUrl = searchParams.get('id');
    if (idFromUrl && idFromUrl !== workflowId) {
      loadWorkflow(idFromUrl).catch((err) => {
        setStatusMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to load workflow',
        });
      });
    }
  }, [searchParams, workflowId, loadWorkflow, setStatusMessage]);

  const handleSave = async () => {
    setStatusMessage(null);
    try {
      const result = await saveWorkflow();
      if (result.id) {
        setSearchParams({ id: result.id });
      }
      setStatusMessage({
        type: 'success',
        text: result.id ? `${result.message} (ID: ${result.id})` : result.message,
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Failed to save workflow',
      });
    }
  };

  const handleClear = () => {
    clearcanvas();
    setSearchParams({});
  };

  return (
    <div className="flex h-[calc(100vh-65px)] w-screen flex-col">
      {/* Refined NodeFlow Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-2.5 shadow-2xs">
        {/* Left: Navigation & Workflow Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => window.location.href = '/workflows'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition cursor-pointer"
            title="Back to workflows"
          >
            ←
          </button>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={workflowTitle}
              onChange={(e) => setWorkflowTitle(e.target.value)}
              placeholder="Untitled Workflow"
              className="h-8.5 rounded-lg border border-slate-200 bg-slate-50/50 px-3 text-xs font-bold text-slate-900 shadow-2xs focus:border-[#5138FF] focus:bg-white focus:outline-hidden min-w-[180px] max-w-[280px]"
            />
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                workflowId
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-100 text-slate-500'
              }`}
            >
              {workflowId ? 'Saved' : 'Draft'}
            </span>
          </div>
        </div>

        {/* Center: Live Status Toast/Message */}
        {statusMessage && (
          <div
            className={`hidden md:flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium border ${
              statusMessage.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <TemplateDialog />
          <Triggersheet />
          <CredentialsSheet />

          {(executionSteps.length > 0 || isRunning) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleInspector()}
              className={`h-8.5 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer ${
                isInspectorOpen
                  ? 'border-[#5138FF] text-[#5138FF] bg-violet-50/60'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Timeline</span>
              <span className="flex h-4 items-center justify-center rounded-full bg-slate-100 px-1 text-[10px] text-slate-600 font-mono">
                {executionSteps.length}
              </span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="h-8.5 text-xs font-semibold rounded-lg"
          >
            {isSaving ? 'Saving...' : workflowId ? 'Update' : 'Save'}
          </Button>

          <Button
            size="sm"
            onClick={() => void runWorkflow()}
            disabled={isRunning || nodes.length === 0}
            className="h-8.5 text-xs font-semibold rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white shadow-xs gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <span>{isRunning ? 'Running...' : 'Run Workflow'}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="h-8.5 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg"
          >
            Clear
          </Button>
        </div>
      </div>

      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          onConnect={onConnect}
          onNodeDoubleClick={(_event, node) => setSelectedNode(node)}
          deleteKeyCode={['Backspace', 'Delete']}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>

      <Config node={selectedNode} open={open} onclose={closeSelectedNode} />

      {/* Floating Execution Timeline & Output Inspector */}
      {isInspectorOpen && <ExecutionInspector />}
    </div>
  );
}
