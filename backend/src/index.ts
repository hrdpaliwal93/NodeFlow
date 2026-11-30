import crypto from 'node:crypto'
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.randomUUID) {
    // @ts-ignore
    globalThis.crypto = crypto
}

import express, { type NextFunction, type Request, type Response } from 'express'
import 'dotenv/config'
import cors from 'cors'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { userModel, nodeModel , workflowModel, credentialModel} from './db.js'
import Auth from './auth.js'
import { executeWorkflow, type ExecutionProgressEvent, type WorkflowEdge, type WorkflowNode } from './executor.js'
import { syncSingleWorkflow, syncWorkflowCronJobs } from './scheduler.js'
import { addSubscriber } from './broadcaster.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const app = express()

const allowedOrigins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)

app.use(express.json())
app.use(
    cors({
        origin: (origin, callback) => {
            // Dynamically allow any origin (reflecting origin header) so frontend custom domains and Vercel work without CORS blocks
            callback(null, true)
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
)

app.get("/", (req,res)=>{
    res.send("server!!")
})

app.get("/health", (_req, res) => {
    res.json({ ok: true })
})

app.post('/signup', async (req, res) => {
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');
    if (!username || !password) {
        res.json({ message: "Username and password are required", success: false })
        return
    }
    try {
        const hashedPassword = await bcrypt.hash(password, 10)
        await userModel.create({ username, password: hashedPassword })
        res.json({ message: "signup successful", success: true })
    } catch (e: any) {
        res.json({ message: e.message, success: false })
    }

})


app.post('/login', async (req, res) => {
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');
    if (!username || !password) {
        res.json({ message: "Username and password are required", success: false })
        return
    }
    try {
        const user = await userModel.findOne({ username })
        if (!user || !user.password) {
            res.json({ message: "Invalid username or password", success: false })
            return
        }

        const isHashed = user.password.startsWith('$2')
        const passwordValid = isHashed
            ? await bcrypt.compare(password, user.password)
            : user.password === password

        if (!passwordValid) {
            res.json({ message: "Invalid username or password", success: false })
            return
        }

        if (!isHashed) {
            user.password = await bcrypt.hash(password, 10)
            await user.save()
        }

        const token = jwt.sign({ id: user._id.toString() }, `${process.env.jwt_secret}`)
        res.json({ message: "login successful", token: token, username: user.username, success: true})
    } catch (e: any) {
        res.json({ message: e.message, success: false })
    }
})



app.get('/nodes', async (req,res)=>{
    try{
        const nodes = await nodeModel.find();
        if(!nodes){
            res.json({message:"error in getting all nodes", success:false})
            return
        }

        // Deduplicate by label to prevent duplicate entries if any exist in DB
        const uniqueNodesMap = new Map();
        for (const node of (nodes || [])) {
            if (node.label && !uniqueNodesMap.has(node.label)) {
                uniqueNodesMap.set(node.label, node);
            }
        }
        const nodelist = Array.from(uniqueNodesMap.values());

        res.json({message:"all nodes", success:true, nodelist})
    }catch(e:any){
        console.error(e.message)
        res.status(500).json({message:e.message, success:false})
    }
})

app.get('/workflows',Auth,  async (req,res)=>{
    const userID = req.id as string;
    try{
        const workflows = await workflowModel.find({userID:userID})
        if(!workflows){
            res.json({message:"not found any workflows", success:false});return 
        }
        res.json({message:"all workflows", success:true, workflows:workflows})
    }catch(e:any){
        console.error(e.message)
        res.status(500).json({message:e.message, success:false})
    }
})

app.get('/workflows/:id', Auth, async (req,res)=>{
    const userID = req.id as string;
    const workflowId = String(req.params.id ?? '');
    if (!mongoose.isValidObjectId(workflowId)) {
        res.status(404).json({message:"workflow not found", success:false})
        return
    }
    try{
        const workflow = await workflowModel.findOne({ _id: workflowId, userID })
        if(!workflow){
            res.status(404).json({message:"workflow not found or unauthorized", success:false})
            return
        }
        res.json({message:"workflow fetched", success:true, workflow})
    }catch(e:any){
        console.error(e.message)
        res.status(500).json({message:e.message, success:false})
    }
})


app.post('/workflows', Auth, async (req,res)=>{
    const userID = req.id as string
    const workflow = req.body
    try{
        const w = await workflowModel.create({
            userID,
            title: workflow.title || "New Workflow",
            nodes: workflow.nodes ?? [],
            edges: workflow.edges ?? []
        })
        syncSingleWorkflow(w._id.toString()).catch(() => {})
        res.json({message:"workflow saved !", success:true, workflow:w})

    }catch(e:any){
        console.error(e.message)
        res.status(500).json({message:e.message, success:false})
    }
})

app.put('/workflows/:id', Auth, async (req,res)=>{
    const userID = req.id as string
    const workflowId = String(req.params.id ?? '')
    if (!mongoose.isValidObjectId(workflowId)) {
        res.status(404).json({message:"workflow not found", success:false})
        return
    }
    const workflow = req.body
    try{
        const updated = await workflowModel.findOneAndUpdate(
            { _id: workflowId, userID },
            {
                title: workflow.title || "New Workflow",
                nodes: workflow.nodes ?? [],
                edges: workflow.edges ?? []
            },
            { new: true }
        )
        if(!updated){
            res.status(404).json({message:"workflow not found or unauthorized", success:false})
            return
        }
        syncSingleWorkflow(workflowId).catch(() => {})
        res.json({message:"workflow updated !", success:true, workflow:updated})
    }catch(e:any){
        console.error(e.message)
        res.status(500).json({message:e.message, success:false})
    }
})

app.delete('/workflows/:id', Auth, async (req,res)=>{
    const userID = req.id as string
    const workflowId = String(req.params.id ?? '')
    if (!mongoose.isValidObjectId(workflowId)) {
        res.status(404).json({message:"workflow not found", success:false})
        return
    }
    try{
        const deleted = await workflowModel.findOneAndDelete({ _id: workflowId, userID })
        if(!deleted){
            res.status(404).json({message:"workflow not found or unauthorized", success:false})
            return
        }
        syncSingleWorkflow(workflowId).catch(() => {})
        res.json({message:"workflow deleted !", success:true})
    }catch(e:any){
        console.error(e.message)
        res.status(500).json({message:e.message, success:false})
    }
})

// --- User Credentials Endpoints ---

app.get('/credentials', Auth, async (req: Request, res: Response) => {
    const userId = req.id as string
    try {
        let cred = await credentialModel.findOne({ userId })
        if (!cred) {
            cred = await credentialModel.create({ userId })
        }
        res.json({
            success: true,
            credentials: {
                geminiApiKey: cred.geminiApiKey || "",
                groqApiKey: cred.groqApiKey || "",
                telegramBotToken: cred.telegramBotToken || "",
                telegramChatId: cred.telegramChatId || "",
                telegramUsername: cred.telegramUsername || "",
                notionApiKey: cred.notionApiKey || "",
                notionDatabaseId: cred.notionDatabaseId || "",
                mongoUri: cred.mongoUri || "",
                notionConnected: Boolean(cred.notionConnected || cred.notionApiKey),
                notionWorkspaceName: cred.notionWorkspaceName || "",
                notionWorkspaceIcon: cred.notionWorkspaceIcon || "",
            }
        })
    } catch (e: any) {
        console.error("GET /credentials error:", e.message)
        res.status(500).json({ success: false, message: e.message })
    }
})

app.put('/credentials', Auth, async (req: Request, res: Response) => {
    const userId = req.id as string
    const {
        geminiApiKey,
        groqApiKey,
        telegramBotToken,
        telegramChatId,
        telegramUsername,
        notionApiKey,
        notionDatabaseId,
        mongoUri,
    } = req.body ?? {}

    try {
        const updateData: Record<string, any> = {}
        if (geminiApiKey !== undefined) updateData.geminiApiKey = String(geminiApiKey).trim()
        if (groqApiKey !== undefined) updateData.groqApiKey = String(groqApiKey).trim()
        if (telegramBotToken !== undefined) updateData.telegramBotToken = String(telegramBotToken).trim()
        if (telegramChatId !== undefined) updateData.telegramChatId = String(telegramChatId).trim()
        if (telegramUsername !== undefined) updateData.telegramUsername = String(telegramUsername).trim()
        if (notionApiKey !== undefined) {
            updateData.notionApiKey = String(notionApiKey).trim()
            updateData.notionConnected = Boolean(updateData.notionApiKey)
        }
        if (notionDatabaseId !== undefined) updateData.notionDatabaseId = String(notionDatabaseId).trim()
        if (mongoUri !== undefined) updateData.mongoUri = String(mongoUri).trim()

        const cred = await credentialModel.findOneAndUpdate(
            { userId },
            { $set: updateData },
            { new: true, upsert: true }
        )

        res.json({
            success: true,
            message: "Credentials updated successfully",
            credentials: {
                geminiApiKey: cred.geminiApiKey || "",
                groqApiKey: cred.groqApiKey || "",
                telegramBotToken: cred.telegramBotToken || "",
                telegramChatId: cred.telegramChatId || "",
                telegramUsername: cred.telegramUsername || "",
                notionApiKey: cred.notionApiKey || "",
                notionDatabaseId: cred.notionDatabaseId || "",
                mongoUri: cred.mongoUri || "",
                notionConnected: Boolean(cred.notionConnected || cred.notionApiKey),
                notionWorkspaceName: cred.notionWorkspaceName || "",
                notionWorkspaceIcon: cred.notionWorkspaceIcon || "",
            }
        })
    } catch (e: any) {
        console.error("PUT /credentials error:", e.message)
        res.status(500).json({ success: false, message: e.message })
    }
})

app.delete('/credentials/notion', Auth, async (req: Request, res: Response) => {
    const userId = req.id as string
    try {
        await credentialModel.findOneAndUpdate(
            { userId },
            {
                $set: {
                    notionApiKey: "",
                    notionConnected: false,
                    notionWorkspaceName: "",
                    notionWorkspaceIcon: "",
                    notionBotId: "",
                }
            }
        )
        res.json({ success: true, message: "Notion disconnected successfully" })
    } catch (e: any) {
        console.error("DELETE /credentials/notion error:", e.message)
        res.status(500).json({ success: false, message: e.message })
    }
})

// --- Notion OAuth Endpoints ---

app.get('/auth/notion/status', (_req: Request, res: Response) => {
    const configured = Boolean(process.env.NOTION_CLIENT_ID && process.env.NOTION_CLIENT_SECRET)
    res.json({
        success: true,
        oauthConfigured: configured,
    })
})

app.get('/auth/notion', (req: Request, res: Response) => {
    const clientId = process.env.NOTION_CLIENT_ID
    const clientSecret = process.env.NOTION_CLIENT_SECRET
    if (!clientId || !clientSecret) {
        res.status(400).send(`
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 40px auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
                <h3 style="color: #0f172a;">Notion OAuth Setup Required</h3>
                <p style="color: #475569; font-size: 14px; line-height: 1.5;">To enable one-click Notion workspace connection, please add <code>NOTION_CLIENT_ID</code> and <code>NOTION_CLIENT_SECRET</code> to your <code>backend/.env</code> file.</p>
                <p style="color: #475569; font-size: 14px; line-height: 1.5;">1. Go to <a href="https://www.notion.so/my-integrations" target="_blank" style="color: #2563eb;">Notion Developers &gt; My Integrations</a><br>2. Create a Public Integration<br>3. Set Redirect URI to <code>${req.protocol}://${req.get('host')}/auth/notion/callback</code></p>
                <p style="color: #64748b; font-size: 12px;">In the meantime, users can still enter an integration token or PAT directly in the Notion credentials form.</p>
            </div>
        `)
        return
    }

    const token = String(req.query.token || req.query.state || '').trim()
    if (!token) {
        res.status(401).send("Authentication required to connect Notion.")
        return
    }

    const redirectUri = process.env.NOTION_REDIRECT_URI || `${req.protocol}://${req.get('host')}/auth/notion/callback`
    const notionAuthUrl = `https://api.notion.com/v1/oauth/authorize?client_id=${clientId}&response_type=code&owner=user&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(token)}`
    res.redirect(notionAuthUrl)
})

app.get('/auth/notion/callback', async (req: Request, res: Response) => {
    const code = String(req.query.code ?? '')
    const state = String(req.query.state ?? '')
    const error = req.query.error

    const frontendUrl = ((process.env.FRONTEND_URL ?? 'http://localhost:5173').split(',')[0] || 'http://localhost:5173').trim()

    if (error) {
        res.status(400).send(`
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 40px;">
                <h3>Notion Connection Cancelled</h3>
                <p>${error}</p>
                <script>setTimeout(() => { if (window.opener) window.close(); else window.location.href = "${frontendUrl}/create-workflow"; }, 2500);</script>
            </div>
        `)
        return
    }

    if (!code || !state) {
        res.status(400).send("Invalid authorization callback parameters.")
        return
    }

    let userId = ''
    try {
        const decoded = jwt.verify(state, `${process.env.jwt_secret}`) as { id?: string }
        if (decoded?.id) {
            userId = decoded.id
        }
    } catch {
        if (mongoose.isValidObjectId(state)) {
            userId = state
        }
    }

    if (!userId) {
        res.status(401).send("Invalid or expired session state.")
        return
    }

    try {
        const clientId = (process.env.NOTION_CLIENT_ID ?? '').trim()
        const clientSecret = (process.env.NOTION_CLIENT_SECRET ?? '').trim()
        const redirectUri = (process.env.NOTION_REDIRECT_URI || `${req.protocol}://${req.get('host')}/auth/notion/callback`).trim()

        if (clientId && clientSecret && clientId === clientSecret) {
            console.warn("⚠️ Warning: NOTION_CLIENT_ID and NOTION_CLIENT_SECRET are identical in backend/.env! The Client Secret must be the secret from the OAuth section in the Notion Developer Portal (typically secret_...), not the Client ID.")
        }

        const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
        const tokenRes = await fetch("https://api.notion.com/v1/oauth/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Basic ${basicAuth}`,
            },
            body: JSON.stringify({
                grant_type: "authorization_code",
                code,
                redirect_uri: redirectUri,
            }),
        })

        const tokenData = await tokenRes.json() as {
            access_token?: string;
            workspace_name?: string;
            workspace_icon?: string;
            bot_id?: string;
            error?: string;
            error_description?: string;
        }

        if (!tokenRes.ok || !tokenData.access_token) {
            console.error("Notion OAuth token response:", tokenData)
            throw new Error(tokenData.error_description || tokenData.error || `Notion token exchange failed with status ${tokenRes.status}`)
        }

        await credentialModel.findOneAndUpdate(
            { userId },
            {
                $set: {
                    notionApiKey: tokenData.access_token,
                    notionConnected: true,
                    notionWorkspaceName: tokenData.workspace_name || "Connected Workspace",
                    notionWorkspaceIcon: tokenData.workspace_icon || "",
                    notionBotId: tokenData.bot_id || "",
                }
            },
            { upsert: true }
        )

        res.send(`
            <!DOCTYPE html>
            <html>
            <head><title>Notion Connected</title></head>
            <body style="font-family: Arial, sans-serif; text-align: center; padding: 40px;">
                <h2 style="color: #10b981;">✓ Notion Connected Successfully!</h2>
                <p>Workspace: <strong>${tokenData.workspace_name || "Notion"}</strong></p>
                <p style="color: #64748b;">This window will close automatically...</p>
                <script>
                    if (window.opener) {
                        try {
                            window.opener.postMessage({ type: "NOTION_AUTH_SUCCESS", workspace: "${tokenData.workspace_name || ''}" }, "*");
                        } catch(e) {}
                        setTimeout(() => window.close(), 1200);
                    } else {
                        setTimeout(() => { window.location.href = "${frontendUrl}/create-workflow?notion=connected"; }, 1500);
                    }
                </script>
            </body>
            </html>
        `)
    } catch (err: any) {
        console.error("Notion OAuth token exchange error:", err)
        res.status(500).send(`
            <h3>Failed to complete Notion connection</h3>
            <p>${err.message || 'Unknown error'}</p>
        `)
    }
})

app.get('/telegram/connect-code', Auth, async (req: Request, res: Response) => {
    try {
        const userId = req.id as string
        const token = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim()
        if (!token) {
            res.status(500).json({ success: false, message: "System TELEGRAM_BOT_TOKEN is not configured in backend .env." })
            return
        }

        const botInfoRes = await fetch(`https://api.telegram.org/bot${token}/getMe`)
        const botInfo = await botInfoRes.json() as any
        const botUsername = botInfo?.result?.username || "HardikPaliwalBot"

        // Unique deterministic 6-character token per user account (e.g. NF_9A8F2C)
        const codeSuffix = userId.slice(-6).toUpperCase()
        const connectCode = `NF_${codeSuffix}`
        const deepLink = `https://t.me/${botUsername}?start=${connectCode}`

        res.json({
            success: true,
            botUsername,
            connectCode,
            deepLink,
        })
    } catch (err: any) {
        console.error("GET /telegram/connect-code error:", err.message)
        res.status(500).json({ success: false, message: err.message })
    }
})

app.get('/telegram/updates', async (req: Request, res: Response) => {
    try {
        const token = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim()
        if (!token) {
            res.status(500).json({ success: false, message: "System TELEGRAM_BOT_TOKEN is not configured in backend .env." })
            return
        }

        const targetCode = ((req.query.code as string) ?? "").trim().toUpperCase()

        const botInfoRes = await fetch(`https://api.telegram.org/bot${token}/getMe`)
        const botInfo = await botInfoRes.json() as any
        const botUsername = botInfo?.result?.username || "HardikPaliwalBot"

        const updatesRes = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=50`)
        const updatesData = await updatesRes.json() as any

        let matchedChat: { chatId: string; username?: string; name: string; lastMessage?: string } | null = null
        const chatsMap = new Map<string, { chatId: string; username?: string; name: string; lastMessage?: string; date?: number }>()

        if (updatesData.ok && Array.isArray(updatesData.result)) {
            // Iterate newest to oldest
            for (let i = updatesData.result.length - 1; i >= 0; i--) {
                const item = updatesData.result[i]
                const msg = item.message || item.channel_post || item.edited_message
                if (msg && msg.chat) {
                    const id = String(msg.chat.id)
                    const name = [msg.chat.first_name, msg.chat.last_name].filter(Boolean).join(" ") || msg.chat.title || "User"
                    const text = msg.text || ""

                    if (!chatsMap.has(id)) {
                        chatsMap.set(id, {
                            chatId: id,
                            username: msg.chat.username,
                            name,
                            lastMessage: text,
                            date: msg.date,
                        })
                    }

                    // Deterministic match against this user's unique deep-link token
                    if (targetCode && text.toUpperCase().includes(targetCode) && !matchedChat) {
                        matchedChat = {
                            chatId: id,
                            username: msg.chat.username,
                            name,
                            lastMessage: text,
                        }
                    }
                }
            }
        }

        // If newly matched via deep link, send an instant verification ping to their phone!
        if (matchedChat) {
            fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: matchedChat.chatId,
                    text: `🎉 Verified! Your Telegram account (${matchedChat.name}) is now securely paired with NodeFlow Workflow Orchestrator.\n\nYou will receive automated alerts and workflow notifications here.`,
                }),
            }).catch(() => {})
        }

        res.json({
            success: true,
            botUsername,
            botLink: `https://t.me/${botUsername}`,
            matchedChat,
            chats: Array.from(chatsMap.values()),
        })
    } catch (err: any) {
        console.error("GET /telegram/updates error:", err.message)
        res.status(500).json({ success: false, message: err.message })
    }
})

