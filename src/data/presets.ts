import { CallScenario, Playbook } from "../types/cluely";

export const DEFAULT_PLAYBOOKS: Playbook[] = [
  {
    id: "enterprise-sales",
    title: "Enterprise Sales Discovery",
    category: "Revenue & GTM",
    systemPrompt:
      "You are advising an Account Executive during an enterprise discovery call. Surface crisp, high-conviction answers backed by SOC2/enterprise proof points and end every response with one sharp next-step question.",
    knowledgeBase: [
      "Company: Cluely Cloud Enterprise",
      "Security: SOC 2 Type II certified, zero-data-retention mode available, SSO/SAML via Okta & Azure AD.",
      "Deployment: Runs locally with optional self-hosted proxy; no meeting bots join calls.",
      "Pricing: Team tier $39/seat/month; Enterprise custom volume with annual SLA (99.95% uptime).",
      "ROI Benchmark: Customers reduce post-call CRM notes by 62% and ramp new reps 2.4x faster.",
    ].join("\n"),
  },
  {
    id: "system-design-interview",
    title: "Staff Engineering Architecture",
    category: "Technical Review",
    systemPrompt:
      "You are assisting a Staff Software Engineer in a live architecture review. Focus on latency budgets, failure modes, backpressure, idempotency, and concrete trade-offs.",
    knowledgeBase: [
      "Target SLA: p99 < 120ms for edge reads, < 650ms for streaming inference.",
      "Stack Preferences: Event-driven ingestion (Kafka/PubSub), Redis rate-limiting, PostgreSQL with read replicas, idempotency keys on all mutations.",
      "Key Trade-offs: Prefer eventual consistency on analytics fan-out while keeping billing/auth strongly consistent.",
    ].join("\n"),
  },
  {
    id: "product-strategy",
    title: "Executive Roadmap Sync",
    category: "Product Leadership",
    systemPrompt:
      "You are advising a VP of Product during an executive quarterly sync. Keep recommendations anchored on retention impact, engineering capacity, and clear trade-off framing.",
    knowledgeBase: [
      "Q4 North Star: Increase 30-day team activation from 48% to 65%.",
      "Engineering Capacity: 3 squads available; Mobile Offline Sync takes 6 weeks, Enterprise Audit Logs takes 3 weeks.",
      "Customer Escalations: 4 mid-market renewals requested SAML + Audit Logs before signing.",
    ].join("\n"),
  },
];

