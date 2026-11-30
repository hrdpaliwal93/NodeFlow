import { useState } from 'react';
import { useWorkflowstore } from '@/store';
import { WORKFLOW_TEMPLATES, type WorkflowTemplate } from '@/lib/templates';
import {
  Sparkles,
  X,
  ArrowRight,
  Newspaper,
  Tag,
  Clock,
  GraduationCap,
  Play,
  Bot,
  Search,
  Mail,
  Sliders,
  Globe,
  GitBranch,
  Target,
  FileCheck,
  CheckCircle2,
} from 'lucide-react';

export default function TemplateDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(WORKFLOW_TEMPLATES[0].id);

  const loadTemplate = useWorkflowstore((state) => state.loadTemplate);

  const activeTemplate =
    WORKFLOW_TEMPLATES.find((t) => t.id === activeTemplateId) || WORKFLOW_TEMPLATES[0];

  const handleApplyTemplate = (tmpl: WorkflowTemplate) => {
    loadTemplate(tmpl);
    setIsOpen(false);
  };

  const getTemplateIcon = (id: string) => {
    switch (id) {
      case 'daily-news-briefing':
        return <Newspaper className="h-4 w-4 text-[#5138FF]" />;
      case 'price-drop-monitor':
        return <Tag className="h-4 w-4 text-emerald-600" />;
      case 'meeting-task-reminder':
        return <Clock className="h-4 w-4 text-amber-600" />;
      case 'weekly-teaching-material':
        return <GraduationCap className="h-4 w-4 text-purple-600" />;
      default:
        return <Sparkles className="h-4 w-4 text-[#5138FF]" />;
    }
  };

  const getNodeIcon = (label: string) => {
    const l = label.toLowerCase();
    if (l.includes('trigger') || l.includes('schedule'))
      return <Play className="h-3.5 w-3.5 text-emerald-600" />;
    if (l.includes('search')) return <Search className="h-3.5 w-3.5 text-sky-600" />;
    if (l.includes('ai') || l.includes('chatbot'))
      return <Bot className="h-3.5 w-3.5 text-violet-600" />;
    if (l.includes('email')) return <Mail className="h-3.5 w-3.5 text-amber-600" />;
    if (l.includes('http')) return <Globe className="h-3.5 w-3.5 text-blue-600" />;
    if (l.includes('if') || l.includes('condition'))
      return <GitBranch className="h-3.5 w-3.5 text-rose-600" />;
    return <Sliders className="h-3.5 w-3.5 text-slate-600" />;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 rounded-lg border border-violet-200/80 bg-violet-50/70 hover:bg-violet-100/80 px-2.5 py-1 text-xs font-semibold text-[#5138FF] transition shadow-2xs cursor-pointer h-8.5"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#5138FF]" />
        <span>Templates</span>
        <span className="flex h-4 items-center justify-center rounded-full bg-[#5138FF] px-1.5 text-[10px] font-bold text-white">
          {WORKFLOW_TEMPLATES.length}
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/50 backdrop-blur-xs">
          <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header Bar */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5138FF] text-white shadow-xs">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                    Workflow Templates &amp; Starters
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Production-ready workflow graphs configured with inputs, logic, and output channels.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Main Content Area: Split 5 cols / 7 cols */}
            <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-100 flex-1 overflow-hidden min-h-[460px] max-h-[620px]">
              {/* Left Column: Template List with Descriptions */}
              <div className="md:col-span-5 overflow-y-auto p-4 space-y-2.5 bg-slate-50/40">
                <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Select Workflow Template ({WORKFLOW_TEMPLATES.length})
                </div>

                {WORKFLOW_TEMPLATES.map((tmpl) => {
                  const isActive = activeTemplate.id === tmpl.id;
                  return (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => setActiveTemplateId(tmpl.id)}
                      className={`w-full text-left rounded-xl p-3.5 transition border cursor-pointer ${
                        isActive
                          ? 'border-[#5138FF] bg-white shadow-xs ring-1 ring-[#5138FF]/20'
                          : 'border-slate-200/70 bg-white/70 hover:bg-white hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-md ${
                              isActive ? 'bg-violet-50' : 'bg-slate-100'
                            }`}
                          >
                            {getTemplateIcon(tmpl.id)}
                          </span>
                          <span>{tmpl.title}</span>
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {tmpl.nodes.length} nodes
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {tmpl.description}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-[#5138FF] bg-violet-50/80 px-2 py-0.5 rounded-md">
                          {tmpl.badge}
                        </span>
                        {isActive && (
                          <span className="text-[#5138FF] font-bold flex items-center gap-1">
                            Viewing details <ArrowRight className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Deep-Dive Details & Involved Nodes Breakdown */}
              <div className="md:col-span-7 flex flex-col justify-between p-6 bg-white overflow-y-auto space-y-5">
                <div className="space-y-5">
                  {/* Title & Category Header */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="rounded-full bg-violet-50 border border-violet-200/80 px-2.5 py-0.5 text-[10px] font-bold text-[#5138FF]">
                        {activeTemplate.category}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500 font-medium">
                        {activeTemplate.nodes.length} Stages DAG
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                      {activeTemplate.title}
                    </h3>

                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {activeTemplate.description}
                    </p>
                  </div>

                  {/* Demonstration Scenario Card */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <Target className="h-3.5 w-3.5 text-amber-700" />
                      <span>Demonstration Scenario</span>
                    </div>
                    <p className="text-xs text-amber-950 font-medium leading-relaxed italic">
                      "{activeTemplate.demonstrationHook}"
                    </p>
                  </div>

                  {/* Expected Output Card */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 flex items-start gap-2.5">
                    <FileCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[11px] font-bold text-slate-800">Expected Output</div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {activeTemplate.expectedOutput}
                      </p>
                    </div>
                  </div>

                  {/* Visual Node Execution Sequence */}
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Pipeline Execution Flow
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {activeTemplate.nodes.map((node, i) => (
                        <div key={node.id} className="flex items-center gap-1.5">
                          <span className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800">
                            {getNodeIcon(node.data.label)}
                            <span>{node.data.label}</span>
                          </span>
                          {i < activeTemplate.nodes.length - 1 && (
                            <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Structured Involved Nodes Breakdown */}
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Involved Nodes Breakdown ({activeTemplate.involvedNodes.length})
                    </div>

                    <div className="space-y-2">
                      {activeTemplate.involvedNodes.map((node, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-700 mt-0.5">
                              {idx + 1}
                            </span>
                            <div className="truncate">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {node.label}
                                </span>
                                <span
                                  className={`rounded-md px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                                    node.type === 'trigger'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : node.type === 'condition'
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-blue-50 text-blue-700'
                                  }`}
                                >
                                  {node.type}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                                {node.role}
                              </p>
                            </div>
                          </div>

                          {node.configSummary && (
                            <span className="hidden sm:inline-block font-mono text-[10px] text-slate-600 bg-slate-50 px-2 py-1 rounded-md border border-slate-100 shrink-0 max-w-[200px] truncate">
                              {node.configSummary}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-500 hidden sm:flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Auto-generates DAG nodes, edges, and configs</span>
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={() => handleApplyTemplate(activeTemplate)}
                      className="flex items-center gap-2 rounded-xl bg-[#5138FF] hover:bg-[#432bdb] px-5 py-2 text-xs font-bold text-white shadow-md shadow-violet-500/20 transition cursor-pointer"
                    >
                      <span>Add to Canvas</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
