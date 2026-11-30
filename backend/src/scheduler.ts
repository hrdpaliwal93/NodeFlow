import cron, { type ScheduledTask } from 'node-cron'
import { workflowModel, credentialModel } from './db.js'
import { executeWorkflow, type WorkflowEdge, type WorkflowNode } from './executor.js'
import { broadcastWorkflowEvent } from './broadcaster.js'

const activeCronTasks = new Map<string, ScheduledTask>()

export async function syncSingleWorkflow(workflowId: string): Promise<void> {
    const existingTask = activeCronTasks.get(workflowId)
    if (existingTask) {
        existingTask.stop()
        activeCronTasks.delete(workflowId)
    }

    try {
        const workflow = await workflowModel.findById(workflowId)
        if (!workflow) return

        const nodes = (workflow.nodes as WorkflowNode[]) ?? []
        const edges = (workflow.edges as WorkflowEdge[]) ?? []

        const scheduleNode = nodes.find(
            (n) => n.type === 'trigger' && /schedule|cron/i.test(n.data?.label ?? '')
        )
        if (!scheduleNode) return

        const config = scheduleNode.data?.config ?? {}
        const isEnabled = config['enabled'] !== 'false'
        if (!isEnabled) return

        const expression = (config['expression'] ?? '0 * * * *').trim()
        if (!cron.validate(expression)) {
            console.warn(`[Scheduler] Invalid cron expression "${expression}" for workflow ${workflowId}`)
            return
        }

        const task = cron.schedule(expression, async () => {
            console.log(`[Scheduler] Executing scheduled workflow "${workflow.title}" (${workflowId})`)
            const startTime = Date.now()

            // Broadcast execution start to any live clients on UI:
            broadcastWorkflowEvent(workflowId, {
                type: 'execution_started',
                triggeredBy: 'schedule',
                title: workflow.title,
            })

            try {
                // Fetch user credentials so scheduled node executions have access to AI, Notion, etc:
                const userCredDoc = workflow.userID
                    ? await credentialModel.findOne({ userId: workflow.userID })
                    : null
                const mergedCredentials: Record<string, string> = {}
                if (userCredDoc) {
                    if (userCredDoc.geminiApiKey) mergedCredentials.geminiApiKey = userCredDoc.geminiApiKey
                    if (userCredDoc.groqApiKey) mergedCredentials.groqApiKey = userCredDoc.groqApiKey
                    if (userCredDoc.telegramBotToken) mergedCredentials.telegramBotToken = userCredDoc.telegramBotToken
                    if (userCredDoc.telegramChatId) mergedCredentials.telegramChatId = userCredDoc.telegramChatId
                    if (userCredDoc.notionApiKey) mergedCredentials.notionApiKey = userCredDoc.notionApiKey
                    if (userCredDoc.mongoUri) mergedCredentials.mongoUri = userCredDoc.mongoUri
                }

                const result = await executeWorkflow(
                    nodes,
                    edges,
                    { trigger: 'schedule', scheduledTime: new Date().toISOString() },
                    (event) => {
                        broadcastWorkflowEvent(workflowId, event)
                    },
                    mergedCredentials
                )

                const durationMs = Date.now() - startTime
                console.log(`[Scheduler] Workflow "${workflow.title}" finished in ${durationMs}ms. Success: ${result.success}`)

                // Update workflow status in database:
                await workflowModel.findByIdAndUpdate(workflowId, {
                    lastRunAt: new Date(),
                    lastRunStatus: result.success ? 'success' : 'failed',
                    lastRunDurationMs: durationMs,
                    lastRunTrigger: 'schedule',
                }).catch(() => {})

                // Broadcast completion event to UI:
                broadcastWorkflowEvent(workflowId, {
                    type: 'done',
                    result,
                    durationMs,
                    triggeredBy: 'schedule',
                })
            } catch (err: any) {
                const durationMs = Date.now() - startTime
                console.error(`[Scheduler] Workflow "${workflow.title}" execution failed:`, err)

                await workflowModel.findByIdAndUpdate(workflowId, {
                    lastRunAt: new Date(),
                    lastRunStatus: 'failed',
                    lastRunDurationMs: durationMs,
                    lastRunTrigger: 'schedule',
                }).catch(() => {})

                broadcastWorkflowEvent(workflowId, {
                    type: 'error',
                    message: err?.message || 'Scheduled workflow execution failed',
                    durationMs,
                    triggeredBy: 'schedule',
                })
            }
        })

        activeCronTasks.set(workflowId, task)
        console.log(`[Scheduler] Scheduled workflow "${workflow.title}" (${workflowId}) with cron "${expression}"`)
    } catch (err) {
        console.error(`[Scheduler] Failed to sync cron for workflow ${workflowId}:`, err)
    }
}

export async function syncWorkflowCronJobs(): Promise<void> {
    for (const [, task] of activeCronTasks.entries()) {
        task.stop()
    }
    activeCronTasks.clear()

    try {
        const workflows = await workflowModel.find()
        for (const wf of workflows) {
            await syncSingleWorkflow(wf._id.toString())
        }
        console.log(`[Scheduler] Cron synchronization complete. Active jobs: ${activeCronTasks.size}`)
    } catch (err) {
        console.error('[Scheduler] Error during cron synchronization:', err)
    }
}

export function stopAllCronJobs(): void {
    for (const [, task] of activeCronTasks.entries()) {
        task.stop()
    }
    activeCronTasks.clear()
}
