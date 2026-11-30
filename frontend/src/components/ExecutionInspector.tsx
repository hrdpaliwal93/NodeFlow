import { useState } from 'react';
import { useWorkflowstore } from '@/store';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  X,
  Copy,
  Check,
  Sparkles,
  Terminal,
  Eye,
  Code,
} from 'lucide-react';

export default function ExecutionInspector() {
  const isInspectorOpen = useWorkflowstore((state) => state.isInspectorOpen);
  const toggleInspector = useWorkflowstore((state) => state.toggleInspector);
  const executionSteps = useWorkflowstore((state) => state.executionSteps);
  const executionStatus = useWorkflowstore((state) => state.executionStatus);
  const selectedStepId = useWorkflowstore((state) => state.selectedStepId);
  const setSelectedStepId = useWorkflowstore((state) => state.setSelectedStepId);
  const isRunning = useWorkflowstore((state) => state.isRunning);

  const [copied, setCopied] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [emailTab, setEmailTab] = useState<'preview' | 'json'>('preview');

  // If there are no steps and not open, don't show floating bar
  if (executionSteps.length === 0 && !isRunning && !isInspectorOpen) {
    return null;
  }

  const selectedStep =
    executionSteps.find((s) => s.nodeId === selectedStepId) ||
    executionSteps[executionSteps.length - 1] ||
    executionSteps[0];

  const completedCount = executionSteps.filter((s) => s.status === 'success').length;
  const failedCount = executionSteps.filter((s) => s.status === 'failed').length;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatPayload = (data: unknown): string => {
    if (data === undefined || data === null) return 'No output payload generated.';
    if (typeof data === 'string') return data;
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex flex-col items-center pointer-events-none px-4 pb-3">
      <div className="w-full max-w-5xl rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xl pointer-events-auto overflow-hidden transition-all duration-300">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full relative">
                {isRunning ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600"></span>
                  </>
                ) : executionStatus === 'completed' ? (
                  <span className="inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                ) : executionStatus === 'failed' ? (
                  <span className="inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                ) : (
                  <span className="inline-flex rounded-full h-2.5 w-2.5 bg-slate-400"></span>
                )}
              </span>
              <span className="text-xs font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-[#5138FF]" />
                Execution Timeline & Inspector
              </span>
            </div>

            {/* Metrics pills */}
            <div className="hidden sm:flex items-center gap-1.5">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  executionStatus === 'completed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : executionStatus === 'failed'
                    ? 'bg-red-100 text-red-800'
                    : isRunning
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {isRunning
                  ? 'Executing Pipeline...'
                  : executionStatus === 'completed'
                  ? `${completedCount}/${executionSteps.length} Passed`
                  : executionStatus === 'failed'
                  ? `${failedCount} Failed`
                  : 'Ready'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsMinimized(!isMinimized)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition cursor-pointer"
              title={isMinimized ? 'Expand inspector' : 'Minimize inspector'}
            >
              {isMinimized ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => toggleInspector(false)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition cursor-pointer"
              title="Close inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Pane (Only when not minimized) */}
        {!isMinimized && (
          <div className="grid grid-cols-1 md:grid-cols-12 max-h-[300px] sm:max-h-[340px] divide-y md:divide-y-0 md:divide-x divide-slate-100 overflow-hidden text-xs">
            {/* Left: Step list */}
            <div className="md:col-span-4 overflow-y-auto p-2.5 space-y-1.5 bg-slate-50/40">
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Topological Execution Steps ({executionSteps.length})
              </div>

              {executionSteps.map((step, idx) => {
                const isSelected = selectedStep?.nodeId === step.nodeId;
                return (
                  <button
                    key={step.nodeId}
                    type="button"
                    onClick={() => setSelectedStepId(step.nodeId)}
                    className={`w-full text-left rounded-xl p-2.5 transition flex items-center justify-between gap-2 border cursor-pointer ${
                      isSelected
                        ? 'border-[#5138FF]/40 bg-white shadow-xs font-semibold'
                        : 'border-transparent hover:bg-white/80 hover:border-slate-200/80 text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-600">
                        {idx + 1}
                      </span>
                      <div className="truncate">
                        <div className="truncate text-xs text-slate-900 font-medium">
                          {step.label}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          ID: {step.nodeId}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {step.durationMs !== undefined && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          {step.durationMs}ms
                        </span>
                      )}
                      {step.status === 'success' && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                      {step.status === 'failed' && (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      {step.status === 'executing' && (
                        <Activity className="h-4 w-4 text-blue-600 animate-spin" />
                      )}
                      {step.status === 'pending' && (
                        <Clock className="h-3.5 w-3.5 text-slate-300" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Step Payload / Error Detail */}
            <div className="md:col-span-8 flex flex-col h-[280px] sm:h-[320px] bg-white">
              {selectedStep ? (
                <>
                  {/* Selected Step Top Banner */}
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 bg-slate-50/50">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{selectedStep.label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          selectedStep.status === 'success'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : selectedStep.status === 'failed'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : selectedStep.status === 'executing'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {selectedStep.status}
                      </span>
                      {selectedStep.durationMs !== undefined && (
                        <span className="text-[10px] text-slate-500 font-mono">
                          Duration: {selectedStep.durationMs}ms
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Email view toggle when email HTML is present */}
                      {(selectedStep.label === 'Send Email' ||
                        selectedStep.label === 'Email' ||
                        Boolean((selectedStep.output as any)?.renderedHtml || (selectedStep.output as any)?.htmlContent)) && (
                        <div className="flex items-center gap-1 bg-slate-200/60 p-0.5 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setEmailTab('preview')}
                            className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                              emailTab === 'preview'
                                ? 'bg-white text-[#5138FF] shadow-2xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Eye className="h-3 w-3" />
                            <span>Visual Email</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEmailTab('json')}
                            className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                              emailTab === 'json'
                                ? 'bg-white text-[#5138FF] shadow-2xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Code className="h-3 w-3" />
                            <span>Raw JSON</span>
                          </button>
                        </div>
                      )}

                      {selectedStep.output && (
                        <button
                          type="button"
                          onClick={() => handleCopy(formatPayload(selectedStep.output))}
                          className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition cursor-pointer"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy Output</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-[11px]">
                    {selectedStep.error && (
                      <div className="rounded-xl border border-red-200 bg-red-50/80 p-3 text-red-800">
                        <div className="font-bold text-xs mb-1 flex items-center gap-1.5">
                          <XCircle className="h-3.5 w-3.5 text-red-600" />
                          Node Execution Failure
                        </div>
                        <div className="whitespace-pre-wrap font-sans">{selectedStep.error}</div>
                      </div>
                    )}

                    {/* Email Dedicated Visual Preview */}
                    {(selectedStep.label === 'Send Email' ||
                      selectedStep.label === 'Email' ||
                      Boolean((selectedStep.output as any)?.renderedHtml)) &&
                    emailTab === 'preview' &&
                    selectedStep.output ? (
                      <div className="space-y-2 font-sans">
                        {/* Email Header Card */}
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-slate-700">
                              To: <span className="text-[#5138FF] font-mono">{(selectedStep.output as any)?.to || 'recipient'}</span>
                            </span>
                            <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-semibold">
                              {(selectedStep.output as any)?.provider === 'brevo' ? 'Delivered via Brevo' : 'Sent'}
                            </span>
                          </div>
                          <div className="font-bold text-slate-900 text-sm">
                            {(selectedStep.output as any)?.subject || 'Notification'}
                          </div>
                        </div>

                        {/* Sandboxed Live HTML Frame */}
                        {Boolean((selectedStep.output as any)?.renderedHtml) ? (
                          <div className="rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                            <iframe
                              srcDoc={(selectedStep.output as any).renderedHtml}
                              title="Rendered Email Preview"
                              className="w-full h-[180px] sm:h-[195px] bg-white border-0"
                              sandbox="allow-same-origin"
                            />
                          </div>
                        ) : (
                          <div className="rounded-xl border border-slate-200 bg-white p-3 whitespace-pre-wrap text-slate-800 leading-relaxed max-h-[180px] overflow-y-auto">
                            {(selectedStep.output as any)?.previewText || (selectedStep.output as any)?.message || 'No text preview.'}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <div className="text-[10px] uppercase font-sans font-bold tracking-wider text-slate-400 mb-1.5">
                          Step Output Payload (Passed downstream via <code className="text-[#5138FF]">&#123;&#123;prev&#125;&#125;</code>)
                        </div>
                        <pre className="rounded-xl border border-slate-200/80 bg-slate-900 text-slate-100 p-3 overflow-x-auto whitespace-pre-wrap break-words leading-relaxed max-h-[190px]">
                          {formatPayload(selectedStep.output)}
                        </pre>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-slate-400 p-6 text-center">
                  <Sparkles className="h-6 w-6 text-slate-300 mb-2" />
                  <p>Run workflow to inspect live step-by-step payloads.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
