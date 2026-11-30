import type { Edge } from '@xyflow/react';
import type { Nodedefine } from './node-definitions';

export interface InvolvedNodeInfo {
  label: string;
  role: string;
  type: 'trigger' | 'ordinary' | 'condition';
  configSummary?: string;
}

export interface WorkflowTemplate {
  id: string;
  title: string;
  category: string;
  badge: string;
  description: string;
  demonstrationHook: string; // The user's "Suppose you..." scenario
  expectedOutput: string;
  involvedNodes: InvolvedNodeInfo[];
  nodes: Nodedefine[];
  edges: Edge[];
}

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: 'daily-news-briefing',
    title: 'Daily News Briefing',
    category: 'News & Digest',
    badge: 'Automated Briefing',
    description:
      'Gathers live global developments every morning, synthesizes an executive summary via Gemini AI, and dispatches a curated digest email.',
    demonstrationHook:
      'Suppose you want to know what\'s happening in the world every morning, but don\'t want to read 20 different articles.',
    expectedOutput:
      'An executive morning briefing email summarizing the top 5 global headlines, market updates, and key takeaways.',
    involvedNodes: [
      {
        label: 'Schedule Trigger',
        role: 'Triggers daily at 8:00 AM',
        type: 'trigger',
        configSummary: 'Cron: 0 8 * * * (Every morning)',
      },
      {
        label: 'Web Search',
        role: 'Queries live world news & tech breakthroughs',
        type: 'ordinary',
        configSummary: 'Tavily Search: Top world news today',
      },
      {
        label: 'AI Chatbot',
        role: 'Synthesizes articles into a 3-minute executive brief',
        type: 'ordinary',
        configSummary: 'Gemini 2.5 Flash: Literature & News Synthesizer',
      },
      {
        label: 'If / Else',
        role: 'Verifies that briefing content was generated',
        type: 'condition',
        configSummary: 'Condition: Content is not empty',
      },
      {
        label: 'Send Email',
        role: 'Delivers formatted morning brief to subscriber email',
        type: 'ordinary',
        configSummary: 'Recipient: subscriber@example.com',
      },
    ],
    nodes: [
      {
        id: 'trigger-news',
        type: 'trigger',
        position: { x: 60, y: 180 },
        data: {
          label: 'Schedule Trigger',
          config: {
            expression: '0 8 * * *',
            enabled: 'true',
            description: 'Runs daily at 8:00 AM',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'search-news',
        type: 'ordinary',
        position: { x: 360, y: 180 },
        data: {
          label: 'Web Search',
          config: {
            query: 'Top world news, tech breakthroughs, and market updates today',
            searchDepth: 'basic',
            maxResults: '5',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'ai-news',
        type: 'ordinary',
        position: { x: 660, y: 180 },
        data: {
          label: 'AI Chatbot',
          config: {
            provider: 'gemini',
            model: 'gemini-2.5-flash',
            temperature: '0.5',
            prompt:
              'You are an executive morning briefing editor.\nSynthesize these news stories into an executive 3-minute morning digest:\n{{prev}}\n\nStructure:\n1. Top 3 Headline Summaries\n2. Key Business & Tech Takeaways\n3. One-sentence Quote/Insight of the Day.\n\nKeep it concise and professional.',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'cond-news',
        type: 'condition',
        position: { x: 960, y: 180 },
        data: {
          label: 'If / Else',
          config: {
            field: '{{prev}}',
            operator: 'is_not_empty',
            value: '',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'email-news',
        type: 'ordinary',
        position: { x: 1260, y: 180 },
        data: {
          label: 'Send Email',
          config: {
            to: 'subscriber@example.com',
            subject: 'Your Daily Morning News Briefing ☕',
            message:
              'Good Morning!\n\nHere is your curated executive news briefing for today:\n\n{{prev}}\n\nHave a productive day ahead!',
          },
          execution: { status: 'idle' },
        },
      },
    ],
    edges: [
      { id: 'e-news-1', source: 'trigger-news', target: 'search-news', animated: true },
      { id: 'e-news-2', source: 'search-news', target: 'ai-news', animated: true },
      { id: 'e-news-3', source: 'ai-news', target: 'cond-news', animated: true },
      { id: 'e-news-4', source: 'cond-news', target: 'email-news', animated: true },
    ],
  },

  {
    id: 'price-drop-monitor',
    title: 'Price Drop / Product Monitor',
    category: 'E-Commerce & Monitoring',
    badge: 'Price Alert',
    description:
      'Periodically tracks product pricing via HTTP API endpoints and immediately sends an alert email when the price drops below your target budget.',
    demonstrationHook:
      'Suppose you want to buy a laptop but are waiting for its price to decrease below your target budget.',
    expectedOutput:
      'An instant price-drop alert notification email when the tracked price crosses below your threshold.',
    involvedNodes: [
      {
        label: 'Schedule Trigger',
        role: 'Polls product price every 6 hours',
        type: 'trigger',
        configSummary: 'Cron: 0 */6 * * * (Every 6 hours)',
      },
      {
        label: 'HTTP Request',
        role: 'Queries product price data from API',
        type: 'ordinary',
        configSummary: 'GET https://dummyjson.com/products/1',
      },
      {
        label: 'If / Else',
        role: 'Checks if price is strictly below target threshold',
        type: 'condition',
        configSummary: 'Condition: price < 600',
      },
      {
        label: 'Send Email',
        role: 'Dispatches urgent discount alert email to buyer',
        type: 'ordinary',
        configSummary: 'Recipient: shopper@example.com',
      },
    ],
    nodes: [
      {
        id: 'trigger-price',
        type: 'trigger',
        position: { x: 60, y: 180 },
        data: {
          label: 'Schedule Trigger',
          config: {
            expression: '0 */6 * * *',
            enabled: 'true',
            description: 'Checks price every 6 hours',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'http-price',
        type: 'ordinary',
        position: { x: 380, y: 180 },
        data: {
          label: 'HTTP Request',
          config: {
            url: 'https://dummyjson.com/products/1',
            method: 'GET',
            headers: '{}',
            body: '{}',
            timeoutMs: '10000',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'cond-price',
        type: 'condition',
        position: { x: 700, y: 180 },
        data: {
          label: 'If / Else',
          config: {
            field: 'price',
            operator: 'less_than',
            value: '600',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'email-price',
        type: 'ordinary',
        position: { x: 1020, y: 180 },
        data: {
          label: 'Send Email',
          config: {
            to: 'shopper@example.com',
            subject: '🚨 Price Drop Alert: Tracked Product is Now on Sale!',
            message:
              'Great news!\n\nThe product you are tracking has dropped below your target price threshold:\n\n{{prev}}\n\nVisit the store link now before stocks run out!',
          },
          execution: { status: 'idle' },
        },
      },
    ],
    edges: [
      { id: 'e-price-1', source: 'trigger-price', target: 'http-price', animated: true },
      { id: 'e-price-2', source: 'http-price', target: 'cond-price', animated: true },
      { id: 'e-price-3', source: 'cond-price', target: 'email-price', animated: true },
    ],
  },

  {
    id: 'meeting-task-reminder',
    title: 'Meeting / Task Reminder',
    category: 'Productivity & Scheduling',
    badge: 'Smart Reminder',
    description:
      'Monitors upcoming deadlines and agendas on schedule, filtering for high-priority items and dispatching a timely reminder notification.',
    demonstrationHook:
      'Suppose you frequently forget deadlines, meetings, or important tasks.',
    expectedOutput:
      'A priority reminder alert delivered at your configured time containing your agenda and checklist.',
    involvedNodes: [
      {
        label: 'Schedule Trigger',
        role: 'Runs every weekday morning at 9:00 AM',
        type: 'trigger',
        configSummary: 'Cron: 0 9 * * 1-5 (Weekdays 9:00 AM)',
      },
      {
        label: 'Text Formatter',
        role: 'Loads the structured agenda & deadline checklist',
        type: 'ordinary',
        configSummary: 'Template: Task details, deadline, venue',
      },
      {
        label: 'If / Else',
        role: 'Filters for High-Priority tasks requiring attention',
        type: 'condition',
        configSummary: 'Condition: priority == High',
      },
      {
        label: 'Send Email',
        role: 'Sends prompt deadline alert to your email inbox',
        type: 'ordinary',
        configSummary: 'Recipient: organizer@college.edu',
      },
    ],
    nodes: [
      {
        id: 'trigger-meet',
        type: 'trigger',
        position: { x: 60, y: 180 },
        data: {
          label: 'Schedule Trigger',
          config: {
            expression: '0 9 * * 1-5',
            enabled: 'true',
            description: 'Runs weekday mornings at 9:00 AM',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'format-meet',
        type: 'ordinary',
        position: { x: 380, y: 180 },
        data: {
          label: 'Text Formatter',
          config: {
            operation: 'template',
            input:
              'Priority: High\nTask: Capstone Project Mid-Term Submission\nDeadline: Today at 5:00 PM IST\nVenue: Department Seminar Hall & Portal\nChecklist:\n- Project source code repository link\n- Executive summary documentation\n- Architecture diagram slides',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'cond-meet',
        type: 'condition',
        position: { x: 700, y: 180 },
        data: {
          label: 'If / Else',
          config: {
            field: '{{prev}}',
            operator: 'contains',
            value: 'High',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'email-meet',
        type: 'ordinary',
        position: { x: 1020, y: 180 },
        data: {
          label: 'Send Email',
          config: {
            to: 'organizer@college.edu',
            subject: '⏰ Urgent Reminder: Important Meeting / Task Deadline Today',
            message:
              'Hello,\n\nThis is your automated priority task reminder:\n\n{{prev}}\n\nPlease review your checklist and verify completion before the 5:00 PM cutoff.',
          },
          execution: { status: 'idle' },
        },
      },
    ],
    edges: [
      { id: 'e-meet-1', source: 'trigger-meet', target: 'format-meet', animated: true },
      { id: 'e-meet-2', source: 'format-meet', target: 'cond-meet', animated: true },
      { id: 'e-meet-3', source: 'cond-meet', target: 'email-meet', animated: true },
    ],
  },

  {
    id: 'weekly-teaching-material',
    title: 'Weekly Teaching Material Generator',
    category: 'Education & Academia',
    badge: 'Curriculum Generator',
    description:
      'Generates complete weekly academic lecture packages—including lecture outline, key concepts, code implementations, and revision questions.',
    demonstrationHook:
      'Suppose you have to prepare teaching material every week for different topics.',
    expectedOutput:
      'A structured teaching package with lecture outline, key concepts, practical code examples, and revision questions.',
    involvedNodes: [
      {
        label: 'Manual Trigger',
        role: 'Initiates topic input for the week',
        type: 'trigger',
        configSummary: 'Manual execution trigger',
      },
      {
        label: 'AI Chatbot',
        role: 'Gemini AI generates detailed lecture pedagogy & code',
        type: 'ordinary',
        configSummary: 'Gemini 2.5 Flash: Lesson, Code & Quiz generator',
      },
      {
        label: 'Text Formatter',
        role: 'Structures course headers, week number, and notes',
        type: 'ordinary',
        configSummary: 'Structured Output template format',
      },
      {
        label: 'Send Email',
        role: 'Dispatches complete lecture dossier to faculty email',
        type: 'ordinary',
        configSummary: 'Recipient: professor@university.edu',
      },
    ],
    nodes: [
      {
        id: 'trigger-teach',
        type: 'trigger',
        position: { x: 60, y: 180 },
        data: {
          label: 'Manual Trigger',
          config: {},
          execution: { status: 'idle' },
        },
      },
      {
        id: 'ai-teach',
        type: 'ordinary',
        position: { x: 380, y: 180 },
        data: {
          label: 'AI Chatbot',
          config: {
            provider: 'gemini',
            model: 'gemini-2.5-flash',
            temperature: '0.3',
            prompt:
              'You are an expert University Professor.\nGenerate a comprehensive weekly lecture and lab teaching package for the topic: "Dynamic Programming & Memoization in Algorithm Design".\n\nStructure the output clearly:\n1. 50-Minute Lecture Outline\n2. Key Theoretical Concepts & Recurrence Relations\n3. Two Practical Code Examples (Fibonacci & 0/1 Knapsack in TypeScript/Python)\n4. Common Student Misconceptions & Edge Cases\n5. Five Viva / Exam Revision Questions with Answer Keys.',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'format-teach',
        type: 'ordinary',
        position: { x: 720, y: 180 },
        data: {
          label: 'Text Formatter',
          config: {
            operation: 'template',
            input:
              'COURSE: CS302 Design & Analysis of Algorithms\nWEEK: 7\nTOPIC: Dynamic Programming & Memoization\n\nTEACHING DOSSIER:\n{{prev}}',
          },
          execution: { status: 'idle' },
        },
      },
      {
        id: 'email-teach',
        type: 'ordinary',
        position: { x: 1060, y: 180 },
        data: {
          label: 'Send Email',
          config: {
            to: 'professor@university.edu',
            subject: 'Weekly Teaching Material: Dynamic Programming (CS302)',
            message:
              'Dear Professor,\n\nHere is your generated teaching dossier for this week\'s lectures and lab sessions:\n\n{{prev}}\n\nDepartment of Computer Science & Engineering',
          },
          execution: { status: 'idle' },
        },
      },
    ],
    edges: [
      { id: 'e-teach-1', source: 'trigger-teach', target: 'ai-teach', animated: true },
      { id: 'e-teach-2', source: 'ai-teach', target: 'format-teach', animated: true },
      { id: 'e-teach-3', source: 'format-teach', target: 'email-teach', animated: true },
    ],
  },
];
