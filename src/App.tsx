/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { SettingsProvider } from "./context/SettingsContext";
import { LandingPage } from "./components/LandingPage";
import { CopilotWorkspace } from "./components/CopilotWorkspace";
import { SettingsModal } from "./components/SettingsModal";

export default function App() {
  const [view, setView] = useState<"landing" | "workspace">("landing");
  const [launchScenarioId, setLaunchScenarioId] = useState<string | undefined>(
    undefined
  );
  const [launchPlaybookId, setLaunchPlaybookId] = useState<string | undefined>(
    undefined
  );

  const handleLaunchWorkspace = (scenarioId?: string, playbookId?: string) => {
    setLaunchScenarioId(scenarioId);
    setLaunchPlaybookId(playbookId);
    setView("workspace");
    window.scrollTo({ top: 0 });
  };

  return (
    <SettingsProvider>
      {view === "landing" ? (
        <LandingPage onLaunchWorkspace={handleLaunchWorkspace} />
      ) : (
        <CopilotWorkspace
          initialScenarioId={launchScenarioId}
          initialPlaybookId={launchPlaybookId}
          onBackToLanding={() => setView("landing")}
        />
      )}
      <SettingsModal />
    </SettingsProvider>
  );
}
