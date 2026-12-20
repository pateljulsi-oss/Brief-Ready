import { RotateCcw } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { PROJECT_TYPES, type ProjectType } from '../types';

export function SettingsPage() {
  const {
    settings,
    settingsSaveMessage,
    settingsErrorMessage,
    updateSettings,
    resetSettings,
  } = useWorkspace();

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="General"
        title="Settings"
        description="Personalise how the BriefReady frontend behaves on this device. Preferences are saved locally in your browser."
        actions={
          <Button variant="secondary" size="sm" onClick={resetSettings}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset defaults</span>
          </Button>
        }
      />

      {settingsSaveMessage ? (
        <SectionNotice tone="success" title="Preferences updated">
          {settingsSaveMessage}
        </SectionNotice>
      ) : null}

      {settingsErrorMessage ? (
        <SectionNotice tone="error" title="Could not save preferences">
          {settingsErrorMessage}
        </SectionNotice>
      ) : null}

      <Card padding="lg" className="space-y-6">
        <div className="space-y-2">
          <label
            htmlFor="display-name-input"
            className="block text-[14px] font-medium text-[#292329]"
          >
            Display name (optional)
          </label>
          <p className="text-[13px] text-[#66605D]">
            Used strictly for the welcome heading on your Overview page.
          </p>
          <input
            id="display-name-input"
            type="text"
            value={settings.displayName}
            maxLength={40}
            onChange={(event) => updateSettings({ displayName: event.target.value })}
            placeholder="e.g. Hannah"
            className="min-h-[42px] w-full max-w-sm rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2 text-[14px] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="space-y-2.5 border-t border-[#EDE6DB] pt-6">
          <label
            htmlFor="default-project-type"
            className="block text-[14px] font-medium text-[#292329]"
          >
            Default project type
          </label>
          <p className="text-[13px] text-[#66605D]">
            Pre-selected when opening a fresh request in the Analyse Request workspace.
          </p>
          <select
            id="default-project-type"
            value={settings.defaultProjectType}
            onChange={(event) =>
              updateSettings({
                defaultProjectType: event.target.value as ProjectType,
              })
            }
            className="min-h-[42px] w-full max-w-xs rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2 text-[14px] text-[#292329] focus:border-[#542846] focus:bg-white focus:outline-none"
          >
            {PROJECT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-4 border-t border-[#EDE6DB] pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <label
                htmlFor="confirm-before-clear"
                className="text-[14px] font-medium text-[#292329]"
              >
                Confirm before clearing editor
              </label>
              <p className="text-[13px] text-[#66605D]">
                Ask for confirmation before erasing text in the Analyse Request
                textarea.
              </p>
            </div>
            <input
              id="confirm-before-clear"
              type="checkbox"
              checked={settings.confirmBeforeClear}
              onChange={(event) =>
                updateSettings({ confirmBeforeClear: event.target.checked })
              }
              className="mt-1 h-5 w-5 shrink-0 accent-[#542846] cursor-pointer"
            />
          </div>

          <div className="flex items-start justify-between gap-4 border-t border-[#EDE6DB] pt-4">
            <div className="space-y-1">
              <label
                htmlFor="relaxed-editor-font"
                className="text-[14px] font-medium text-[#292329]"
              >
                Larger editor reading size
              </label>
              <p className="text-[13px] text-[#66605D]">
                Increase the client request textarea text size for comfortable review of
                long briefs.
              </p>
            </div>
            <input
              id="relaxed-editor-font"
              type="checkbox"
              checked={settings.relaxedEditorFont}
              onChange={(event) =>
                updateSettings({ relaxedEditorFont: event.target.checked })
              }
              className="mt-1 h-5 w-5 shrink-0 accent-[#542846] cursor-pointer"
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
