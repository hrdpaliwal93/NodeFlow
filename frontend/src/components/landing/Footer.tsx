import { Link } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <footer className="border-t border-slate-200 bg-white pt-14 pb-12">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-10 md:grid-cols-12 pb-12 border-b border-slate-100">
          {/* Brand Col */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5138FF] text-white shadow-sm shadow-[#5138FF]/30">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="6" height="6" rx="1.5" />
                  <rect x="15" y="3" width="6" height="6" rx="1.5" />
                  <rect x="9" y="15" width="6" height="6" rx="1.5" />
                  <path d="M6 9v3a3 3 0 0 0 3 3h3" />
                  <path d="M18 9v3a3 3 0 0 1-3 3" />
                </svg>
              </div>
              <span className="font-heading text-lg font-extrabold tracking-tight text-[#171725]">
                Node<span className="text-[#5138FF]">Flow</span>
              </span>
            </Link>

            <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
              NodeFlow is a Visual Workflow Orchestration Platform for designing, connecting, and
              executing automated operations across AI models, APIs, databases, and custom logic.
            </p>
          </div>

          {/* Product Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Product &amp; Tour
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('problem')}
                  className="hover:text-[#5138FF] transition cursor-pointer"
                >
                  The Problem
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('capabilities')}
                  className="hover:text-[#5138FF] transition cursor-pointer"
                >
                  Supported Nodes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="hover:text-[#5138FF] transition cursor-pointer"
                >
                  Execution Engine
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('architecture')}
                  className="hover:text-[#5138FF] transition cursor-pointer"
                >
                  System Architecture
                </button>
              </li>
            </ul>
          </div>

          {/* Workspace Links */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Workspace
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/workflows" className="hover:text-[#5138FF] transition">
                  My Workflows
                </Link>
              </li>
              <li>
                <Link to="/create-workflow" className="hover:text-[#5138FF] transition">
                  Visual Editor
                </Link>
              </li>
            </ul>
          </div>

          {/* Account Links */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Account
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-[#5138FF] transition">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-[#5138FF] transition">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 NodeFlow. Visual Workflow Orchestration Platform.</p>
          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center gap-1.5 hover:text-slate-800 transition cursor-pointer"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </footer>
  )
}
