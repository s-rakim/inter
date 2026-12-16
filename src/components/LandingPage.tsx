import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Keyboard,
  Layers,
  Mic,
  Monitor,
  SlidersHorizontal,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { Navbar } from "./Navbar";

interface LandingPageProps {
  onLaunchWorkspace: (scenarioId?: string, playbookId?: string) => void;
}

const HERO_DEMOS: Record<
  string,
  { label: string; answer: string[]; followUp: string }
> = {
  what_to_say: {
    label: "What should I say?",
    answer: [
      "“Zero meeting bots join your calls—audio is captured locally and never stored on our servers in Zero-Retention mode.”",
      "“For 180 seats with Okta SAML SSO, our annual enterprise rate lands at $39/seat, cleanly under your $45 target.”",
    ],
    followUp: "Ask: “Should I send our SOC 2 Type II packet to your CISO right after this call?”",
  },
  follow_ups: {
    label: "Follow-up questions",
    answer: [
      "1. “Which Okta group attributes do your reps already use for app provisioning?”",
      "2. “Besides legal sign-off, what security review steps sit between today and your month-end rollout?”",
    ],
    followUp: "Keeps timeline momentum visible while uncovering hidden procurement gates.",
  },
  fact_check: {
    label: "Check screen context",
    answer: [
      "Slide verifies 180 seats and a $45/seat budget ceiling ($8,100/mo max).",
      "Enterprise Team pricing ($39/seat) leaves $1,080/mo headroom while covering Okta SAML and SOC 2 Type II.",
    ],
    followUp: "Confirmed directly against Northstar Procurement Checklist — Q4.",
  },
};

