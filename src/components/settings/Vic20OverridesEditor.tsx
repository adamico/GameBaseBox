import { useId } from 'react';
import type { Vic20Overrides, Vic20Resolved, Vic20ResolvedValue } from '../../types/vic20';
import { useTranslation } from '../../i18n';
import { Button } from '../ui/Button';
import { Tooltip } from '../ui/Tooltip';

interface Props {
  value: Vic20Overrides;
  onChange: (value: Vic20Overrides) => void;
  scope: 'global' | 'game';
  /** What the launch will use, with this editor's overrides applied. */
  resolved?: Vic20Resolved;
  /** What the launch would use without this editor's overrides: the inherited values. */
  inherited?: Vic20Resolved;
  focusStart?: number;
  onControlFocus?: (index: number) => void;
}

type Translate = (key: string, params?: Record<string, string | number>) => string;
type FieldKey = keyof Vic20Overrides;

const MEMORY_OPTIONS = ['none', '3k', '8k', '16k', '24k', 'all'];

/** Region, Accurate disk drive and Fast disk loading read as they do for the C64; only Memory expansion is the VIC-20's own. */
const fields: { key: FieldKey; labelKey: string; helpKey: string; options: (string | boolean)[] }[] = [
  { key: 'region', labelKey: 'emulation.regionLabel', helpKey: 'emulation.regionHelp', options: ['pal', 'ntsc'] },
  { key: 'memory', labelKey: 'emulation.vic20.memoryLabel', helpKey: 'emulation.vic20.memoryHelp', options: MEMORY_OPTIONS },
  { key: 'trueDrive', labelKey: 'emulation.trueDriveLabel', helpKey: 'emulation.trueDriveHelp', options: [true, false] },
  { key: 'virtualDevices', labelKey: 'emulation.virtualDevicesLabel', helpKey: 'emulation.virtualDevicesHelp', options: [true, false] },
];

const MEMORY_KEYS: Record<string, string> = {
  none: 'emulation.vic20.memoryNone',
  '3k': 'emulation.vic20.memory3k',
  '8k': 'emulation.vic20.memory8k',
  '16k': 'emulation.vic20.memory16k',
  '24k': 'emulation.vic20.memory24k',
  all: 'emulation.vic20.memoryAll',
};

function formatValue(t: Translate, key: FieldKey, value: unknown): string {
  if (typeof value === 'boolean') return t(value ? 'emulation.on' : 'emulation.off');
  if (key === 'memory') {
    const text = String(value).toLowerCase();
    // A list of RAM blocks, as GameBase writes it, when no named size fits.
    return MEMORY_KEYS[text] ? t(MEMORY_KEYS[text]) : t('emulation.vic20.memoryBlocks', { blocks: text });
  }
  return String(value).toUpperCase();
}

/** Plain-language names for the sources reported by `get_vic20_launch_settings`. */
const SOURCE_KEYS: Record<string, string> = {
  'Game override': 'emulation.sourceGame',
  'Global override': 'emulation.sourceGlobal',
  GEMUS: 'emulation.sourceScript',
  Database: 'emulation.sourceDatabase',
  'Database (unexpanded)': 'emulation.sourceDatabase',
  'Derived from true-drive': 'emulation.sourceDerived',
};

/** The value and its source, named once: an emulator default has no value of its own to name. */
function effectiveLine(t: Translate, key: FieldKey, effective: Vic20ResolvedValue<unknown>): string {
  if (effective.value == null) return t('emulation.effectiveEmulatorDefault');
  const sourceKey = SOURCE_KEYS[effective.source];
  return t('emulation.effective', { value: formatValue(t, key, effective.value), source: sourceKey ? t(sourceKey) : effective.source });
}

function defaultOptionLabel(t: Translate, scope: Props['scope'], key: FieldKey, inherited?: Vic20ResolvedValue<unknown>): string {
  if (scope === 'global') return t('emulation.automatic');
  if (!inherited) return t('emulation.inheritedUnknown');
  return t('emulation.inherited', { value: inherited.value == null ? t('emulation.emulatorChoice') : formatValue(t, key, inherited.value) });
}

export function Vic20OverridesEditor({ value, onChange, scope, resolved, inherited, focusStart = 40, onControlFocus }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const hasOverrides = Object.keys(value).length > 0;
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-bold text-theme-text">{t(scope === 'global' ? 'emulation.globalLegend' : 'emulation.gameLegend')}</legend>
      <p className="text-xs leading-relaxed text-theme-text-muted">{t(scope === 'global' ? 'emulation.globalHelp' : 'emulation.gameHelp')}</p>
      {resolved?.cartridge && (
        <p className="rounded-theme border border-theme-outline-variant bg-theme-surface/50 px-3 py-2 text-xs text-theme-text">
          {t('emulation.vic20.cartridge', { slots: resolved.cartridge })}
        </p>
      )}
      {fields.map((field, index) => {
        const effective = resolved?.[field.key];
        const helpId = `${id}-${field.key}-help`;
        const effectiveId = `${id}-${field.key}-effective`;
        return (
          <div key={field.key} className="space-y-1">
            <label htmlFor={`${id}-${field.key}`} className="block text-xs font-semibold text-theme-text">{t(field.labelKey)}</label>
            <p id={helpId} className="text-xs text-theme-text-muted">{t(field.helpKey)}</p>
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
                else Object.assign(next, { [field.key]: ['trueDrive', 'virtualDevices'].includes(field.key) ? selected === 'true' : selected });
                onChange(next);
              }}
            >
              <option value="">{defaultOptionLabel(t, scope, field.key, inherited?.[field.key])}</option>
              {field.options.map(option => <option key={String(option)} value={String(option)}>{formatValue(t, field.key, option)}</option>)}
            </select>
            {effective && <p id={effectiveId} className="text-xs text-theme-text-muted">{effectiveLine(t, field.key, effective)}</p>}
          </div>
        );
      })}
      {/* aria-disabled, not disabled: the button still answers hover and focus
          with a tooltip saying why there is nothing to reset. */}
      <Tooltip content={hasOverrides ? '' : t('emulation.nothingToReset')}>
        <Button
          variant="destructive"
          aria-disabled={hasOverrides ? undefined : true}
          className={`focus-idx-${focusStart + fields.length}`}
          onClick={() => { if (hasOverrides) onChange({}); }}
        >
          {t('emulation.reset')}
        </Button>
      </Tooltip>
      {resolved && resolved.warnings.length > 0 && <div role="status" className="space-y-1 text-xs text-theme-text-muted">{resolved.warnings.map((warning, index) => <p key={index}>{warning}</p>)}</div>}
    </fieldset>
  );
}
