import type { Response } from 'express';
import crypto from 'node:crypto';

interface ClientSubscriber {
    id: string;
    workflowId: string;
    res: Response;
}

const subscribers = new Set<ClientSubscriber>();

export function addSubscriber(workflowId: string, res: Response): () => void {
    const sub: ClientSubscriber = {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        workflowId,
        res,
    };
    subscribers.add(sub);
    return () => {
        subscribers.delete(sub);
    };
}

export function broadcastWorkflowEvent(workflowId: string, event: Record<string, unknown>): void {
    const payload = `data: ${JSON.stringify({ ...event, workflowId, timestamp: Date.now() })}\n\n`;
    for (const sub of subscribers) {
        if (sub.workflowId === workflowId || sub.workflowId === '*') {
            try {
                sub.res.write(payload);
            } catch {
                subscribers.delete(sub);
            }
        }
    }
}