export function LandingPage({ onLaunchWorkspace }: LandingPageProps) {
  const { providers, settings, isProviderReady, setIsSettingsOpen } = useSettings();
  const [heroDemoKey, setHeroDemoKey] = useState<string>("what_to_say");
  const [viewMode, setViewMode] = useState<"private" | "shared">("private");
  const [copiedEnv, setCopiedEnv] = useState(false);

  const activeDemo = HERO_DEMOS[heroDemoKey];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleCopyEnv = () => {
    const snippet = [
      "GEMINI_API_KEY=your_gemini_key",
      "OPENAI_API_KEY=sk-...",
      "ANTHROPIC_API_KEY=sk-ant-...",
      "OPENROUTER_API_KEY=sk-or-...",
    ].join("\n");
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 1800);
  };

  return (
    <div id="top" className="min-h-screen bg-[#F8F9FB] text-slate-900">
      <Navbar
        onNavigateSection={scrollToSection}
        onLaunchWorkspace={() => onLaunchWorkspace()}
      />

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 lg:pt-20 lg:pb-24">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-sm font-medium text-slate-500 mb-4">
            Open-source meeting assistant · Multi-Provider AI (Gemini, Claude, GPT)
          </p>
          <h1
            className="font-display font-bold tracking-tight text-slate-950 leading-[1.08] mb-6"
            style={{
              fontSize: "clamp(2.35rem, 4.5vw, 3.85rem)",
              textWrap: "balance",
            }}
          >
            Everything you need to say, before you say it.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto mb-9">
            Cluely watches your screen, transcribes live conversation audio, and
            surfaces concise answers in a dark floating overlay invisible to
            screen shares—with zero bots joining your call.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onLaunchWorkspace()}
              className="cluely-cta inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <span>Try Live Copilot</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:border-slate-300 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-500" />
              <span>Configure API Keys</span>
            </button>
          </div>
        </div>

        {/* Interactive Hero Stage */}
        <div className="mt-12 lg:mt-14">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="text-xs font-medium text-slate-500">
              Interactive Overlay Preview · Toggle perspective to verify screen-share invisibility
            </div>
            <div
              role="group"
              aria-label="Preview perspective"
              className="inline-flex items-center p-1 bg-slate-200/75 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setViewMode("private")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === "private"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Your Screen (HUD Visible)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("shared")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === "shared"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>What Viewers See</span>
              </button>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-xl aspect-[16/9] min-h-[380px]">
            {/* Call Backdrop Image */}
            <img
              src="/src/assets/images/hero_video_call_participant_1797417957499.jpg"
              alt="Executive speaking during a live video call in a sunlit glass office"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-slate-950/35" />

            {/* Subtle Call Window Chrome */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-xs text-white/90">
              <div className="px-3 py-1.5 rounded-lg bg-slate-950/55 backdrop-blur-md border border-white/10 font-medium">
                Northstar Procurement Call · Maya Lin
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-slate-950/55 backdrop-blur-md border border-white/10 font-mono tabular-nums">
                14:22
              </div>
            </div>

            {/* Live Captions Bar */}
            <div className="absolute bottom-4 left-4 max-w-md px-3.5 py-2.5 rounded-xl bg-slate-950/65 backdrop-blur-md border border-white/10 text-xs text-slate-100 leading-relaxed">
              <span className="font-semibold text-blue-300">Maya Lin:</span>{" "}
              “Can you confirm zero-bot capture, SOC 2 retention, and whether 180 seats with Okta SSO fit under $45/seat?”
            </div>

            {/* Cluely Dark Translucent Floating HUD */}
            <div
              className={`absolute top-14 right-4 sm:right-6 w-[calc(100%-2rem)] sm:w-[420px] hud-surface rounded-2xl p-4 text-slate-100 transition-all duration-200 ${
                viewMode === "shared"
                  ? "opacity-0 scale-95 pointer-events-none"
                  : "opacity-100 scale-100"
              }`}
              aria-hidden={viewMode === "shared"}
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                  <span className="font-display font-semibold text-white">Cluely HUD</span>
                  <span aria-hidden="true">·</span>
                  <span>Undetectable</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200">⌘ \</kbd>
                </div>
              </div>

              {/* Action Chips */}
              <div className="flex flex-wrap gap-1.5 my-3">
                {Object.entries(HERO_DEMOS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setHeroDemoKey(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      heroDemoKey === key
                        ? "bg-[#2563EB] text-white"
                        : "bg-white/8 text-slate-300 hover:bg-white/14 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Streaming Answer Preview */}
              <div className="space-y-2 text-xs sm:text-[13px] leading-relaxed text-slate-100">
                {activeDemo.answer.map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
                <p className="pt-1 text-xs text-blue-300 font-medium">
                  {activeDemo.followUp}
                </p>
              </div>
            </div>

            {viewMode === "shared" && (
              <div className="absolute top-16 right-6 px-3.5 py-2 rounded-lg bg-slate-950/75 backdrop-blur-md border border-white/15 text-xs text-slate-200">
                HUD excluded from shared window — participants see only the clean call.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento */}
      <section
        id="features"
        className="max-w-6xl mx-auto px-6 py-20 border-t border-slate-200/80"
      >
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mb-3">
            Built for live conversations, not post-meeting archives
          </h2>
          <p className="text-slate-600 text-base leading-relaxed">
            Traditional notetakers join your guest list and send transcripts after the deal is lost. Cluely assists while the moment is still live.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 1: Wide */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="font-display text-xl font-semibold text-slate-950">
                  01. Undetectable Overlay Architecture
                </h3>
                <EyeOff className="w-5 h-5 text-slate-400 shrink-0" />
              </div>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
                Designed around OS screen-capture exclusion principles and zero-bot audio capture. Drag the dark floating HUD anywhere near your camera line so your eye contact stays natural.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600">
              <div>
                <div className="font-semibold text-slate-900 mb-1">No Guest Bot</div>
                <div>Captures system &amp; mic audio locally without joining participant lists.</div>
              </div>
              <div>
                <div className="font-semibold text-slate-900 mb-1">Draggable HUD</div>
                <div>Reposition freely with adjustable opacity and compact toggle.</div>
              </div>
              <div>
                <div className="font-semibold text-slate-900 mb-1">Screen-Share Safe</div>
                <div>Preview exactly what viewers see before presenting slides.</div>
              </div>
            </div>
          </div>

          {/* Card 2: Standard */}
          <div className="bg-white border border-slate-200 rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="font-display text-xl font-semibold text-slate-950">
                  02. Screen + Voice Vision
                </h3>
                <Monitor className="w-5 h-5 text-slate-400 shrink-0" />
              </div>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Shares a live browser tab or screen frame alongside real-time speech transcription so every suggestion references actual metrics, code, or pricing tables on screen.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-3 text-xs text-slate-500">
              <Mic className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>Web Speech live capture + multimodal frame inspection</span>
            </div>
          </div>

          {/* Card 3: Standard */}
          <div className="bg-white border border-slate-200 rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="font-display text-xl font-semibold text-slate-950">
                  03. Instant ⌘ \ Shortcuts
                </h3>
                <Keyboard className="w-5 h-5 text-slate-400 shrink-0" />
              </div>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Trigger instant talking points, objection handling, or custom questions without breaking cadence. Answers stream token-by-token in under a second.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-2 text-xs font-mono text-slate-600">
              <kbd className="px-2 py-1 bg-slate-100 border border-slate-200 rounded">⌘ \</kbd>
              <span>Focus HUD</span>
              <span aria-hidden="true" className="mx-1 text-slate-300">·</span>
              <kbd className="px-2 py-1 bg-slate-100 border border-slate-200 rounded">⌘ ↵</kbd>
              <span>Ask AI</span>
            </div>
          </div>

          {/* Card 4: Wide */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="font-display text-xl font-semibold text-slate-950">
                  04. Bring Your Own API Keys &amp; Models
                </h3>
                <Layers className="w-5 h-5 text-slate-400 shrink-0" />
              </div>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                Enter your own OpenRouter (supporting Gemini 2.5 Pro &amp; Flash, Claude, and GPT), OpenAI, or Anthropic keys in browser storage, or set GEMINI_API_KEY in your self-hosted server environment.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-500">
                Active Model:{" "}
                <span className="font-mono font-medium text-slate-800">
                  {settings.activeModel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Provider Settings →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Playbooks & Quantified Use Cases */}
      <section
        id="playbooks"
        className="max-w-6xl mx-auto px-6 py-20 border-t border-slate-200/80"
      >
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mb-3">
            Playbooks tailored to high-stakes calls
          </h2>
          <p className="text-slate-600 text-base leading-relaxed">
            Ground every live answer in your pricing sheets, security posture, or technical architecture notes. Launch either scenario directly inside the workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Sales Discovery Card */}
          <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/usecase_sales_discovery_1797417957348.jpg"
                alt="Account executive leading a live enterprise sales discovery call"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500 mb-2">
                  Enterprise Revenue · -62% Post-Call Admin Time
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-950 mb-2.5">
                  Enterprise Sales &amp; Objection Handling
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Automatically surfaces SOC 2 answers, volume pricing headroom, and discovery follow-ups whenever procurement questions appear on call.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchWorkspace("sales-discovery-call", "enterprise-sales")
                }
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer self-start"
              >
                <span>Load Sales Playbook in Copilot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Engineering Review Card */}
          <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/usecase_engineering_review_1797417957531.jpg"
                alt="Software engineer workspace with code and architecture review screen"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500 mb-2">
                  Technical Reviews · &lt; 800ms First-Token Guidance
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-950 mb-2.5">
                  System Design &amp; Architecture Syncs
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Reads shared architecture diagrams and code frames to highlight latency bottlenecks, idempotency guarantees, and scaling trade-offs in real time.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchWorkspace(
                    "tech-architecture-sync",
                    "system-design-interview"
                  )
                }
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer self-start"
              >
                <span>Load Architecture Playbook in Copilot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Open-Source & BYOK Architecture */}
      <section
        id="opensource"
        className="max-w-6xl mx-auto px-6 py-20 border-t border-slate-200/80"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mb-3">
              Open-source transparency, your own keys
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
              Supply your own OpenRouter (supporting Gemini 2.5 Pro &amp; Flash), OpenAI, or Anthropic keys inside the Settings modal, or configure GEMINI_API_KEY directly in your self-hosted{" "}
              <code className="text-xs px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-800">
                .env
              </code>{" "}
              file.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="cluely-cta px-4 py-2.5 text-sm font-medium text-white rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage Keys &amp; Models
              </button>
              <button
                type="button"
                onClick={handleCopyEnv}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedEnv ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Copied .env template</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-500" />
                    <span>Copy .env template</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-display text-sm font-semibold text-slate-900">
                Configured AI Providers
              </span>
              <span className="text-xs text-slate-500">
                Browser keys stored locally in localStorage
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {providers.map((provider) => {
                const ready = isProviderReady(provider.id);
                const hasCustomKey =
                  provider.id !== "gemini" &&
                  Boolean(settings.customKeys[provider.id]?.trim());
                return (
                  <div
                    key={provider.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {provider.name}
                      </div>
                      <div className="text-xs font-mono text-slate-500">
                        {provider.envVar}
                      </div>
                    </div>
                    <div className="text-xs font-medium tabular-nums">
                      {ready ? (
                        <span className="text-emerald-700">
                          {hasCustomKey ? "Ready (Custom Browser Key)" : "Ready (Server)"}
                        </span>
                      ) : (
                        <span className="text-slate-500">Not configured</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-900">Cluely</span>
            <span aria-hidden="true">·</span>
            <span>Open-Source Invisible Meeting Assistant</span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <button
              type="button"
              onClick={() => onLaunchWorkspace()}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Copilot Workspace
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              API Settings
            </button>
            <span>MIT License</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
