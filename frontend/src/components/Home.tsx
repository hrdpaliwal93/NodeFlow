import { useEffect, useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Plus,
  Trash2,
  ExternalLink,
  Workflow,
  Search,
  ArrowUpDown,
  Calendar,
  Layers,
  GitBranch,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { API_BASE, useWorkflowstore } from '@/store'
import { Button } from './ui/button'

interface SavedWorkflow {
  _id: string
  title: string
  nodes?: unknown[]
  edges?: unknown[]
  updatedAt?: string
  createdAt?: string
  lastRunAt?: string
  lastRunStatus?: 'success' | 'failed'
  lastRunDurationMs?: number
  lastRunTrigger?: 'manual' | 'schedule'
}

function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } }; message?: string }
  return e?.response?.data?.message || e?.message || fallback
}

export default function Home() {
  const navigate = useNavigate()
  const token = useWorkflowstore((state) => state.token)
  const username = useWorkflowstore((state) => state.username)
  const logout = useWorkflowstore((state) => state.logout)
  const clearcanvas = useWorkflowstore((state) => state.clearcanvas)
  const deleteWorkflow = useWorkflowstore((state) => state.deleteWorkflow)

  const [workflows, setWorkflows] = useState<SavedWorkflow[]>([])
  const [loading, setLoading] = useState(Boolean(token))
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated')

  useEffect(() => {
    if (!token) return
    let cancelled = false

    axios
      .get(`${API_BASE}/workflows`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (cancelled) return
        if (res.data?.success) {
          setWorkflows(Array.isArray(res.data.workflows) ? res.data.workflows : [])
          setError(null)
        } else {
          setError(res.data?.message || 'Failed to load workflows')
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const e = err as { response?: { status?: number } }
        if (e?.response?.status === 401) {
          logout()
          setError('Session expired. Please log in again.')
        } else {
          setError(getErrorMessage(err, 'Failed to load workflows'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, logout])

  const handleCreateNew = () => {
    clearcanvas()
    navigate('/create-workflow')
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm('Are you sure you want to delete this workflow?')) return
    setDeletingId(id)
    setError(null)
    try {
      await deleteWorkflow(id)
      setWorkflows((prev) => prev.filter((wf) => wf._id !== id))
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete workflow'))
    } finally {
      setDeletingId(null)
    }
  }

  const filteredWorkflows = useMemo(() => {
    return workflows
      .filter((wf) => {
        const title = (wf.title || 'Untitled Workflow').toLowerCase()
        return title.includes(searchQuery.toLowerCase().trim())
      })
      .sort((a, b) => {
        if (sortBy === 'name') {
          return (a.title || '').localeCompare(b.title || '')
        }
        const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime()
        const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime()
        return dateB - dateA
      })
  }, [workflows, searchQuery, sortBy])

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#F8FAFC] px-6 py-10">
      <div className="mx-auto max-w-6xl">
        {/* Workspace Introduction Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold text-[#171725] tracking-tight">
                Your workspace
              </h1>
              {token && username && (
                <span className="rounded-full bg-[#EEF0FF] border border-[#5138FF]/20 px-2.5 py-0.5 text-xs font-semibold text-[#5138FF]">
                  {username}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600 font-normal">
              Manage, inspect, and execute your visual automated workflows.
            </p>
          </div>

          <Button
            onClick={handleCreateNew}
            className="bg-[#5138FF] hover:bg-[#432DE0] text-white shadow-sm shadow-[#5138FF]/25 font-semibold text-sm px-5 py-2.5 rounded-xl gap-2 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create Workflow</span>
          </Button>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Not Logged In State */}
        {!token ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm max-w-xl mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#5138FF]">
              <Workflow className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#171725]">
              Sign in to view your saved workflows
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Your workflow graphs and isolated credentials are bound securely to your account profile.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login"
                className="rounded-xl bg-[#5138FF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#432DE0] transition"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                Create Account
              </Link>
              <Button variant="outline" onClick={handleCreateNew} className="rounded-xl">
                Open Editor
              </Button>
            </div>
          </div>
        ) : loading ? (
          <div className="mt-12 text-center text-sm text-slate-500 py-12">
            <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#5138FF] border-t-transparent" />
            <p className="mt-2 font-medium">Loading saved workflows...</p>
          </div>
        ) : (
          <>
            {/* Workspace Controls (Search, Sort, Count) */}
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search workflows by title..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs shadow-xs focus:border-[#5138FF] focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                <span className="text-xs text-slate-500 font-medium">
                  {filteredWorkflows.length} {filteredWorkflows.length === 1 ? 'workflow' : 'workflows'}
                </span>

                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs shadow-xs focus:outline-hidden cursor-pointer"
                  >
                    <option value="updated">Recently Updated</option>
                    <option value="name">Workflow Name</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Empty State */}
            {filteredWorkflows.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <Workflow className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {searchQuery ? 'No matching workflows found' : 'Start with your first workflow'}
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {searchQuery
                    ? `No workflows match "${searchQuery}". Clear your search query to view all workflows.`
                    : 'Connect triggers, AI models, and APIs into an automated executable pipeline.'}
                </p>
                {!searchQuery && (
                  <Button
                    onClick={handleCreateNew}
                    className="mt-5 bg-[#5138FF] hover:bg-[#432DE0] text-white rounded-xl text-xs font-semibold px-4 py-2 cursor-pointer"
                  >
                    Create First Workflow
                  </Button>
                )}
              </div>
            ) : (
              /* Workflow Cards Grid */
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredWorkflows.map((wf) => {
                  const nodeCount = wf.nodes?.length ?? 0
                  const edgeCount = wf.edges?.length ?? 0
                  return (
                    <div
                      key={wf._id}
                      onClick={() => navigate(`/create-workflow?id=${wf._id}`)}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#5138FF]/40 hover:shadow-md cursor-pointer"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-slate-900 group-hover:text-[#5138FF] transition truncate">
                            {wf.title || 'Untitled Workflow'}
                          </h3>
                        </div>

                        {/* Node & Edge metadata badges */}
                        <div className="mt-3 flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            <Layers className="h-3 w-3 text-slate-500" />
                            {nodeCount} {nodeCount === 1 ? 'node' : 'nodes'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            <GitBranch className="h-3 w-3 text-slate-500" />
                            {edgeCount} {edgeCount === 1 ? 'edge' : 'edges'}
                          </span>
                        </div>

                        {/* Timestamp */}
                        {wf.updatedAt && (
                          <div className="mt-3 flex items-center gap-1 text-[11px] text-slate-400">
                            <Calendar className="h-3 w-3" />
                            <span>Updated {new Date(wf.updatedAt).toLocaleDateString()}</span>
                          </div>
                        )}

                        {/* Last Run Status (Scheduled or Manual) */}
                        {wf.lastRunAt && (
                          <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                wf.lastRunStatus === 'success'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                              }`}
                            >
                              {wf.lastRunStatus === 'success' ? (
                                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <XCircle className="h-3 w-3 text-rose-600" />
                              )}
                              <span>
                                {wf.lastRunTrigger === 'schedule' ? 'Scheduled run' : 'Ran'}{' '}
                                {new Date(wf.lastRunAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </span>
                            {wf.lastRunDurationMs !== undefined && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400">
                                <Clock className="h-2.5 w-2.5" />
                                {(wf.lastRunDurationMs / 1000).toFixed(1)}s
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5138FF] group-hover:underline">
                          <span>Open in Editor</span>
                          <ExternalLink className="h-3 w-3" />
                        </span>

                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === wf._id}
                          onClick={(e) => handleDelete(wf._id, e)}
                          className="h-7 px-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg text-xs"
                          title="Delete workflow"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