export const CALL_SCENARIOS: CallScenario[] = [
  {
    id: "sales-discovery-call",
    title: "Enterprise Security & Pricing Call",
    participantName: "Maya Lin",
    participantRole: "VP of IT Operations, Northstar Logistics",
    platform: "Google Meet",
    imageUrl: "/src/assets/images/hero_video_call_participant_1797417957499.jpg",
    screenSlideTitle: "Northstar Procurement Checklist — Q4",
    screenSlidePoints: [
      "Requirement 1: Zero third-party meeting bots joining client calls",
      "Requirement 2: SOC 2 Type II + Zero Data Retention for audio",
      "Requirement 3: 180 seats rollout with Okta SAML SSO",
      "Budget Target: Under $45/seat/month on annual commit",
    ],
    screenContextText:
      "Shared Slide: Northstar Procurement Checklist — Q4. Requirements: Zero third-party meeting bots joining client calls; SOC 2 Type II + Zero Data Retention for audio; 180 seats rollout with Okta SAML SSO; Budget target under $45/seat/month.",
    recommendedPlaybookId: "enterprise-sales",
    initialTranscript: [
      {
        id: "t-1",
        speaker: "Maya Lin",
        timestamp: "10:02:14",
        text: "We trialed two other notetakers last quarter, and our legal team shut both down because the recording bot kept showing up in external customer calls.",
      },
      {
        id: "t-2",
        speaker: "You",
        timestamp: "10:02:38",
        text: "That makes total sense. Zero-bot capture is actually why most security teams switch to us.",
      },
      {
        id: "t-3",
        speaker: "Maya Lin",
        timestamp: "10:03:05",
        text: "Right, but our CISO is also asking whether audio buffers stay stored on your servers, and whether we can hit our under-$45/seat target for 180 seats with Okta SSO.",
      },
    ],
    upcomingLines: [
      {
        speaker: "Maya Lin",
        text: "Also, how fast can our security team review your SOC 2 Type II report if we aim to close before the end of the month?",
      },
      {
        speaker: "You",
        text: "We can send the SOC 2 package right after this call via our trust portal.",
      },
      {
        speaker: "Maya Lin",
        text: "Great. If a rep runs their own OpenAI or Gemini key on our enterprise proxy, does Cluely still enforce data masking?",
      },
    ],
  },
  {
    id: "tech-architecture-sync",
    title: "Distributed Ingestion Review",
    participantName: "Elena Rostova",
    participantRole: "Principal Architect",
    platform: "Zoom",
    imageUrl: "/src/assets/images/usecase_sales_discovery_1797417957348.jpg",
    screenSlideTitle: "Telemetry Pipeline — High-Traffic Spike",
    screenSlidePoints: [
      "Ingress: 45,000 events/sec peak burst from edge clients",
      "Current Bottleneck: Synchronous Postgres writes timing out at 800ms",
      "Constraint: Cannot drop billing-critical metering events",
      "Question: How to decouple ingestion without duplicate charges?",
    ],
    screenContextText:
      "Shared Diagram: Telemetry Pipeline — 45,000 events/sec peak burst; synchronous Postgres writes timing out at 800ms; cannot drop billing-critical metering events; need deduplication.",
    recommendedPlaybookId: "system-design-interview",
    initialTranscript: [
      {
        id: "a-1",
        speaker: "Elena Rostova",
        timestamp: "14:15:09",
        text: "During Monday's traffic spike we hit 45,000 events per second and our synchronous Postgres writes backed up past 800 milliseconds.",
      },
      {
        id: "a-2",
        speaker: "Elena Rostova",
        timestamp: "14:15:42",
        text: "If we move to an async queue in front of Postgres, how do we guarantee we never double-bill a customer when a worker retries?",
      },
    ],
    upcomingLines: [
      {
        speaker: "Elena Rostova",
        text: "And what happens to our p99 read latency if a downstream analytics consumer lags by ten minutes?",
      },
      {
        speaker: "Elena Rostova",
        text: "Would you partition the topic by tenant ID or by event timestamp?",
      },
    ],
  },
  {
    id: "roadmap-exec-sync",
    title: "Q4 Product Prioritization",
    participantName: "Marcus Vance",
    participantRole: "Chief Revenue Officer",
    platform: "Microsoft Teams",
    imageUrl: "/src/assets/images/usecase_engineering_review_1797417957531.jpg",
    screenSlideTitle: "Q4 Engineering Allocation — 3 Squads",
    screenSlidePoints: [
      "Option A: Mobile Offline Sync (6 weeks, 2 squads)",
      "Option B: Enterprise SAML + Audit Logs (3 weeks, 1 squad)",
      "At-Risk Renewals: $420K ARR blocked on Audit Logs",
      "Goal: 65% 30-day team activation by quarter close",
    ],
    screenContextText:
      "Shared Spreadsheet: Q4 Engineering Allocation — 3 Squads. Mobile Offline Sync = 6 weeks / 2 squads; Enterprise SAML + Audit Logs = 3 weeks / 1 squad; $420K ARR renewals blocked on Audit Logs.",
    recommendedPlaybookId: "product-strategy",
    initialTranscript: [
      {
        id: "r-1",
        speaker: "Marcus Vance",
        timestamp: "09:31:12",
        text: "Sales has four mid-market renewals worth $420K sitting on hold because IT won't approve renewal without SAML and immutable audit logs.",
      },
      {
        id: "r-2",
        speaker: "Marcus Vance",
        timestamp: "09:31:48",
        text: "Do we really have to delay Mobile Offline Sync to ship Audit Logs this quarter, or can we split the squads differently?",
      },
    ],
    upcomingLines: [
      {
        speaker: "Marcus Vance",
        text: "If we ship Audit Logs in week three, when can that squad roll back onto activation improvements?",
      },
    ],
  },
];
