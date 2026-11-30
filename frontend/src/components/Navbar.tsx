import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useWorkflowstore } from '@/store'
import { Button } from './ui/button'
import { Workflow, ArrowRight, Layers, LogOut, User } from 'lucide-react'

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const token = useWorkflowstore((state) => state.token)
  const username = useWorkflowstore((state) => state.username)
  const logout = useWorkflowstore((state) => state.logout)

  const isLandingPage = location.pathname === '/'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const scrollToSection = (id: string) => {
    if (!isLandingPage) {
      navigate(`/#${id}`)
      return
    }
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-all">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5138FF] text-white shadow-sm shadow-[#5138FF]/30 transition group-hover:scale-105 group-hover:bg-[#432DE0]">
            <svg
              className="h-5 w-5"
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
          <div className="flex flex-col">
            <span className="font-heading text-lg font-extrabold tracking-tight text-[#171725]">
              Node<span className="text-[#5138FF]">Flow</span>
            </span>
          </div>
        </Link>

        {/* Center Navigation Links (Story Sections) */}
        <div className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => scrollToSection('problem')}
            className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            The Problem
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('solution')}
            className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            Visual Solution
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('capabilities')}
            className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            Capabilities
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            Execution Engine
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('architecture')}
            className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            Architecture
          </button>
        </div>

        {/* Right Section: Workspace & Auth Controls */}
        <div className="flex items-center gap-2.5">
          {token ? (
            <>
              <Link
                to="/workflows"
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  location.pathname === '/workflows'
                    ? 'bg-[#EEF0FF] text-[#5138FF] font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Layers className="h-4 w-4" />
                <span>Workflows</span>
              </Link>
              <Link
                to="/create-workflow"
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  location.pathname === '/create-workflow'
                    ? 'bg-[#5138FF] text-white shadow-sm shadow-[#5138FF]/25'
                    : 'bg-[#5138FF] text-white hover:bg-[#432DE0] shadow-sm shadow-[#5138FF]/20'
                }`}
              >
                <Workflow className="h-4 w-4" />
                <span>Editor</span>
              </Link>

              <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-3">
                {username && (
                  <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    <User className="h-3 w-3 text-slate-500" />
                    <span>{username}</span>
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="h-8 px-2 text-slate-500 hover:text-red-600 hover:bg-red-50"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/create-workflow"
                className="hidden sm:inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                Try Editor
              </Link>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5138FF] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#5138FF]/25 transition hover:bg-[#432DE0]"
              >
                <span>Get Started</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
