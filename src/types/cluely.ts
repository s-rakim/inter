export type ProviderId = "gemini" | "openai" | "anthropic" | "openrouter";

export type ByokProviderId = "openai" | "anthropic" | "openrouter";

export interface ProviderModel {
  id: string;
  label: string;
}

export interface ProviderStatus {
  id: ProviderId;
  name: string;
  envVar: string;
  configuredOnServer: boolean;
  supportsBrowserKey: boolean;
  models: ProviderModel[];
}

export interface CustomApiKeys {
  openai: string;
  anthropic: string;
  openrouter: string;
}

export interface AppSettings {
  activeProvider: ProviderId;
  activeModel: string;
  thinkingLevel: "low" | "medium" | "high";
  hudOpacity: number;
  hudFloatingEnabled: boolean;
  includeScreenContext: boolean;
  anonymousMode: boolean;
  contentProtection: boolean;
  skipTaskbar: boolean;
  alwaysOnTop: boolean;
  customKeys: CustomApiKeys;
}

export interface CluelyDesktopBridge {
  isDesktop: boolean;
  setStealthSettings: (opts: {
    contentProtection: boolean;
    skipTaskbar: boolean;
    alwaysOnTop: boolean;
    anonymousTitle: boolean;
  }) => Promise<boolean>;
  hideWindow: () => Promise<boolean>;
}

export interface TranscriptLine {
  id: string;
  speaker: string;
  text: string;
  timestamp: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  actionLabel?: string;
  content: string;
  timestamp: string;
  providerUsed?: string;
  contextSummary?: string;
  isStreaming?: boolean;
  error?: string;
}

export interface Playbook {
  id: string;
  title: string;
  category: string;
  systemPrompt: string;
  knowledgeBase: string;
}

export interface ActionItem {
  owner: string;
  task: string;
  priority: string;
}

export interface MeetingRecap {
  id: string;
  title: string;
  createdAt: string;
  summary: string;
  keyDecisions: string[];
  actionItems: ActionItem[];
  followUpEmail: string;
}

export interface CallScenario {
  id: string;
  title: string;
  participantName: string;
  participantRole: string;
  platform: string;
  imageUrl: string;
  screenSlideTitle: string;
  screenSlidePoints: string[];
  screenContextText: string;
  recommendedPlaybookId: string;
  initialTranscript: TranscriptLine[];
  upcomingLines: Omit<TranscriptLine, "id" | "timestamp">[];
}

export type CopilotActionType =
  | "what_to_say"
  | "follow_ups"
  | "fact_check"
  | "handle_objection"
  | "summarize"
  | "custom";
