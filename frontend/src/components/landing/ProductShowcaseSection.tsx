import { useState } from 'react'
import {
  Workflow,
  Sliders,
  Activity,
  CheckCircle2,
  KeyRound,
} from 'lucide-react'

export default function ProductShowcaseSection() {
  const [activeTab, setActiveTab] = useState<'editor' | 'config' | 'monitoring'>('editor')

  return (
    <section className="py-20 md:py-28 bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5138FF]">
            Product Showcase
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#171725] tracking-tight">
            Your entire automation process. One visual canvas.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            From building your first node to inspecting a completed execution, NodeFlow gives you a unified
            environment to create, manage and understand your workflows.
          </p>

          {/* Interactive Showcase Tabs */}
          <div className="mt-10 inline-flex items-center rounded-xl bg-slate-200/70 p-1.5 shadow-inner">
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-white text-[#5138FF] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Workflow className="h-4 w-4" />
              <span>The Visual Editor</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('config')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'config'
                  ? 'bg-white text-[#5138FF] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="h-4 w-4" />
              <span>Configuration &amp; Credentials</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('monitoring')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'monitoring'
                  ? 'bg-white text-[#5138FF] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="h-4 w-4" />
              <span>Execution Monitoring</span>
            </button>
          </div>
        </div>

        {/* Polished Browser Window Container */}
        <div className="mt-12 mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 overflow-hidden">
          {/* Top Frame Bar */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-red-400" />
              <span className="h-3 w-3 rounded-full bg-amber-400" />
              <span className="h-3 w-3 rounded-full bg-emerald-400" />
              <span className="ml-2 text-xs font-mono text-slate-500">
                https://nodeflow.local/create-workflow
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-600">
              {activeTab === 'editor' && 'Interactive Visual Canvas'}
              {activeTab === 'config' && 'Drawer Drawer & Isolated Credentials'}
              {activeTab === 'monitoring' && 'Server-Sent Events Progress Stream'}
            </span>
          </div>

          {/* Tab 1: The Visual Editor */}
          {activeTab === 'editor' && (
            <div className="p-6 md:p-8">
              <div className="grid gap-6 md:grid-cols-12 items-center">
                <div className="md:col-span-7 rounded-xl border border-slate-200 bg-slate-50/70 p-6 relative">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 text-xs">
                    <span className="font-semibold text-slate-800">Visual Flow Graph</span>
                    <span className="text-slate-500">4 nodes connected</span>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-36 rounded-lg border border-amber-200 bg-white p-2.5 shadow-sm text-xs">
                        <span className="text-[10px] font-bold text-amber-600 uppercase">Trigger</span>
                        <p className="font-bold text-slate-800">Schedule Trigger</p>
                      </div>
                      <span className="text-slate-400 text-xs">──▶</span>
                      <div className="w-36 rounded-lg border border-purple-200 bg-white p-2.5 shadow-sm text-xs">
                        <span className="text-[10px] font-bold text-purple-600 uppercase">AI Model</span>
                        <p className="font-bold text-slate-800">AI Extractor</p>
                      </div>
                      <span className="text-slate-400 text-xs">──▶</span>
                      <div className="w-36 rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm text-xs">
                        <span className="text-[10px] font-bold text-slate-600 uppercase">Action</span>
                        <p className="font-bold text-slate-800">Notion SDK</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span>Topological sort: OK</span>
                    <span>No cycle detected</span>
                  </div>
                </div>

                <div className="md:col-span-5 space-y-3">
                  <h4 className="text-lg font-bold text-slate-900">
                    A flexible canvas for arranging, connecting and configuring workflow nodes.
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Built on top of React Flow, NodeFlow provides smooth zooming, panning, minimap
                    overview, and instant edge connection validation.
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600 font-medium">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Single-trigger constraint enforcement
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Automatic template variable interpolation
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Clean connection snapping with custom handles
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Configuration and Credentials */}
          {activeTab === 'config' && (
            <div className="p-6 md:p-8">
              <div className="grid gap-6 md:grid-cols-12 items-center">
                <div className="md:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#5138FF]" />
                      <span className="text-xs font-bold text-slate-900">Credentials &amp; Integrations Drawer</span>
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Isolated per user
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="rounded-lg border border-slate-200 p-2.5 flex items-center justify-between bg-slate-50/50">
                      <div>
                        <span className="font-semibold text-slate-800">Notion Workspace</span>
                        <p className="text-[11px] text-slate-500">Official SDK authenticated</p>
                      </div>
                      <span className="rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5">
                        Connected
                      </span>
                    </div>

                    <div className="rounded-lg border border-slate-200 p-2.5 flex items-center justify-between bg-slate-50/50">
                      <div>
                        <span className="font-semibold text-slate-800">Email Service (Brevo)</span>
                        <p className="text-[11px] text-slate-500">Platform pre-configured</p>
                      </div>
                      <span className="rounded bg-blue-100 text-blue-800 text-[10px] font-semibold px-2 py-0.5">
                        System Ready
                      </span>
                    </div>

                    <div className="rounded-lg border border-slate-200 p-2.5 flex items-center justify-between bg-slate-50/50">
                      <div>
                        <span className="font-semibold text-slate-800">Web Search (Tavily)</span>
                        <p className="text-[11px] text-slate-500">Platform pre-configured</p>
                      </div>
                      <span className="rounded bg-blue-100 text-blue-800 text-[10px] font-semibold px-2 py-0.5">
                        System Ready
                      </span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-5 space-y-3">
                  <h4 className="text-lg font-bold text-slate-900">
                    Configure node behavior &amp; manage credentials securely.
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    User API keys are securely isolated in MongoDB and never shared globally. System features
                    like Brevo and Tavily work automatically out-of-the-box.
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600 font-medium">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Multi-user isolation in database collections
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> One-click Notion integration
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Auto-injected credentials at execution time
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Execution Monitoring */}
          {activeTab === 'monitoring' && (
            <div className="p-6 md:p-8">
              <div className="grid gap-6 md:grid-cols-12 items-center">
                <div className="md:col-span-7 rounded-xl border border-slate-200 bg-slate-950 p-5 font-mono text-xs text-slate-200 shadow-inner space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
                    <span>Server-Sent Events (SSE) Stream</span>
                    <span className="text-emerald-400">Live Connection</span>
                  </div>

                  <div className="space-y-1 text-[11px] leading-relaxed">
                    <p className="text-slate-400">data: &#123; type: "node_start", nodeId: "trigger-1" &#125;</p>
                    <p className="text-emerald-400">data: &#123; type: "node_success", nodeId: "trigger-1" &#125;</p>
                    <p className="text-slate-400">data: &#123; type: "node_start", nodeId: "web-search-2" &#125;</p>
                    <p className="text-emerald-400">data: &#123; type: "node_success", nodeId: "web-search-2", results: 5 &#125;</p>
                    <p className="text-slate-400">data: &#123; type: "node_start", nodeId: "ai-chatbot-3" &#125;</p>
                    <p className="text-emerald-400">data: &#123; type: "node_success", nodeId: "ai-chatbot-3", tokens: 184 &#125;</p>
                    <p className="text-purple-300 font-bold">data: &#123; type: "done", success: true &#125;</p>
                  </div>
                </div>

                <div className="md:col-span-5 space-y-3">
                  <h4 className="text-lg font-bold text-slate-900">
                    Inspect execution states and outputs directly.
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Watch node-level progress in real-time. Double-click any completed node on the canvas
                    to inspect its raw JSON output, response headers, or error tracebacks.
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600 font-medium">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Real-time node status updates (pending, executing, success, failed)
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Pinpoint error alerts with actionable diagnostics
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Direct output inspection drawer for every node
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
