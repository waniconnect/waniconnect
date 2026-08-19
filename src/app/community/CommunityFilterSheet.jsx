import { useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { CommunityBottomSheet } from './CommunityBottomSheet';
import {
  MARITAL_STATUS_OPTIONS,
  COMMUNITY_OPTIONS,
} from '../../config/constants';

const FILTER_TRIGGER_CLASS = 'h-11 w-full text-sm';

export function CommunityFilterSheet({
  open,
  onClose,
  scope,
  peers,
  originManagerId,
  setOriginManagerId,
  genderFilter,
  setGenderFilter,
  maritalFilter,
  setMaritalFilter,
  communityFilter,
  setCommunityFilter,
  completionFilter,
  setCompletionFilter,
  activeFilterCount,
  onClear,
  savedPresets = [],
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
}) {
  const [presetName, setPresetName] = useState('');

  return (
    <CommunityBottomSheet
      open={open}
      onClose={onClose}
      title="Filter referrals"
      description="Narrow your list without leaving the page."
      footer={(
        <div className="flex gap-2">
          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="flex-1 h-11 rounded-xl border border-border text-sm font-semibold text-muted-foreground"
            >
              Clear ({activeFilterCount})
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
          >
            Show results
          </button>
        </div>
      )}
    >
      <div className="space-y-4 pb-2">
        {(scope === 'network' || scope === 'all') && peers.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">Brought by</p>
            <Select
              value={originManagerId || '__all__'}
              onValueChange={(v) => setOriginManagerId(v === '__all__' ? '' : v)}
            >
              <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                <SelectValue placeholder="All communities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All communities</SelectItem>
                {peers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.groupName}{p.isSelf ? ' (you)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Gender</p>
          <Select value={genderFilter || '__all__'} onValueChange={(v) => setGenderFilter(v === '__all__' ? '' : v)}>
            <SelectTrigger className={FILTER_TRIGGER_CLASS}>
              <SelectValue placeholder="All genders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All genders</SelectItem>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Marital status</p>
          <Select value={maritalFilter || '__all__'} onValueChange={(v) => setMaritalFilter(v === '__all__' ? '' : v)}>
            <SelectTrigger className={FILTER_TRIGGER_CLASS}>
              <SelectValue placeholder="All marital status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All marital status</SelectItem>
              {MARITAL_STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Community</p>
          <Select value={communityFilter || '__all__'} onValueChange={(v) => setCommunityFilter(v === '__all__' ? '' : v)}>
            <SelectTrigger className={FILTER_TRIGGER_CLASS}>
              <SelectValue placeholder="All communities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All communities</SelectItem>
              {COMMUNITY_OPTIONS.map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Profile completion</p>
          <Select value={completionFilter} onValueChange={setCompletionFilter}>
            <SelectTrigger className={FILTER_TRIGGER_CLASS}>
              <SelectValue placeholder="Completion" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All profiles</SelectItem>
              <SelectItem value="complete">Complete (≥80%)</SelectItem>
              <SelectItem value="incomplete">Incomplete (&lt;80%)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {savedPresets.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground">Saved filters</p>
            <ul className="space-y-1.5 max-h-36 overflow-y-auto">
              {savedPresets.map((preset) => (
                <li key={preset.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onApplyPreset?.(preset.filters)}
                    className="flex-1 text-left text-sm rounded-lg border border-border px-3 py-2 hover:bg-muted/40 truncate"
                  >
                    {preset.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset?.(preset.id)}
                    className="h-9 w-9 shrink-0 rounded-lg border border-border inline-flex items-center justify-center text-muted-foreground hover:text-destructive"
                    aria-label="Delete preset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {onSavePreset && (
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground inline-flex items-center gap-1">
              <Bookmark className="w-3.5 h-3.5" />
              Save current filters
            </p>
            <div className="flex gap-2">
              <input
                className="flex-1 h-10 rounded-xl border border-border bg-transparent px-3 text-sm"
                placeholder="Preset name (optional)"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  onSavePreset(presetName);
                  setPresetName('');
                }}
                className="h-10 px-3 rounded-xl bg-primary/10 text-primary text-sm font-semibold shrink-0"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </CommunityBottomSheet>
  );
}