app.post('/telegram/test', async (req: Request, res: Response) => {
    try {
        const { chatId, message } = req.body ?? {}
        const token = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim()
        if (!token) {
            res.status(500).json({ success: false, message: "System TELEGRAM_BOT_TOKEN is not configured in backend .env." })
            return
        }
        if (!chatId) {
            res.status(400).json({ success: false, message: "Please provide a valid Telegram Chat ID." })
            return
        }

        const telegramUrl = `https://api.telegram.org/bot${token}/sendMessage`
        const textToSend = message || "🔔 Test notification from NodeFlow Workflow Orchestrator!\n\nYour Telegram Bot connection is live and working perfectly."
        
        const testRes = await fetch(telegramUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                chat_id: String(chatId).trim(),
                text: textToSend,
            }),
        })

        const data = await testRes.json() as any
        if (!data.ok) {
            res.status(400).json({ success: false, message: data.description || "Telegram notification failed." })
            return
        }

        res.json({ success: true, message: "Test notification sent successfully to your Telegram!", data: data.result })
    } catch (err: any) {
        console.error("POST /telegram/test error:", err.message)
        res.status(500).json({ success: false, message: err.message })
    }
})

app.get('/workflows/:id/live', (req, res) => {
    const workflowId = String(req.params.id ?? '')
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders?.()

    res.write(`data: ${JSON.stringify({ type: 'connected', workflowId, timestamp: Date.now() })}\n\n`)

    const unsubscribe = addSubscriber(workflowId, res)

    req.on('close', () => {
        unsubscribe()
    })
})

