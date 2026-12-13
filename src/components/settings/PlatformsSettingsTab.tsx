import { PLATFORM_PROFILES } from '../../lib/platform-capabilities';
import type { PlatformId } from '../../types/platform';
import { useTranslation } from '../../i18n/I18nContext';
import { Button } from '../ui/Button';
import { PathsSettingsTab } from './PathsSettingsTab';
import type { ContentNavProps, EditableSettings } from './types';

interface PlatformsSettingsTabProps extends ContentNavProps {
  draft: EditableSettings;
  setField: <K extends keyof EditableSettings>(key: K, value: EditableSettings[K]) => void;
  importedPlatformIds: PlatformId[];
  selectedPlatformId: PlatformId;
  onSelectPlatform: (platformId: PlatformId) => void;
  onBrowseDirectory: () => Promise<string | null>;
  onBrowseFile: () => Promise<string | null>;
  onBrowseRetroArchCore: () => Promise<string | null>;
  onRequestReimport?: (platformId: PlatformId) => void;
}

/** Focus indices of the Platform list: above every index the paths use. */
const PLATFORM_FOCUS_START = 100;

/** The one Platforms category: the imported Platforms, then the chosen one's paths and Reimport. */
export function PlatformsSettingsTab({
  importedPlatformIds,
  selectedPlatformId,
  onSelectPlatform,
  ...pathsProps
}: PlatformsSettingsTabProps) {
  const { t } = useTranslation();
  const { isFocused } = pathsProps;

  return (
    <div className="flex flex-col gap-6">
      <ul aria-label={t('settings.importedPlatforms')} className="flex flex-wrap gap-2">
        {importedPlatformIds.map((platformId, idx) => (
          <li key={platformId}>
            <Button
              variant="toggle"
              size="sm"
              pressed={platformId === selectedPlatformId}
              onClick={() => onSelectPlatform(platformId)}
              className={`focus-idx-${PLATFORM_FOCUS_START + idx} ${
                isFocused(PLATFORM_FOCUS_START + idx) ? 'outline-solid outline-2 outline-offset-2 outline-theme-primary' : ''
              }`}
            >
              {PLATFORM_PROFILES[platformId].displayName}
            </Button>
          </li>
        ))}
      </ul>
      <PathsSettingsTab key={selectedPlatformId} platformId={selectedPlatformId} {...pathsProps} />
    </div>
  );
}
