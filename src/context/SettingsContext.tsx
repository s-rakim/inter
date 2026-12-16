import React, { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_PLAYBOOKS } from "../data/presets";
import {
  AppSettings,
  ByokProviderId,
  CluelyDesktopBridge,
  MeetingRecap,
  Playbook,
  ProviderId,
  ProviderStatus,
} from "../types/cluely";

const SETTINGS_STORAGE_KEY = "cluely_open_settings_v1";
const PLAYBOOKS_STORAGE_KEY = "cluely_open_playbooks_v1";
const RECAPS_STORAGE_KEY = "cluely_open_recaps_v1";

const DEFAULT_SETTINGS: AppSettings = {
  activeProvider: "gemini",
  activeModel: "gemini-4-hydrogen",
  thinkingLevel: "low",
  hudOpacity: 92,
  hudFloatingEnabled: true,
  includeScreenContext: true,
  anonymousMode: true,
  contentProtection: true,
  skipTaskbar: true,
  alwaysOnTop: true,
  customKeys: {
    openai: "",
    anthropic: "",
    openrouter: "",
  },
};

const FALLBACK_PROVIDERS: ProviderStatus[] = [
  {
    id: "gemini",
    name: "Google Gemini (Server .env)",
    envVar: "GEMINI_API_KEY",
    configuredOnServer: true,
    supportsBrowserKey: false,
    models: [
      { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen (Server .env)" },
      { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite (Server .env)" },
    ],
  },
  {
    id: "openrouter",
    name: "OpenRouter (Gemini & Multi-Model)",
    envVar: "OPENROUTER_API_KEY",
    configuredOnServer: false,
    supportsBrowserKey: true,
    models: [
      { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash (via OpenRouter)" },
      { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro (via OpenRouter)" },
      { id: "google/gemini-2.0-flash-001", label: "Gemini 2.0 Flash (via OpenRouter)" },
      { id: "anthropic/claude-sonnet-4", label: "Claude Sonnet 4 (via OpenRouter)" },
      { id: "openai/gpt-4o", label: "GPT-4o (via OpenRouter)" },
      { id: "openai/gpt-4o-mini", label: "GPT-4o Mini (via OpenRouter)" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    envVar: "OPENAI_API_KEY",
    configuredOnServer: false,
    supportsBrowserKey: true,
    models: [
      { id: "gpt-4o", label: "GPT-4o (Multimodal)" },
      { id: "gpt-4o-mini", label: "GPT-4o Mini (Fast)" },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    envVar: "ANTHROPIC_API_KEY",
    configuredOnServer: false,
    supportsBrowserKey: true,
    models: [
      { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4" },
      { id: "claude-3-5-haiku-latest", label: "Claude 3.5 Haiku" },
    ],
  },
];

function getDesktopBridge(): CluelyDesktopBridge | undefined {
  return (window as unknown as { cluelyDesktop?: CluelyDesktopBridge })
    .cluelyDesktop;
}

interface SettingsContextValue {
  settings: AppSettings;
  providers: ProviderStatus[];
  playbooks: Playbook[];
  recaps: MeetingRecap[];
  isDesktopApp: boolean;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  setCustomKey: (provider: ByokProviderId, value: string) => void;
  clearCustomKey: (provider: ByokProviderId) => void;
  setProviderAndDefaultModel: (provider: ProviderId) => void;
  isProviderReady: (provider: ProviderId) => boolean;
  getActiveCustomHeaderKey: () => string | undefined;
  addPlaybook: (playbook: Omit<Playbook, "id">) => Playbook;
  updatePlaybook: (playbook: Playbook) => void;
  deletePlaybook: (id: string) => void;
  saveRecap: (recap: Omit<MeetingRecap, "id" | "createdAt">) => MeetingRecap;
  deleteRecap: (id: string) => void;
  eraseSessionData: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const stored = loadStoredJson<Partial<AppSettings>>(SETTINGS_STORAGE_KEY, {});
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      customKeys: {
        ...DEFAULT_SETTINGS.customKeys,
        ...(stored.customKeys || {}),
      },
    };
  });

  const [playbooks, setPlaybooks] = useState<Playbook[]>(() => {
    const stored = loadStoredJson<Playbook[]>(PLAYBOOKS_STORAGE_KEY, []);
    return stored.length > 0 ? stored : DEFAULT_PLAYBOOKS;
  });

  const [recaps, setRecaps] = useState<MeetingRecap[]>(() =>
    loadStoredJson<MeetingRecap[]>(RECAPS_STORAGE_KEY, [])
  );

  const [providers, setProviders] = useState<ProviderStatus[]>(FALLBACK_PROVIDERS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const isDesktopApp = Boolean(getDesktopBridge()?.isDesktop);

  // Sync window title & Electron native stealth flags
  useEffect(() => {
    document.title = settings.anonymousMode
      ? "Notes"
      : "Cluely — Open-Source Invisible AI Meeting Assistant";

    const bridge = getDesktopBridge();
    if (bridge?.setStealthSettings) {
      bridge
        .setStealthSettings({
          contentProtection: settings.contentProtection,
          skipTaskbar: settings.skipTaskbar,
          alwaysOnTop: settings.alwaysOnTop,
          anonymousTitle: settings.anonymousMode,
        })
        .catch(() => {});
    }
  }, [
    settings.anonymousMode,
    settings.contentProtection,
    settings.skipTaskbar,
    settings.alwaysOnTop,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PLAYBOOKS_STORAGE_KEY, JSON.stringify(playbooks));
    } catch {
      // Ignore storage quota errors
    }
  }, [playbooks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECAPS_STORAGE_KEY, JSON.stringify(recaps));
    } catch {
      // Ignore storage quota errors
    }
  }, [recaps]);

  useEffect(() => {
    let active = true;
    fetch("/api/providers")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.providers?.length) {
          setProviders(data.providers);
        }
      })
      .catch(() => {
        // Keep fallback metadata
      });
    return () => {
      active = false;
    };
  }, []);

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const setCustomKey = (provider: ByokProviderId, value: string) => {
    setSettings((prev) => ({
      ...prev,
      customKeys: {
        ...prev.customKeys,
        [provider]: value.trim(),
      },
    }));
  };

  const clearCustomKey = (provider: ByokProviderId) => {
    setSettings((prev) => ({
      ...prev,
      customKeys: {
        ...prev.customKeys,
        [provider]: "",
      },
    }));
  };

  const setProviderAndDefaultModel = (provider: ProviderId) => {
    const meta = providers.find((p) => p.id === provider);
    const defaultModel = meta?.models?.[0]?.id || "gemini-4-hydrogen";
    setSettings((prev) => ({
      ...prev,
      activeProvider: provider,
      activeModel: defaultModel,
    }));
  };

  const isProviderReady = (provider: ProviderId): boolean => {
    const serverMeta = providers.find((p) => p.id === provider);
    if (serverMeta?.configuredOnServer) return true;
    if (provider === "gemini") return false;
    return Boolean(settings.customKeys[provider]?.trim());
  };

  const getActiveCustomHeaderKey = (): string | undefined => {
    if (settings.activeProvider === "gemini") return undefined;
    const key = settings.customKeys[settings.activeProvider]?.trim();
    return key || undefined;
  };

  const addPlaybook = (input: Omit<Playbook, "id">): Playbook => {
    const created: Playbook = {
      ...input,
      id: `pb-${Date.now()}`,
    };
    setPlaybooks((prev) => [created, ...prev]);
    return created;
  };

  const updatePlaybook = (updated: Playbook) => {
    setPlaybooks((prev) => prev.map((pb) => (pb.id === updated.id ? updated : pb)));
  };

  const deletePlaybook = (id: string) => {
    setPlaybooks((prev) => {
      const next = prev.filter((pb) => pb.id !== id);
      return next.length > 0 ? next : DEFAULT_PLAYBOOKS;
    });
  };

  const saveRecap = (input: Omit<MeetingRecap, "id" | "createdAt">): MeetingRecap => {
    const created: MeetingRecap = {
      ...input,
      id: `recap-${Date.now()}`,
      createdAt: new Date().toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setRecaps((prev) => [created, ...prev]);
    return created;
  };

  const deleteRecap = (id: string) => {
    setRecaps((prev) => prev.filter((r) => r.id !== id));
  };

  const eraseSessionData = () => {
    setRecaps([]);
    try {
      window.localStorage.removeItem(RECAPS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        providers,
        playbooks,
        recaps,
        isDesktopApp,
        isSettingsOpen,
        setIsSettingsOpen,
        updateSettings,
        setCustomKey,
        clearCustomKey,
        setProviderAndDefaultModel,
        isProviderReady,
        getActiveCustomHeaderKey,
        addPlaybook,
        updatePlaybook,
        deletePlaybook,
        saveRecap,
        deleteRecap,
        eraseSessionData,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }
  return ctx;
}
