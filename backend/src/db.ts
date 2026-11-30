import 'dotenv/config'
import crypto from 'node:crypto'

if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.randomUUID) {
    // @ts-ignore
    globalThis.crypto = crypto
}

import mongoose, { Schema } from 'mongoose'

const mongoUri = process.env.MONGO_URI
if (!mongoUri) {
    throw new Error("MONGO_URI environment variable is required")
}
mongoose.connect(mongoUri).then(() => console.log("db connected!")).catch((e) => console.error(e.message))

const workflowSchema = new mongoose.Schema({
    userID :{type:mongoose.Schema.Types.ObjectId, ref:"User"},
    title: { type: String, default: "New Workflow" },
    nodes: {type:[Schema.Types.Mixed], default:[]},
    edges: {type:[Schema.Types.Mixed], default:[]},
    lastRunAt: { type: Date },
    lastRunStatus: { type: String, enum: ["success", "failed"] },
    lastRunDurationMs: { type: Number },
    lastRunTrigger: { type: String, default: "manual" },
},{timestamps:true})


const userSchema = new mongoose.Schema({
    username: { type: String, unique:true },
    password: { type: String },
})



const nodeDefineSchema = new mongoose.Schema({
    type: { type: String, enum: ["trigger", "action", "condition"] },
    label: String,
    description: String,
    
})

const credentialSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    geminiApiKey: { type: String, default: "" },
    groqApiKey: { type: String, default: "" },
    telegramBotToken: { type: String, default: "" },
    telegramChatId: { type: String, default: "" },
    telegramUsername: { type: String, default: "" },
    notionApiKey: { type: String, default: "" },
    notionDatabaseId: { type: String, default: "" },
    mongoUri: { type: String, default: "" },
    notionConnected: { type: Boolean, default: false },
    notionWorkspaceName: { type: String, default: "" },
    notionWorkspaceIcon: { type: String, default: "" },
    notionBotId: { type: String, default: "" },
    extra: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true })


export const userModel = mongoose.model("User", userSchema)
export const nodeModel = mongoose.model("Nodes", nodeDefineSchema)
export const workflowModel = mongoose.model("workflows", workflowSchema)
export const credentialModel = mongoose.model("Credential", credentialSchema)
