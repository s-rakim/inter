import React, { useEffect, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, ShieldCheck, Trash2, X } from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { ByokProviderId, ProviderId } from "../types/cluely";

export function SettingsModal() {
  const {
    settings,
    providers,
    isDesktopApp,
    isSettingsOpen,
    setIsSettingsOpen,
    updateSettings,
    setCustomKey,
    clearCustomKey,
    setProviderAndDefaultModel,
    isProviderReady,
    eraseSessionData,
  } = useSettings();

  const [revealedKeys, setRevealedKeys] = useState<Record<ByokProviderId, boolean>>({
    openai: false,
    anthropic: false,
    openrouter: false,
  });

  const [draftKeys, setDraftKeys] = useState<Record<ByokProviderId, string>>({
    openai: settings.customKeys.openai,
    anthropic: settings.customKeys.anthropic,
    openrouter: settings.customKeys.openrouter,
  });

  const [savedNotice, setSavedNotice] = useState<ByokProviderId | null>(null);

  useEffect(() => {
    if (!isSettingsOpen) return;
    setDraftKeys(settings.customKeys);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSettingsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSettingsOpen, settings.customKeys, setIsSettingsOpen]);

  if (!isSettingsOpen) return null;

  const activeProviderMeta = providers.find((p) => p.id === settings.activeProvider);

  const handleSaveKey = (providerId: ByokProviderId) => {
    setCustomKey(providerId, draftKeys[providerId]);
    setSavedNotice(providerId);
    setTimeout(() => setSavedNotice(null), 1600);
  };

  const handleClearKey = (providerId: ByokProviderId) => {
    clearCustomKey(providerId);
    setDraftKeys((prev) => ({ ...prev, [providerId]: "" }));
  };

  const byokProviders: Array<{
    id: ByokProviderId;
    label: string;
    placeholder: string;
  }> = [
    {
      id: "openrouter",
      label: "OpenRouter API Key (Supports Gemini 2.5 Pro & Flash, Claude, GPT)",
      placeholder: "sk-or-...",
    },
    { id: "openai", label: "OpenAI API Key", placeholder: "sk-..." },
    { id: "anthropic", label: "Anthropic API Key", placeholder: "sk-ant-..." },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsSettingsOpen(false);
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold text-slate-950"
            >
              AI Providers, API Keys &amp; HUD Settings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select your AI provider. OpenRouter (Gemini models), OpenAI, and Anthropic keys are saved in your browser&apos;s localStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            aria-label="Close settings"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-7">
          {/* Active Provider & Model Selection */}
          <section className="space-y-4">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Active Copilot Provider
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {providers.map((provider) => {
                const selected = settings.activeProvider === provider.id;
                const ready = isProviderReady(provider.id);
                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => setProviderAndDefaultModel(provider.id as ProviderId)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? "border-[#2563EB] bg-blue-50/50 ring-1 ring-[#2563EB]/25"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {provider.name}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          ready ? "text-emerald-700" : "text-slate-500"
                        }`}
                      >
                        {ready ? "Ready" : "Key needed"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {provider.id === "gemini"
                        ? "Configured via GEMINI_API_KEY in server .env"
                        : provider.id === "openrouter"
                        ? "Use any Gemini, Claude, or GPT model"
                        : provider.configuredOnServer
                        ? "Configured on server .env"
                        : "Uses your localStorage key"}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Model + Reasoning Depth */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label
                  htmlFor="active-model-select"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Model
                </label>
                <select
                  id="active-model-select"
                  value={settings.activeModel}
                  onChange={(e) => updateSettings({ activeModel: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#2563EB]"
                >
                  {(activeProviderMeta?.models || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="thinking-level-select"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Reasoning Speed (Gemini)
                </label>
                <select
                  id="thinking-level-select"
                  value={settings.thinkingLevel}
                  onChange={(e) =>
                    updateSettings({
                      thinkingLevel: e.target.value as "low" | "medium" | "high",
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="low">Low Thinking — Fastest Live Call Response</option>
                  <option value="medium">Medium — Balanced Depth</option>
                  <option value="high">High — Deep Technical Analysis</option>
                </select>
              </div>
            </div>
          </section>

          {/* Custom BYOK Keys Stored in localStorage */}
          <section className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-500" />
                  <span>Custom Third-Party API Keys (localStorage)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Keys entered below stay in your browser’s local storage and are only forwarded per-request to our proxy—never written to disk or databases.
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-700 shrink-0">
                <ShieldCheck className="w-4 h-4" />
                <span>Browser-local</span>
              </div>
            </div>

            <div className="space-y-3">
              {byokProviders.map((item) => {
                const isStored = Boolean(settings.customKeys[item.id]?.trim());
                const revealed = revealedKeys[item.id];
                const isSaved = savedNotice === item.id;

                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-[#F8F9FB] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`key-input-${item.id}`}
                        className="text-xs font-semibold text-slate-800"
                      >
                        {item.label}
                      </label>
                      <span className="text-[11px] font-medium text-slate-500">
                        {isStored ? "Saved in localStorage" : "Not set"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <input
                          id={`key-input-${item.id}`}
                          type={revealed ? "text" : "password"}
                          autoComplete="off"
                          value={draftKeys[item.id]}
                          onChange={(e) =>
                            setDraftKeys((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder={item.placeholder}
                          className="w-full pl-3 pr-9 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#2563EB]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedKeys((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          aria-label={revealed ? "Hide key" : "Show key"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {revealed ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSaveKey(item.id)}
                        className="px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                      >
                        {isSaved ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <span>Save Key</span>
                        )}
                      </button>

                      {isStored && (
                        <button
                          type="button"
                          onClick={() => handleClearKey(item.id)}
                          aria-label={`Clear ${item.label}`}
                          className="p-2 text-slate-500 hover:text-rose-600 bg-white border border-slate-200 rounded-lg transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* HUD & Context Preferences */}
          <section className="pt-5 border-t border-slate-200 space-y-4">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Overlay &amp; Context Controls
            </h3>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Floating HUD Overlay
                  </div>
                  <div className="text-xs text-slate-500">
                    Show the draggable dark overlay inside the call stage
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.hudFloatingEnabled}
                  onChange={(e) =>
                    updateSettings({ hudFloatingEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#2563EB]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Include Screen Frame Vision
                  </div>
                  <div className="text-xs text-slate-500">
                    Attach the active shared screen image or slide context with every prompt
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.includeScreenContext}
                  onChange={(e) =>
                    updateSettings({ includeScreenContext: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#2563EB]"
                />
              </label>

              <div className="p-3 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium text-slate-900">HUD Opacity</span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {settings.hudOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={65}
                  max={100}
                  value={settings.hudOpacity}
                  onChange={(e) =>
                    updateSettings({ hudOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>
          </section>

          {/* Stealth & Anonymity */}
          <section className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Stealth &amp; Screen-Capture Protection
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isDesktopApp
                    ? "Desktop .exe active: OS-level capture exclusion (WDA_EXCLUDEFROMCAPTURE) and taskbar hiding are enabled."
                    : "Browser mode: Tab titles and HUD branding are masked. Use the Windows .exe build for OS-level capture exclusion across Zoom, Teams, OBS, and Snipping Tool."}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Anonymous Window Title &amp; Neutral HUD
                  </div>
                  <div className="text-xs text-slate-500">
                    Masks tab/window title as “Notes” and hides brand/model labels
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.anonymousMode}
                  onChange={(e) =>
                    updateSettings({ anonymousMode: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#2563EB]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Exclude from OS Screen Capture (.exe)
                  </div>
                  <div className="text-xs text-slate-500">
                    Applies Windows display affinity protection so screen shares see right through the window
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.contentProtection}
                  onChange={(e) =>
                    updateSettings({ contentProtection: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#2563EB]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Hide from Taskbar &amp; Alt+Tab (.exe)
                  </div>
                  <div className="text-xs text-slate-500">
                    Keeps the desktop window invisible in taskbars and window switchers
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.skipTaskbar}
                  onChange={(e) =>
                    updateSettings({ skipTaskbar: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#2563EB]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Always on Top Overlay (.exe)
                  </div>
                  <div className="text-xs text-slate-500">
                    Keeps the window floating above full-screen presentations · Toggle hide anytime with Ctrl+Shift+H
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.alwaysOnTop}
                  onChange={(e) =>
                    updateSettings({ alwaysOnTop: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#2563EB]"
                />
              </label>

              <div className="pt-1 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Wipe saved meeting recaps from this browser
                </span>
                <button
                  type="button"
                  onClick={eraseSessionData}
                  className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                >
                  Erase Saved Recaps
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-[#F8F9FB] flex justify-end">
          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            className="cluely-cta px-5 py-2 text-sm font-medium text-white rounded-lg cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
