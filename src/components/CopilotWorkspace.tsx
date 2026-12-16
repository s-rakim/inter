import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Keyboard,
  Layers,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Play,
  Plus,
  Send,
  Settings,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { CALL_SCENARIOS } from "../data/presets";
import {
  AssistantMessage,
  CopilotActionType,
  Playbook,
  TranscriptLine,
} from "../types/cluely";
import { FloatingHud } from "./FloatingHud";

interface CopilotWorkspaceProps {
  initialScenarioId?: string;
  initialPlaybookId?: string;
  onBackToLanding: () => void;
}

type WorkspaceTab = "copilot" | "playbooks" | "recaps" | "shortcuts";

const QUICK_CHIPS: Array<{ id: CopilotActionType; label: string }> = [
  { id: "what_to_say", label: "What should I say?" },
  { id: "follow_ups", label: "Follow-up questions" },
  { id: "fact_check", label: "Fact-check screen" },
  { id: "handle_objection", label: "Handle objection" },
  { id: "summarize", label: "Summarize" },
];

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function CopilotWorkspace({
  initialScenarioId,
  initialPlaybookId,
  onBackToLanding,
}: CopilotWorkspaceProps) {
  const {
    settings,
    playbooks,
    recaps,
    updateSettings,
    setIsSettingsOpen,
    isProviderReady,
    getActiveCustomHeaderKey,
    addPlaybook,
    updatePlaybook,
    deletePlaybook,
    saveRecap,
    deleteRecap,
  } = useSettings();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("copilot");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const defaultScenario =
    CALL_SCENARIOS.find((s) => s.id === initialScenarioId) || CALL_SCENARIOS[0];
  const [scenarioId, setScenarioId] = useState<string>(defaultScenario.id);
  const [activePlaybookId, setActivePlaybookId] = useState<string>(
    initialPlaybookId || defaultScenario.recommendedPlaybookId
  );

  const activeScenario =
    CALL_SCENARIOS.find((s) => s.id === scenarioId) || CALL_SCENARIOS[0];
  const activePlaybook =
    playbooks.find((pb) => pb.id === activePlaybookId) || playbooks[0];

  // Transcript & upcoming simulation lines
  const [transcript, setTranscript] = useState<TranscriptLine[]>(
    defaultScenario.initialTranscript
  );
  const [upcomingIdx, setUpcomingIdx] = useState(0);
  const [manualSpeaker, setManualSpeaker] = useState("Participant");
  const [manualLine, setManualLine] = useState("");

  // Assistant Chat state
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Screen Share & Mic state
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenShareError, setScreenShareError] = useState<string | null>(null);
  const [isMicListening, setIsMicListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [screenShareHiddenPreview, setScreenShareHiddenPreview] = useState(false);

  // Recap generation state
  const [isGeneratingRecap, setIsGeneratingRecap] = useState(false);
  const [recapError, setRecapError] = useState<string | null>(null);

  // Playbook editor state
  const [editingPlaybook, setEditingPlaybook] = useState<Playbook | null>(null);
  const [newPlaybookMode, setNewPlaybookMode] = useState(false);
  const [pbTitle, setPbTitle] = useState("");
  const [pbCategory, setPbCategory] = useState("Custom");
  const [pbPrompt, setPbPrompt] = useState("");
  const [pbKnowledge, setPbKnowledge] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hudInputRef = useRef<HTMLInputElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const selectScenario = (nextId: string) => {
    const found = CALL_SCENARIOS.find((s) => s.id === nextId);
    if (!found) return;
    setScenarioId(found.id);
    setActivePlaybookId(found.recommendedPlaybookId);
    setTranscript(found.initialTranscript);
    setUpcomingIdx(0);
    setMessages([]);
    setActiveTab("copilot");
    setMobileSidebarOpen(false);
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  // Cleanup media streams on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      recognitionRef.current?.stop();
      abortRef.current?.abort();
    };
  }, []);

  // Capture JPEG frame from active shared screen video element
  const captureScreenFrameBase64 = useCallback((): string | undefined => {
    if (!settings.includeScreenContext) return undefined;
    if (!isScreenSharing || !videoRef.current) return undefined;
    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) return undefined;

    const maxWidth = 1024;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    return dataUrl.split(",")[1];
  }, [isScreenSharing, settings.includeScreenContext]);

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const triggerCopilot = useCallback(
    async (actionType: CopilotActionType, customPrompt?: string) => {
      if (isStreaming) return;

      const labelMap: Record<CopilotActionType, string> = {
        what_to_say: "What should I say?",
        follow_ups: "Follow-up questions",
        fact_check: "Fact-check screen",
        handle_objection: "Handle objection",
        summarize: "Summarize live call",
        custom: customPrompt || "Custom question",
      };

      const actionLabel = labelMap[actionType];
      const userMsgId = `u-${Date.now()}`;
      const assistantMsgId = `a-${Date.now() + 1}`;
      const now = formatNowTime();

      const capturedBase64 = captureScreenFrameBase64();
      const contextSummary = `${transcript.length} transcript lines${
        capturedBase64
          ? " · live screen frame"
          : settings.includeScreenContext
          ? " · active slide context"
          : ""
      }`;

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: "user",
          content: actionLabel,
          timestamp: now,
        },
        {
          id: assistantMsgId,
          role: "assistant",
          actionLabel,
          content: "",
          timestamp: now,
          providerUsed: `${settings.activeProvider} / ${settings.activeModel}`,
          contextSummary,
          isStreaming: true,
        },
      ]);

      setIsStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        const customKey = getActiveCustomHeaderKey();
        if (customKey) {
          headers["x-provider-api-key"] = customKey;
        }

        const res = await fetch("/api/copilot/assist", {
          method: "POST",
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            actionType,
            prompt: customPrompt,
            transcript,
            playbook: activePlaybook
              ? {
                  title: activePlaybook.title,
                  systemPrompt: activePlaybook.systemPrompt,
                  knowledgeBase: activePlaybook.knowledgeBase,
                }
              : undefined,
            screenContextText: settings.includeScreenContext
              ? isScreenSharing
                ? "Live browser screen frame attached."
                : activeScenario.screenContextText
              : undefined,
            screenImageBase64: capturedBase64,
            screenMimeType: capturedBase64 ? "image/jpeg" : undefined,
            provider: settings.activeProvider,
            model: settings.activeModel,
            thinkingLevel: settings.thinkingLevel,
          }),
        });

        if (!res.ok || !res.body) {
          throw new Error(`Request failed (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split("\n\n");
          buffer = chunks.pop() || "";

          for (const chunk of chunks) {
            const line = chunk.trim();
            if (!line.startsWith("data:")) continue;
            try {
              const payload = JSON.parse(line.slice(5).trim());
              if (payload.error) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, error: payload.error, isStreaming: false }
                      : m
                  )
                );
              } else if (typeof payload.text === "string") {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: m.content + payload.text }
                      : m
                  )
                );
              }
            } catch {
              // Ignore malformed SSE fragment
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          const message =
            err instanceof Error ? err.message : "Failed to reach AI copilot.";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, error: message, isStreaming: false }
                : m
            )
          );
        }
      } finally {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, isStreaming: false } : m
          )
        );
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [
      activePlaybook,
      activeScenario.screenContextText,
      captureScreenFrameBase64,
      getActiveCustomHeaderKey,
      isScreenSharing,
      isStreaming,
      settings.activeModel,
      settings.activeProvider,
      settings.includeScreenContext,
      settings.thinkingLevel,
      transcript,
    ]
  );

  // Global keyboard shortcuts: Cmd/Ctrl + \ focuses HUD/chat prompt; Cmd/Ctrl + Enter triggers What should I say; Cmd/Ctrl + Shift + H panic-hides HUD/window
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        const bridge = (
          window as unknown as {
            cluelyDesktop?: { hideWindow?: () => Promise<boolean> };
          }
        ).cluelyDesktop;
        if (bridge?.hideWindow) {
          bridge.hideWindow().catch(() => {});
        } else {
          updateSettings({ hudFloatingEnabled: !settings.hudFloatingEnabled });
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        if (settings.hudFloatingEnabled && hudInputRef.current) {
          hudInputRef.current.focus();
        } else {
          chatInputRef.current?.focus();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        if (activeTab === "copilot" && !isStreaming) {
          e.preventDefault();
          triggerCopilot("what_to_say");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeTab,
    isStreaming,
    settings.hudFloatingEnabled,
    triggerCopilot,
    updateSettings,
  ]);

  const toggleScreenShare = async () => {
    setScreenShareError(null);
    if (isScreenSharing) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setIsScreenSharing(false);
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setScreenShareError(
        "Screen capture is unavailable in this browser context. Using scenario slide context instead."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 10 },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        setIsScreenSharing(false);
        streamRef.current = null;
      });
      setIsScreenSharing(true);
    } catch {
      setScreenShareError(
        "Screen share permission was dismissed. You can keep testing with the active call scenario."
      );
    }
  };

  const toggleMicrophone = () => {
    setMicError(null);
    if (isMicListening) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsMicListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => {
            continuous: boolean;
            interimResults: boolean;
            lang: string;
            onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop: () => void;
          };
          webkitSpeechRecognition?: new () => {
            continuous: boolean;
            interimResults: boolean;
            lang: string;
            onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop: () => void;
          };
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => {
            continuous: boolean;
            interimResults: boolean;
            lang: string;
            onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop: () => void;
          };
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setMicError(
        "Browser speech recognition is unavailable here. Use the live scenario or manual transcript input below."
      );
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = "en-US";
      recognition.onresult = (event) => {
        const lastIdx = event.results.length - 1;
        const result = event.results[lastIdx];
        if (result?.isFinal) {
          const text = result[0]?.transcript?.trim();
          if (text) {
            setTranscript((prev) => [
              ...prev,
              {
                id: `mic-${Date.now()}`,
                speaker: "You (Mic)",
                text,
                timestamp: formatNowTime(),
              },
            ]);
          }
        }
      };
      recognition.onerror = () => {
        setIsMicListening(false);
        setMicError("Microphone transcription stopped or permission was denied.");
      };
      recognition.onend = () => {
        setIsMicListening(false);
      };
      recognition.start();
      recognitionRef.current = recognition;
      setIsMicListening(true);
    } catch {
      setMicError("Could not start microphone transcription.");
    }
  };

  const advanceScenarioLine = () => {
    if (upcomingIdx >= activeScenario.upcomingLines.length) return;
    const next = activeScenario.upcomingLines[upcomingIdx];
    setTranscript((prev) => [
      ...prev,
      {
        id: `sim-${Date.now()}`,
        speaker: next.speaker,
        text: next.text,
        timestamp: formatNowTime(),
      },
    ]);
    setUpcomingIdx((i) => i + 1);
  };

  const handleAddManualLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLine.trim()) return;
    setTranscript((prev) => [
      ...prev,
      {
        id: `man-${Date.now()}`,
        speaker: manualSpeaker,
        text: manualLine.trim(),
        timestamp: formatNowTime(),
      },
    ]);
    setManualLine("");
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isStreaming) return;
    const q = chatInput.trim();
    setChatInput("");
    triggerCopilot("custom", q);
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleGenerateRecap = async () => {
    setRecapError(null);
    setIsGeneratingRecap(true);
    try {
      const res = await fetch("/api/copilot/recap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          playbook: activePlaybook
            ? { title: activePlaybook.title }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate recap.");
      }
      saveRecap({
        title: activeScenario.title,
        summary: data.summary || "",
        keyDecisions: data.keyDecisions || [],
        actionItems: data.actionItems || [],
        followUpEmail: data.followUpEmail || "",
      });
      setActiveTab("recaps");
    } catch (err) {
      setRecapError(
        err instanceof Error ? err.message : "Could not generate recap."
      );
    } finally {
      setIsGeneratingRecap(false);
    }
  };

  const openPlaybookEditor = (pb?: Playbook) => {
    if (pb) {
      setEditingPlaybook(pb);
      setNewPlaybookMode(false);
      setPbTitle(pb.title);
      setPbCategory(pb.category);
      setPbPrompt(pb.systemPrompt);
      setPbKnowledge(pb.knowledgeBase);
    } else {
      setEditingPlaybook(null);
      setNewPlaybookMode(true);
      setPbTitle("");
      setPbCategory("Custom");
      setPbPrompt(
        "Give concise, practical answers tailored to this call context."
      );
      setPbKnowledge("");
    }
  };

  const handleSavePlaybook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pbTitle.trim()) return;
    if (editingPlaybook) {
      updatePlaybook({
        ...editingPlaybook,
        title: pbTitle.trim(),
        category: pbCategory.trim() || "Custom",
        systemPrompt: pbPrompt.trim(),
        knowledgeBase: pbKnowledge.trim(),
      });
      setEditingPlaybook(null);
    } else if (newPlaybookMode) {
      const created = addPlaybook({
        title: pbTitle.trim(),
        category: pbCategory.trim() || "Custom",
        systemPrompt: pbPrompt.trim(),
        knowledgeBase: pbKnowledge.trim(),
      });
      setActivePlaybookId(created.id);
      setNewPlaybookMode(false);
    }
  };

  const latestAssistantMessage =
    [...messages].reverse().find((m) => m.role === "assistant") || null;

  const providerReady = isProviderReady(settings.activeProvider);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Sidebar Brand */}
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToLanding}
          className="flex items-center gap-2.5 text-base font-display font-bold tracking-tight text-slate-900 cursor-pointer"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <rect width="24" height="24" rx="6" fill="#0F172A" />
            <path
              d="M15.5 8.75C14.65 7.95 13.5 7.5 12.2 7.5C9.45 7.5 7.5 9.45 7.5 12C7.5 14.55 9.45 16.5 12.2 16.5C13.5 16.5 14.65 16.05 15.5 15.25"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="16.5" cy="12" r="1.5" fill="#3B82F6" />
          </svg>
          <span>Cluely</span>
        </button>

        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Overview</span>
        </button>
      </div>

      {/* Primary Sidebar Navigation */}
      <div className="p-3 space-y-1">
        {[
          { id: "copilot", label: "Live Copilot", icon: MessageSquare },
          { id: "playbooks", label: "Playbooks", icon: BookOpen },
          { id: "recaps", label: "Meeting Recaps", icon: FileText },
          { id: "shortcuts", label: "Shortcuts & .env", icon: Keyboard },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id as WorkspaceTab);
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Call Scenarios */}
      <div className="px-4 pt-4 pb-2 border-t border-slate-100 flex-1 overflow-y-auto">
        <div className="text-xs font-semibold text-slate-500 mb-2">
          Call Scenarios
        </div>
        <div className="space-y-1">
          {CALL_SCENARIOS.map((sc) => {
            const active = sc.id === scenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => selectScenario(sc.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-blue-50 text-[#1D4ED8] font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <div className="truncate">{sc.title}</div>
                <div className="text-[11px] font-normal text-slate-500 truncate mt-0.5">
                  {sc.platform} · {sc.participantName}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <label
            htmlFor="sidebar-playbook-select"
            className="block text-xs font-semibold text-slate-500 mb-1.5"
          >
            Active Playbook
          </label>
          <select
            id="sidebar-playbook-select"
            value={activePlaybook?.id || ""}
            onChange={(e) => setActivePlaybookId(e.target.value)}
            className="w-full px-2.5 py-2 text-xs bg-[#F8F9FB] border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-[#2563EB]"
          >
            {playbooks.map((pb) => (
              <option key={pb.id} value={pb.id}>
                {pb.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sidebar Footer: Active Model & Settings Trigger */}
      <div className="p-3 border-t border-slate-200 bg-[#F8F9FB] space-y-2">
        <div className="px-2 flex items-center justify-between text-xs">
          <span className="text-slate-500 truncate">
            {settings.activeModel}
          </span>
          <span
            className={`font-medium shrink-0 ${
              providerReady ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {providerReady ? "Ready" : "Key needed"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-colors cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 text-slate-500" />
          <span>API Keys &amp; Settings</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen flex bg-[#F8F9FB] text-slate-900 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 h-full">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[272px] h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileSidebarOpen(false)}
            className="flex-1 bg-slate-950/40"
          />
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Top Workspace Header */}
        <header className="h-16 px-4 sm:px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-base font-bold text-slate-950 truncate">
                {activeTab === "copilot"
                  ? isScreenSharing
                    ? "Live Screen Share Session"
                    : activeScenario.title
                  : activeTab === "playbooks"
                  ? "Playbooks & Knowledge Bases"
                  : activeTab === "recaps"
                  ? "Post-Call Recaps"
                  : "Keyboard Shortcuts & Open-Source Setup"}
              </div>
              <div className="text-xs text-slate-500 truncate">
                Playbook: {activePlaybook?.title}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === "copilot" && (
              <>
                <button
                  type="button"
                  onClick={toggleScreenShare}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isScreenSharing
                      ? "bg-blue-50 border-[#2563EB] text-[#1D4ED8]"
                      : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {isScreenSharing ? (
                    <>
                      <MonitorOff className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Stop Share</span>
                    </>
                  ) : (
                    <>
                      <Monitor className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Share Screen</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleMicrophone}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isMicListening
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                      : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {isMicListening ? (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Mic Live</span>
                    </>
                  ) : (
                    <>
                      <MicOff className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Start Mic</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setScreenShareHiddenPreview((prev) => !prev)
                  }
                  title="Toggle Screen-Share View"
                  className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    screenShareHiddenPreview
                      ? "bg-slate-900 border-slate-900 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {screenShareHiddenPreview ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Viewer Perspective</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Private HUD View</span>
                    </>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Open API keys and settings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </header>

        {/* Main Tab Content */}
        <main className="flex-1 min-h-0 overflow-y-auto">
          {activeTab === "copilot" && (
            <div className="h-full grid grid-cols-1 xl:grid-cols-12">
              {/* Left Column: Live Call Stage + Draggable Floating HUD + Transcript */}
              <div className="xl:col-span-7 flex flex-col border-b xl:border-b-0 xl:border-r border-slate-200 bg-[#F8F9FB] min-h-[540px]">
                {/* Notice Banners if Capture Dismissed */}
                {(screenShareError || micError) && (
                  <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-3">
                    <span>{screenShareError || micError}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setScreenShareError(null);
                        setMicError(null);
                      }}
                      className="text-amber-800 hover:text-amber-950 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Call Stage Canvas with Floating HUD */}
                <div className="relative m-4 rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[16/9] min-h-[300px] shrink-0">
                  {isScreenSharing ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-contain bg-slate-950"
                    />
                  ) : (
                    <>
                      <img
                        src={activeScenario.imageUrl}
                        alt={activeScenario.participantName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-slate-950/40" />

                      {/* Simulated Shared Slide Card */}
                      <div className="hidden sm:block absolute bottom-4 right-4 max-w-xs p-3.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 text-xs text-slate-100">
                        <div className="font-semibold text-white mb-1.5">
                          {activeScenario.screenSlideTitle}
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-300">
                          {activeScenario.screenSlidePoints.map((pt, idx) => (
                            <li key={idx}>• {pt}</li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}

                  {/* Participant Badge */}
                  <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg bg-slate-950/65 backdrop-blur-md border border-white/10 text-xs text-white">
                    {isScreenSharing
                      ? "Sharing live screen frame"
                      : `${activeScenario.participantName} · ${activeScenario.platform}`}
                  </div>

                  {/* Draggable Floating HUD */}
                  <FloatingHud
                    visible={settings.hudFloatingEnabled}
                    screenShareHiddenPreview={screenShareHiddenPreview}
                    anonymousMode={settings.anonymousMode}
                    opacity={settings.hudOpacity}
                    isStreaming={isStreaming}
                    latestMessage={latestAssistantMessage}
                    activeModel={settings.activeModel}
                    hasScreenContext={settings.includeScreenContext}
                    transcriptCount={transcript.length}
                    onTriggerAction={triggerCopilot}
                    onStopStreaming={handleStopStreaming}
                    onClose={() =>
                      updateSettings({ hudFloatingEnabled: false })
                    }
                    inputRef={hudInputRef}
                  />

                  {!settings.hudFloatingEnabled && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings({ hudFloatingEnabled: true })
                      }
                      className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-slate-950/80 text-white text-xs font-medium border border-white/15 hover:bg-slate-900 cursor-pointer"
                    >
                      Show Floating HUD
                    </button>
                  )}
                </div>

                {/* Live Transcript Stream */}
                <div className="flex-1 min-h-[200px] mx-4 mb-4 bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-800">
                      Live Call Transcript ({transcript.length})
                    </div>
                    <div className="flex items-center gap-2">
                      {upcomingIdx < activeScenario.upcomingLines.length && (
                        <button
                          type="button"
                          onClick={advanceScenarioLine}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Simulate Next Line</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isGeneratingRecap || transcript.length === 0}
                        onClick={handleGenerateRecap}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3 h-3" />
                        <span>
                          {isGeneratingRecap ? "Summarizing…" : "Create Recap"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {recapError && (
                    <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-700">
                      {recapError}
                    </div>
                  )}

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {transcript.map((line) => (
                      <div key={line.id} className="text-xs sm:text-[13px] leading-relaxed">
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-0.5">
                          <span className="font-semibold text-slate-700">
                            {line.speaker}
                          </span>
                          <span className="font-mono tabular-nums">
                            {line.timestamp}
                          </span>
                        </div>
                        <p className="text-slate-700">{line.text}</p>
                      </div>
                    ))}
                    <div ref={transcriptEndRef} />
                  </div>

                  {/* Manual / Speaker Annotation Input */}
                  <form
                    onSubmit={handleAddManualLine}
                    className="p-2.5 border-t border-slate-100 bg-[#F8F9FB] flex items-center gap-2"
                  >
                    <select
                      aria-label="Speaker"
                      value={manualSpeaker}
                      onChange={(e) => setManualSpeaker(e.target.value)}
                      className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
                    >
                      <option value="Participant">Participant</option>
                      <option value="You">You</option>
                    </select>
                    <input
                      type="text"
                      value={manualLine}
                      onChange={(e) => setManualLine(e.target.value)}
                      placeholder="Add spoken line to transcript…"
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#2563EB]"
                    />
                    <button
                      type="submit"
                      disabled={!manualLine.trim()}
                      className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg disabled:opacity-40 cursor-pointer"
                    >
                      Add
                    </button>
                  </form>
                </div>
              </div>

              {/* Right Column: Cluely Chat Assistant Panel */}
              <div className="xl:col-span-5 flex flex-col bg-white h-full min-h-[460px]">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-950">
                      Copilot Chat Stream
                    </h2>
                    <p className="text-xs text-slate-500">
                      {settings.activeProvider === "gemini"
                        ? "Gemini (.env)"
                        : settings.activeProvider === "openrouter"
                        ? "OpenRouter"
                        : settings.activeProvider}{" "}
                      · {settings.activeModel}
                    </p>
                  </div>
                  {!providerReady && (
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(true)}
                      className="px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer"
                    >
                      Add Key
                    </button>
                  )}
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col justify-center items-center text-center max-w-sm mx-auto py-8">
                      <Layers className="w-8 h-8 text-slate-300 mb-3" />
                      <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                        Ask Cluely anything during your call
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed mb-4">
                        Every query reads your active Playbook, live transcript, and screen frame—or press{" "}
                        <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-slate-700">
                          ⌘ ↵
                        </kbd>{" "}
                        anytime for instant talking points.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={
                          msg.role === "user"
                            ? "flex justify-end"
                            : "flex justify-start"
                        }
                      >
                        {msg.role === "user" ? (
                          <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl bg-slate-900 text-white text-xs sm:text-sm">
                            {msg.content}
                          </div>
                        ) : (
                          <div className="w-full p-4 rounded-2xl border border-slate-200 bg-[#F8F9FB] space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="truncate">
                                {msg.providerUsed} · {msg.contextSummary}
                              </span>
                              {msg.content && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyText(msg.id, msg.content)
                                  }
                                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 shrink-0 cursor-pointer"
                                >
                                  {copiedId === msg.id ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>

                            {msg.error ? (
                              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3 space-y-2">
                                <p>{msg.error}</p>
                                <button
                                  type="button"
                                  onClick={() => setIsSettingsOpen(true)}
                                  className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                                >
                                  Open API Key &amp; Provider Settings →
                                </button>
                              </div>
                            ) : (
                              <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                                {msg.content ||
                                  (msg.isStreaming ? "Generating guidance…" : "")}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Quick Chips + Chat Input */}
                <div className="p-4 border-t border-slate-200 bg-white space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_CHIPS.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        disabled={isStreaming}
                        onClick={() => triggerCopilot(chip.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-[#2563EB] hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleChatSubmit}
                    className="flex items-center gap-2"
                  >
                    <input
                      ref={chatInputRef}
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask follow-up or custom prompt… (⌘ \)"
                      className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#F8F9FB] border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
                    />
                    {isStreaming ? (
                      <button
                        type="button"
                        onClick={handleStopStreaming}
                        aria-label="Stop streaming"
                        className="p-2.5 rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors shrink-0 cursor-pointer"
                      >
                        <Square className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={!chatInput.trim()}
                        aria-label="Send message"
                        className="cluely-cta p-2.5 rounded-xl text-white disabled:opacity-40 transition-all shrink-0 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    )}
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Playbooks Tab */}
          {activeTab === "playbooks" && (
            <div className="max-w-5xl mx-auto p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Custom Playbooks &amp; Knowledge Bases
                  </h2>
                  <p className="text-sm text-slate-600">
                    Inject pricing sheets, objection rules, or technical specs into every live response.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPlaybookEditor()}
                  className="cluely-cta inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Playbook</span>
                </button>
              </div>

              {(editingPlaybook || newPlaybookMode) && (
                <form
                  onSubmit={handleSavePlaybook}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {editingPlaybook ? "Edit Playbook" : "Create Playbook"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlaybook(null);
                        setNewPlaybookMode(false);
                      }}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        required
                        value={pbTitle}
                        onChange={(e) => setPbTitle(e.target.value)}
                        placeholder="e.g., Series A Investor Pitch"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Category
                      </label>
                      <input
                        type="text"
                        value={pbCategory}
                        onChange={(e) => setPbCategory(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      System Guidance
                    </label>
                    <textarea
                      rows={2}
                      value={pbPrompt}
                      onChange={(e) => setPbPrompt(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Knowledge Base Facts &amp; Talking Points
                    </label>
                    <textarea
                      rows={4}
                      value={pbKnowledge}
                      onChange={(e) => setPbKnowledge(e.target.value)}
                      placeholder="Paste product specs, pricing tiers, or security certifications…"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="cluely-cta px-5 py-2 text-sm font-medium text-white rounded-lg cursor-pointer"
                    >
                      Save Playbook
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {playbooks.map((pb) => {
                  const isActive = pb.id === activePlaybook?.id;
                  return (
                    <div
                      key={pb.id}
                      className={`p-5 bg-white rounded-2xl border flex flex-col justify-between gap-4 ${
                        isActive ? "border-[#2563EB]" : "border-slate-200"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                          <span>{pb.category}</span>
                          {isActive && (
                            <span className="font-semibold text-[#2563EB]">
                              Active
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-semibold text-slate-950 mb-2">
                          {pb.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed mb-3">
                          {pb.systemPrompt}
                        </p>
                        <pre className="text-[11px] font-mono text-slate-600 bg-[#F8F9FB] border border-slate-100 rounded-xl p-3 whitespace-pre-wrap max-h-28 overflow-y-auto">
                          {pb.knowledgeBase}
                        </pre>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePlaybookId(pb.id);
                            setActiveTab("copilot");
                          }}
                          className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                        >
                          Use in Live Copilot
                        </button>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openPlaybookEditor(pb)}
                            className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Edit
                          </button>
                          {playbooks.length > 1 && (
                            <button
                              type="button"
                              onClick={() => deletePlaybook(pb.id)}
                              aria-label={`Delete ${pb.title}`}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Meeting Recaps Tab */}
          {activeTab === "recaps" && (
            <div className="max-w-4xl mx-auto p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Meeting Recaps &amp; Follow-Ups
                  </h2>
                  <p className="text-sm text-slate-600">
                    Structured summaries, action items, and follow-up emails extracted from your live transcript.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isGeneratingRecap || transcript.length === 0}
                  onClick={handleGenerateRecap}
                  className="cluely-cta px-4 py-2 text-sm font-medium text-white rounded-xl disabled:opacity-50 cursor-pointer"
                >
                  {isGeneratingRecap
                    ? "Generating Recap…"
                    : "Generate Recap from Current Call"}
                </button>
              </div>

              {recapError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {recapError}
                </div>
              )}

              {recaps.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    No recaps saved yet
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Generate a structured recap from your active transcript to capture decisions, action owners, and a ready-to-send follow-up email.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {recaps.map((recap) => {
                    const md = [
                      `# ${recap.title}`,
                      `Generated: ${recap.createdAt}`,
                      "",
                      `## Summary\n${recap.summary}`,
                      "",
                      `## Key Decisions\n${recap.keyDecisions
                        .map((d) => `- ${d}`)
                        .join("\n")}`,
                      "",
                      `## Action Items\n${recap.actionItems
                        .map((a) => `- [${a.priority}] ${a.owner}: ${a.task}`)
                        .join("\n")}`,
                      "",
                      `## Follow-Up Email\n${recap.followUpEmail}`,
                    ].join("\n");

                    return (
                      <article
                        key={recap.id}
                        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                          <div>
                            <h3 className="font-display text-lg font-semibold text-slate-950">
                              {recap.title}
                            </h3>
                            <div className="text-xs text-slate-500 tabular-nums">
                              {recap.createdAt}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyText(recap.id, md)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-800 cursor-pointer"
                            >
                              {copiedId === recap.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Copied Markdown</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy Markdown</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteRecap(recap.id)}
                              aria-label="Delete recap"
                              className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-slate-500 mb-1">
                            Executive Summary
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed">
                            {recap.summary}
                          </p>
                        </div>

                        {recap.keyDecisions.length > 0 && (
                          <div>
                            <div className="text-xs font-semibold text-slate-500 mb-1.5">
                              Key Decisions
                            </div>
                            <ul className="space-y-1 text-sm text-slate-700">
                              {recap.keyDecisions.map((d, i) => (
                                <li key={i}>• {d}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {recap.actionItems.length > 0 && (
                          <div>
                            <div className="text-xs font-semibold text-slate-500 mb-2">
                              Action Items
                            </div>
                            <div className="border border-slate-200 rounded-xl overflow-hidden">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-[#F8F9FB] text-slate-500 border-b border-slate-200">
                                  <tr>
                                    <th className="px-3.5 py-2.5 font-medium">Owner</th>
                                    <th className="px-3.5 py-2.5 font-medium">Task</th>
                                    <th className="px-3.5 py-2.5 font-medium text-right">
                                      Priority
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {recap.actionItems.map((item, i) => (
                                    <tr key={i}>
                                      <td className="px-3.5 py-2.5 font-medium text-slate-900">
                                        {item.owner}
                                      </td>
                                      <td className="px-3.5 py-2.5 text-slate-700">
                                        {item.task}
                                      </td>
                                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-600">
                                        {item.priority}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="text-xs font-semibold text-slate-500 mb-1.5">
                            Draft Follow-Up Email
                          </div>
                          <pre className="text-xs font-sans text-slate-700 bg-[#F8F9FB] border border-slate-200 rounded-xl p-4 whitespace-pre-wrap leading-relaxed">
                            {recap.followUpEmail}
                          </pre>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Shortcuts & Self-Hosting Tab */}
          {activeTab === "shortcuts" && (
            <div className="max-w-3xl mx-auto p-6 space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-950">
                  Keyboard Shortcuts &amp; Open-Source Configuration
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Control Cluely discreetly without leaving your meeting window, and configure providers in Settings or your self-hosted environment.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
                {[
                  {
                    keys: "⌘ \\ (or Ctrl + \\)",
                    desc: "Focus the Floating HUD or Copilot prompt bar immediately",
                  },
                  {
                    keys: "⌘ ↵ (or Ctrl + Enter)",
                    desc: "Trigger “What should I say?” using current screen + transcript",
                  },
                  {
                    keys: "⌘ ⇧ H (or Ctrl + Shift + H)",
                    desc: "Panic hide/restore the floating overlay (and entire desktop window in .exe)",
                  },
                ].map((sc) => (
                  <div
                    key={sc.keys}
                    className="px-5 py-4 flex items-center justify-between gap-4"
                  >
                    <span className="text-sm text-slate-700">{sc.desc}</span>
                    <kbd className="px-2.5 py-1 text-xs font-mono bg-slate-100 border border-slate-200 rounded-lg text-slate-800 shrink-0">
                      {sc.keys}
                    </kbd>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Custom API Keys vs. Server Environment
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  To use your own OpenRouter (supporting Gemini 2.5 Pro &amp; Flash, Claude, and GPT), OpenAI, or Anthropic keys immediately in the browser, open the Settings modal—keys are stored strictly in your browser’s{" "}
                  <code className="text-xs px-1.5 py-0.5 rounded bg-slate-100">
                    localStorage
                  </code>
                  . Direct Gemini calls can also be configured via <code className="text-xs px-1.5 py-0.5 rounded bg-slate-100">GEMINI_API_KEY</code> in your server .env file.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="cluely-cta px-4 py-2 text-sm font-medium text-white rounded-lg cursor-pointer"
                >
                  Open API Key Settings
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
