import { useId } from 'react';
import type { C64Overrides, C64Resolved, C64ResolvedValue } from '../../types/c64';
import { useTranslation } from '../../i18n';
import { Button } from '../ui/Button';
import { Tooltip } from '../ui/Tooltip';

interface Props {
  value: C64Overrides;
  onChange: (value: C64Overrides) => void;
  scope: 'global' | 'game';
  /** What the launch will use, with this editor's overrides applied. */
  resolved?: C64Resolved;
  /** What the launch would use without this editor's overrides: the inherited values. */
  inherited?: C64Resolved;
  focusStart?: number;
  onControlFocus?: (index: number) => void;
}

type Translate = (key: string, params?: Record<string, string | number>) => string;
type FieldKey = keyof C64Overrides;

const REU_SIZES = [128, 256, 512, 1024, 2048, 4096, 8192, 16384];

const fields: { key: FieldKey; options: (string | number | boolean)[] }[] = [
  { key: 'region', options: ['pal', 'ntsc'] },
  { key: 'trueDrive', options: [true, false] },
  { key: 'virtualDevices', options: [true, false] },
  { key: 'reu', options: [0, ...REU_SIZES] },
  { key: 'rom', options: ['standard', 'swedish', 'danish'] },
];

function formatValue(t: Translate, value: unknown): string {
  if (typeof value === 'boolean') return t(value ? 'emulation.on' : 'emulation.off');
  if (typeof value === 'number') return value ? t('emulation.sizeKb', { size: value }) : t('emulation.off');
  if (value === 'standard') return t('emulation.romStandard');
  if (value === 'swedish') return t('emulation.romSwedish');
  if (value === 'danish') return t('emulation.romDanish');
  return String(value).toUpperCase();
}

/** Plain-language names for the sources reported by `get_c64_launch_settings`. */
const SOURCE_KEYS: Record<string, string> = {
  'Game override': 'emulation.sourceGame',
  'Global override': 'emulation.sourceGlobal',
  GEMUS: 'emulation.sourceScript',
  Database: 'emulation.sourceDatabase',
  'Derived from true-drive': 'emulation.sourceDerived',
};

/** The value and its source, named once: an emulator default has no value of its own to name. */
function effectiveLine(t: Translate, effective: C64ResolvedValue<unknown>): string {
  if (effective.value == null) return t('emulation.effectiveEmulatorDefault');
  const sourceKey = SOURCE_KEYS[effective.source];
  return t('emulation.effective', { value: formatValue(t, effective.value), source: sourceKey ? t(sourceKey) : effective.source });
}

function defaultOptionLabel(t: Translate, scope: Props['scope'], inherited?: C64ResolvedValue<unknown>): string {
  if (scope === 'global') return t('emulation.automatic');
  if (!inherited) return t('emulation.inheritedUnknown');
  return t('emulation.inherited', { value: inherited.value == null ? t('emulation.emulatorChoice') : formatValue(t, inherited.value) });
}

export function C64OverridesEditor({ value, onChange, scope, resolved, inherited, focusStart = 40, onControlFocus }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const hasOverrides = Object.keys(value).length > 0;
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-bold text-theme-text">{t(scope === 'global' ? 'emulation.globalLegend' : 'emulation.gameLegend')}</legend>
      <p className="text-xs leading-relaxed text-theme-text-muted">{t(scope === 'global' ? 'emulation.globalHelp' : 'emulation.gameHelp')}</p>
      {fields.map((field, index) => {
        const effective = resolved?.[field.key];
        const helpId = `${id}-${field.key}-help`;
        const effectiveId = `${id}-${field.key}-effective`;
        return (
          <div key={field.key} className="space-y-1">
            <label htmlFor={`${id}-${field.key}`} className="block text-xs font-semibold text-theme-text">{t(`emulation.${field.key}Label`)}</label>
            <p id={helpId} className="text-xs text-theme-text-muted">{t(`emulation.${field.key}Help`)}</p>
            <select
              id={`${id}-${field.key}`}
              className={`focus-idx-${focusStart + index} min-h-11 w-full rounded-theme border border-theme-outline-variant bg-theme-background pl-3 pr-8 text-sm text-theme-text focus-visible:outline-2 focus-visible:outline-theme-primary`}
              value={value[field.key] == null ? '' : String(value[field.key])}
              onFocus={() => onControlFocus?.(focusStart + index)}
              aria-describedby={effective ? `${helpId} ${effectiveId}` : helpId}
              onKeyDown={event => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(event.key)) event.stopPropagation(); }}
              onChange={event => {
                const next = { ...value };
                const selected = event.target.value;
                if (!selected) delete next[field.key];
                else Object.assign(next, { [field.key]: field.key === 'reu' ? Number(selected) : ['trueDrive', 'virtualDevices'].includes(field.key) ? selected === 'true' : selected });
                onChange(next);
              }}
            >
              <option value="">{defaultOptionLabel(t, scope, inherited?.[field.key])}</option>
              {field.options.map(option => <option key={String(option)} value={String(option)}>{formatValue(t, option)}</option>)}
            </select>
            {effective && <p id={effectiveId} className="text-xs text-theme-text-muted">{effectiveLine(t, effective)}</p>}
          </div>
        );
      })}
      {/* aria-disabled, not disabled: the button still answers hover and focus
          with a tooltip saying why there is nothing to reset. */}
      <Tooltip content={hasOverrides ? '' : t('emulation.nothingToReset')}>
        <Button
          variant="destructive"
          aria-disabled={hasOverrides ? undefined : true}
          className={`focus-idx-${focusStart + 5}`}
          onClick={() => { if (hasOverrides) onChange({}); }}
        >
          {t('emulation.reset')}
        </Button>
      </Tooltip>
      {resolved && resolved.warnings.length > 0 && <div role="status" className="space-y-1 text-xs text-theme-text-muted">{resolved.warnings.map((warning, index) => <p key={index}>{warning}</p>)}</div>}
    </fieldset>
  );
}