app.post('/workflows/execute', Auth, async (req,res)=>{
    const { nodes, edges, input, credentials } = req.body as {
        nodes?: WorkflowNode[];
        edges?: WorkflowEdge[];
        input?: unknown;
        credentials?: Record<string, string>;
    }

    let userCredentials: Record<string, string> = {}
    if (req.id) {
        try {
            const userCred = await credentialModel.findOne({ userId: req.id })
            if (userCred) {
                userCredentials = {
                    geminiApiKey: userCred.geminiApiKey || "",
                    groqApiKey: userCred.groqApiKey || "",
                    telegramBotToken: userCred.telegramBotToken || "",
                    telegramChatId: userCred.telegramChatId || "",
                    notionApiKey: userCred.notionApiKey || "",
                    notionDatabaseId: userCred.notionDatabaseId || "",
                    mongoUri: userCred.mongoUri || "",
                }
            }
        } catch (err) {
            console.error("Failed to load user credentials for execution:", err)
        }
    }
    const mergedCredentials = {
        ...userCredentials,
        ...(credentials ?? {}),
    }

    const wantsStream =
        req.query.stream === '1' ||
        req.headers.accept?.includes('text/event-stream')

    if (wantsStream) {
        res.setHeader('Content-Type', 'text/event-stream')
        res.setHeader('Cache-Control', 'no-cache')
        res.setHeader('Connection', 'keep-alive')
        res.setHeader('X-Accel-Buffering', 'no')
        res.flushHeaders?.()

        const sendEvent = (event: ExecutionProgressEvent | { type: 'error'; message: string }) => {
            res.write(`data: ${JSON.stringify(event)}\n\n`)
        }

        try {
            await executeWorkflow(nodes ?? [], edges ?? [], input ?? null, sendEvent, mergedCredentials)
        } catch (e: any) {
            sendEvent({ type: 'error', message: e.message || 'Execution failed' })
        } finally {
            res.end()
        }
        return
    }

    try{
        const result = await executeWorkflow(nodes ?? [], edges ?? [], input ?? null, undefined, mergedCredentials)
        res.json({ success: result.success, result })
    }catch(e:any){
        console.error(e.message)
        res.status(400).json({message:e.message, success:false})
    }
})

