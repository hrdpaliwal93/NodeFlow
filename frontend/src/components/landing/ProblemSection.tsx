import { Layers, RefreshCw, EyeOff, ArrowDown } from 'lucide-react'

export default function ProblemSection() {
  const problems = [
    {
      icon: Layers,
      accent: 'border-amber-200 bg-amber-50 text-amber-700',
      title: 'Scattered operations',
      description:
        'Your APIs, databases and AI models perform individual tasks, but coordinating them requires fragile glue logic and custom ad-hoc scripts.',
      diagram: (
        <div className="mt-4 rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-300 space-y-1">
          <div className="text-red-400">✗ fetch('/api/user')</div>
          <div className="text-red-400">✗ promptLLM(rawText)</div>
          <div className="text-red-400">✗ db.insert(result)</div>
          <div className="text-slate-500">// No unified state or lifecycle</div>
        </div>
      ),
    },
    {
      icon: RefreshCw,
      accent: 'border-orange-200 bg-orange-50 text-orange-700',
      title: 'Repetitive orchestration code',
      description:
        'Writing separate scripts for every automation means repeatedly handling network retries, payload serialization, error states and dependency checks.',
      diagram: (
        <div className="mt-4 rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-300 space-y-1">
          <div className="text-amber-400">try &#123; await stepA() &#125;</div>
          <div className="text-amber-400">catch(e) &#123; retryWithBackoff() &#125;</div>
          <div className="text-slate-500">// Endless boilerplate for every job</div>
        </div>
      ),
    },
    {
      icon: EyeOff,
      accent: 'border-rose-200 bg-rose-50 text-rose-700',
      title: 'Limited visibility',
      description:
        'Understanding what happened, where a task failed and what should execute next becomes difficult when everything happens behind the scenes in logs.',
      diagram: (
        <div className="mt-4 rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-300 space-y-1">
          <div className="text-slate-400">[2026-11-30 16:12:01] INFO starting</div>
          <div className="text-rose-400 font-bold">[2026-11-30 16:12:04] ERROR timeout</div>
          <div className="text-slate-500">// Which branch failed? Mystery output</div>
        </div>
      ),
    },
  ]

  return (
    <section id="problem" className="relative py-20 bg-slate-100/60 border-y border-slate-200/80">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#F97316]">
            The Problem
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#171725] tracking-tight">
            Automation gets complicated when everything works separately.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            A simple automated task can involve multiple services, API requests, data transformations
            and AI operations. Coordinating them through individual scripts quickly becomes difficult to manage.
          </p>
        </div>

        {/* 3 Content Blocks with Visual Diagrams */}
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {problems.map((prob, idx) => {
            const Icon = prob.icon
            return (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md hover:border-slate-300"
              >
                <div>
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${prob.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#171725]">{prob.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{prob.description}</p>
                </div>
                {prob.diagram}
              </div>
            )
          })}
        </div>

        {/* Transition callout */}
        <div className="mt-14 mx-auto max-w-2xl rounded-2xl border border-[#5138FF]/20 bg-[#EEF0FF]/60 p-6 text-center">
          <p className="text-base sm:text-lg font-bold text-[#171725]">
            What if you could see the entire process, not just the individual operations?
          </p>
          <div className="mt-3 flex justify-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5138FF] text-white shadow-sm shadow-[#5138FF]/30">
              <ArrowDown className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
