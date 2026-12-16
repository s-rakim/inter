import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  EyeOff,
  GripHorizontal,
  Minimize2,
  Maximize2,
  Send,
  Square,
  X,
} from "lucide-react";
import { AssistantMessage, CopilotActionType } from "../types/cluely";

interface FloatingHudProps {
  visible: boolean;
  screenShareHiddenPreview: boolean;
  anonymousMode?: boolean;
  opacity: number;
  isStreaming: boolean;
  latestMessage: AssistantMessage | null;
  activeModel: string;
  hasScreenContext: boolean;
  transcriptCount: number;
  onTriggerAction: (action: CopilotActionType, customPrompt?: string) => void;
  onStopStreaming: () => void;
  onClose: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

const HUD_ACTIONS: Array<{ id: CopilotActionType; label: string }> = [
  { id: "what_to_say", label: "What should I say?" },
  { id: "follow_ups", label: "Follow-up questions" },
  { id: "fact_check", label: "Fact-check screen" },
  { id: "handle_objection", label: "Handle objection" },
  { id: "summarize", label: "Summarize" },
];

export function FloatingHud({
  visible,
  screenShareHiddenPreview,
  anonymousMode = true,
  opacity,
  isStreaming,
  latestMessage,
  activeModel,
  hasScreenContext,
  transcriptCount,
  onTriggerAction,
  onStopStreaming,
  onClose,
  inputRef,
}: FloatingHudProps) {
  const [position, setPosition] = useState({ x: 24, y: 24 });
  const [compact, setCompact] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [copied, setCopied] = useState(false);

  const draggingRef = useRef(false);
  const offsetRef = useRef({ x: 0, y: 0 });
  const hudRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const parent = hudRef.current?.parentElement;
      const maxX = parent ? Math.max(16, parent.clientWidth - 360) : 600;
      const maxY = parent ? Math.max(16, parent.clientHeight - 180) : 400;
      const nextX = Math.min(Math.max(8, e.clientX - offsetRef.current.x), maxX);
      const nextY = Math.min(Math.max(8, e.clientY - offsetRef.current.y), maxY);
      setPosition({ x: nextX, y: nextY });
    };

    const onPointerUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  if (!visible) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    draggingRef.current = true;
    offsetRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isStreaming) return;
    onTriggerAction("custom", prompt.trim());
    setPrompt("");
  };

  const handleCopy = () => {
    if (!latestMessage?.content) return;
    navigator.clipboard?.writeText(latestMessage.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      ref={hudRef}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        opacity: screenShareHiddenPreview ? 0 : opacity / 100,
      }}
      aria-hidden={screenShareHiddenPreview}
      className={`absolute top-0 left-0 z-30 w-[calc(100%-1rem)] sm:w-[410px] rounded-2xl hud-surface text-slate-100 transition-opacity duration-200 ${
        screenShareHiddenPreview ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* Drag Handle Header */}
      <div
        onPointerDown={startDrag}
        className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2 text-xs">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-display font-semibold text-white">
            {anonymousMode ? "Notes" : "Cluely HUD"}
          </span>
          {!anonymousMode && (
            <>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-slate-400 truncate max-w-[140px]">
                {activeModel}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCompact((c) => !c)}
            aria-label={compact ? "Expand HUD" : "Collapse HUD"}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {compact ? (
              <Maximize2 className="w-3.5 h-3.5" />
            ) : (
              <Minimize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide floating HUD"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!compact && (
        <div className="p-3.5 space-y-3">
          {/* Quick Action Chips */}
          <div className="flex flex-wrap gap-1.5">
            {HUD_ACTIONS.map((action) => (
              <button
                key={action.id}
                type="button"
                disabled={isStreaming}
                onClick={() => onTriggerAction(action.id)}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white/8 text-slate-200 hover:bg-[#2563EB] hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {action.label}
              </button>
            ))}
          </div>

          {/* Live Answer Box */}
          <div className="rounded-xl bg-black/35 border border-white/8 p-3 min-h-[108px] max-h-[210px] overflow-y-auto">
            {latestMessage ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    {latestMessage.actionLabel || "Live Guidance"} ·{" "}
                    <span className="font-mono tabular-nums">
                      {latestMessage.timestamp}
                    </span>
                  </span>
                  {latestMessage.content && (
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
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

                {latestMessage.error ? (
                  <p className="text-xs text-rose-300 leading-relaxed">
                    {latestMessage.error}
                  </p>
                ) : (
                  <div className="text-xs sm:text-[13px] text-slate-100 leading-relaxed whitespace-pre-wrap">
                    {latestMessage.content || (isStreaming ? "Thinking…" : "")}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col justify-center text-xs text-slate-400 space-y-1">
                <p className="text-slate-300 font-medium">
                  Ready for live context ({transcriptCount} transcript lines
                  {hasScreenContext ? " + screen frame" : ""})
                </p>
                <p>
                  Click a prompt chip above or press{" "}
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-slate-200">
                    ⌘ \
                  </kbd>{" "}
                  to ask anything silently.
                </p>
              </div>
            )}
          </div>

          {/* Prompt Bar */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask Cluely silently… (⌘ \)"
              className="flex-1 min-w-0 bg-white/8 border border-white/12 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#3B82F6]"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                aria-label="Stop response"
                className="p-2 rounded-lg bg-rose-500/80 hover:bg-rose-500 text-white transition-colors shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!prompt.trim()}
                aria-label="Send prompt"
                className="p-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white transition-colors shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        </div>
      )}

      {screenShareHiddenPreview && (
        <div className="sr-only">
          <EyeOff className="w-3 h-3" />
          Hidden in screen share preview
        </div>
      )}
    </div>
  );
}