app.post('/workflows/:id/execute', Auth, async (req,res)=>{
    const userID = req.id as string
    const workflowId = String(req.params.id ?? '')
    if (!mongoose.isValidObjectId(workflowId)) {
        res.status(404).json({message:"workflow not found", success:false})
        return
    }
    try{
        const workflow = await workflowModel.findOne({ _id: workflowId, userID })
        if(!workflow){
            res.status(404).json({message:"workflow not found or unauthorized", success:false})
            return
        }

        let userCredentials: Record<string, string> = {}
        const userCred = await credentialModel.findOne({ userId: userID })
        if (userCred) {
            userCredentials = {
                geminiApiKey: userCred.geminiApiKey || "",
                groqApiKey: userCred.groqApiKey || "",
                telegramBotToken: userCred.telegramBotToken || "",
                notionApiKey: userCred.notionApiKey || "",
                notionDatabaseId: userCred.notionDatabaseId || "",
                mongoUri: userCred.mongoUri || "",
            }
        }
        const mergedCredentials = {
            ...userCredentials,
            ...(req.body?.credentials ?? {}),
        }

        const result = await executeWorkflow(
            (workflow.nodes as WorkflowNode[]) ?? [],
            (workflow.edges as WorkflowEdge[]) ?? [],
            req.body?.input ?? null,
            undefined,
            mergedCredentials
        )
        res.json({ success: result.success, result })
    }catch(e:any){
        console.error(e.message)
        res.status(400).json({message:e.message, success:false})
    }
})

const PORT = Number(process.env.PORT) || 8000
app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`)
    syncWorkflowCronJobs().catch((err) => {
        console.error('Failed to initialize workflow cron jobs:', err)
    })
})
