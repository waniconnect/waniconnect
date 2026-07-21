import { Heart, Users, Star, BookOpen } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue, MultiSelectWithOtherInput,
} from '../../components/ui/select';
import {
  HEIGHTS,
  COMPLEXION_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  DISABILITY_OPTIONS,
  DIET_OPTIONS,
  EXERCISE_OPTIONS,
  SMOKING_OPTIONS,
  DRINKING_OPTIONS,
  PRESET_HOBBIES,
  FAVOURITE_CUISINE_OPTIONS,
  FAVOURITE_MUSIC_OPTIONS,
  FAVOURITE_SPORTS_OPTIONS,
  LANGUAGES_KNOWN_OPTIONS,
  FAVOURITE_MOVIES_OPTIONS,
  FAVOURITE_TRAVEL_OPTIONS,
  PARTNER_PREFERENCE_OPTIONS,
} from '../../../config/constants';
import { SignupSectionCard } from './SignupSectionCard';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-white focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
}

function ButtonGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(value === opt ? '' : opt)}
          aria-pressed={value === opt}
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function SignupStep3({
  f, set,
  hobbies, toggleHobby,
  otherHobbyInput, setOtherHobbyInput,
  showOtherHobbyInput, setShowOtherHobbyInput,
  setHobbies,
}) {
  const physicalComplete = Boolean(f.complexion || f.height || f.bloodGroup || f.disability);
  const lifestyleComplete = Boolean(f.diet || f.exercise || f.smoking || f.drinking);
  const interestsComplete = Boolean(
    hobbies.length
      || f.favCuisine?.length
      || f.favMusic?.length
      || f.favSports?.length
      || f.languagesKnown?.length
      || f.favMovies?.length
      || f.favTravel?.length,
  );
  const preferencesComplete = Boolean(f.expectations?.length);

  return (
    <div className="space-y-3">

      {/* ── Physical Attributes ── */}
      <SignupSectionCard
        icon={Users}
        title="Physical attributes"
        description="Height, complexion, blood group and special needs"
        summary={physicalComplete ? 'Physical details added — tap to review or edit' : undefined}
        complete={physicalComplete}
        defaultOpen
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><Label>Complexion</Label><ButtonGroup options={COMPLEXION_OPTIONS} value={f.complexion} onChange={(v) => set('complexion', v)} /></div>
          <div>
            <Label>Height</Label>
            <Select value={f.height} onValueChange={(v) => set('height', v)}>
              <SelectTrigger><SelectValue placeholder="Select height" /></SelectTrigger>
              <SelectContent>
                {HEIGHTS.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Blood Group</Label><ButtonGroup options={BLOOD_GROUP_OPTIONS} value={f.bloodGroup} onChange={(v) => set('bloodGroup', v)} /></div>
          <div>
            <Label>Any Disability / Special Needs</Label>
            <ButtonGroup
              options={DISABILITY_OPTIONS}
              value={f.disability}
              onChange={(v) => {
                set('disability', v);
                if (v !== 'Other') {
                  set('disabilityOther', '');
                }
              }}
            />
            {f.disability === 'Other' && (
              <input
                type="text"
                value={f.disabilityOther || ''}
                onChange={(e) => set('disabilityOther', e.target.value)}
                placeholder="Please specify special needs"
                className={`${inputCls} mt-2`}
              />
            )}
          </div>
        </div>
      </SignupSectionCard>

      {/* ── Lifestyle & Habits ── */}
      <SignupSectionCard
        icon={Heart}
        title="Lifestyle & habits"
        description="Diet, fitness, smoking and drinking preferences"
        summary={lifestyleComplete ? 'Lifestyle details added — tap to review or edit' : undefined}
        complete={lifestyleComplete}
        defaultOpen={!physicalComplete}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><Label>Diet</Label><ButtonGroup options={DIET_OPTIONS} value={f.diet} onChange={(v) => set('diet', v)} /></div>
          <div><Label>Exercise / Fitness</Label><ButtonGroup options={EXERCISE_OPTIONS} value={f.exercise} onChange={(v) => set('exercise', v)} /></div>
          <div><Label>Smoking</Label><ButtonGroup options={SMOKING_OPTIONS} value={f.smoking} onChange={(v) => set('smoking', v)} /></div>
          <div><Label>Drinking</Label><ButtonGroup options={DRINKING_OPTIONS} value={f.drinking} onChange={(v) => set('drinking', v)} /></div>
        </div>
      </SignupSectionCard>

      {/* ── Hobbies & Interests ── */}
      <SignupSectionCard
        icon={Star}
        title="Hobbies & interests"
        description="Choose what helps matches understand your personality"
        summary={interestsComplete ? `${hobbies.length} hobbies and other interests added` : undefined}
        complete={interestsComplete}
      >
        <div className="space-y-4">
          <div>
            <Label>Hobbies <span className="text-[#9CA3AF] font-normal">(Select all that apply)</span></Label>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {PRESET_HOBBIES.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => toggleHobby(h)}
                  aria-pressed={hobbies.includes(h)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                    hobbies.includes(h)
                      ? 'bg-[#6B1428] border-[#6B1428] text-white'
                      : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'
                  }`}
                >
                  {h}
                </button>
              ))}
              {/* Custom hobbies added by user */}
              {hobbies.filter((h) => !PRESET_HOBBIES.includes(h)).map((h) => (
                <span key={h} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#6B1428] border border-[#6B1428] text-white">
                  {h}
                  <button type="button" onClick={() => setHobbies((prev) => prev.filter((x) => x !== h))} className="ml-0.5 leading-none hover:opacity-70">×</button>
                </span>
              ))}
              {/* Other toggle */}
              <button
                type="button"
                onClick={() => setShowOtherHobbyInput((v) => !v)}
                aria-expanded={showOtherHobbyInput}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  showOtherHobbyInput
                    ? 'bg-[#6B1428] border-[#6B1428] text-white'
                    : 'bg-white border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'
                }`}
              >
                + Other
              </button>
            </div>
            {showOtherHobbyInput && (
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={otherHobbyInput}
                  onChange={(e) => setOtherHobbyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && otherHobbyInput.trim()) {
                      e.preventDefault();
                      const val = otherHobbyInput.trim();
                      setHobbies((prev) => prev.includes(val) ? prev : [...prev, val]);
                      setOtherHobbyInput('');
                    }
                  }}
                  placeholder="Type a hobby and press Add or Enter"
                  className={`${inputCls} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = otherHobbyInput.trim();
                    if (val) {
                      setHobbies((prev) => prev.includes(val) ? prev : [...prev, val]);
                      setOtherHobbyInput('');
                    }
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#6B1428] hover:opacity-90 transition-opacity flex-shrink-0"
                >
                  Add
                </button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Favourite Cuisine</Label>
              <MultiSelectWithOtherInput
                values={Array.isArray(f.favCuisine) ? f.favCuisine : []}
                onValuesChange={(v) => {
                  set('favCuisine', v);
                  if (!v.includes('Other')) set('favCuisineOther', '');
                }}
                options={FAVOURITE_CUISINE_OPTIONS}
                placeholder="Select cuisines"
                otherValue="Other"
                otherInputValue={f.favCuisineOther}
                onOtherInputChange={(v) => set('favCuisineOther', v)}
                otherInputPlaceholder="Add other cuisine"
              />
            </div>
            <div>
              <Label>Favourite Music Genre</Label>
              <MultiSelectWithOtherInput
                values={Array.isArray(f.favMusic) ? f.favMusic : []}
                onValuesChange={(v) => {
                  set('favMusic', v);
                  if (!v.includes('Other')) set('favMusicOther', '');
                }}
                options={FAVOURITE_MUSIC_OPTIONS}
                placeholder="Select music genres"
                otherValue="Other"
                otherInputValue={f.favMusicOther}
                onOtherInputChange={(v) => set('favMusicOther', v)}
                otherInputPlaceholder="Add other music genre"
              />
            </div>
            <div>
              <Label>Favourite Sports / Activity</Label>
              <MultiSelectWithOtherInput
                values={Array.isArray(f.favSports) ? f.favSports : []}
                onValuesChange={(v) => {
                  set('favSports', v);
                  if (!v.includes('Other')) set('favSportsOther', '');
                }}
                options={FAVOURITE_SPORTS_OPTIONS}
                placeholder="Select sports / activities"
                otherValue="Other"
                otherInputValue={f.favSportsOther}
                onOtherInputChange={(v) => set('favSportsOther', v)}
                otherInputPlaceholder="Add other sport or activity"
              />
            </div>
            <div>
              <Label>Languages Known</Label>
              <MultiSelectWithOtherInput
                values={Array.isArray(f.languagesKnown) ? f.languagesKnown : []}
                onValuesChange={(v) => {
                  set('languagesKnown', v);
                  if (!v.includes('Other')) set('languagesKnownOther', '');
                }}
                options={LANGUAGES_KNOWN_OPTIONS}
                placeholder="Select languages"
                otherValue="Other"
                otherInputValue={f.languagesKnownOther}
                onOtherInputChange={(v) => set('languagesKnownOther', v)}
                otherInputPlaceholder="Add other language"
              />
            </div>
            <div>
              <Label>Favourite Movies / Series</Label>
              <MultiSelectWithOtherInput
                values={Array.isArray(f.favMovies) ? f.favMovies : []}
                onValuesChange={(v) => {
                  set('favMovies', v);
                  if (!v.includes('Other')) set('favMoviesOther', '');
                }}
                options={FAVOURITE_MOVIES_OPTIONS}
                placeholder="Select movie / series types"
                otherValue="Other"
                otherInputValue={f.favMoviesOther}
                onOtherInputChange={(v) => set('favMoviesOther', v)}
                otherInputPlaceholder="Add other movie/series preference"
              />
            </div>
            <div>
              <Label>Favourite Travel Destinations</Label>
              <MultiSelectWithOtherInput
                values={Array.isArray(f.favTravel) ? f.favTravel : []}
                onValuesChange={(v) => {
                  set('favTravel', v);
                  if (!v.includes('Other')) set('favTravelOther', '');
                }}
                options={FAVOURITE_TRAVEL_OPTIONS}
                placeholder="Select travel preferences"
                otherValue="Other"
                otherInputValue={f.favTravelOther}
                onOtherInputChange={(v) => set('favTravelOther', v)}
                otherInputPlaceholder="Add other travel preference"
              />
            </div>
          </div>
        </div>
      </SignupSectionCard>

      {/* ── Partner Preferences ── */}
      <SignupSectionCard
        icon={BookOpen}
        title="Partner preferences"
        description="Describe the qualities and values you are looking for"
        summary={preferencesComplete ? `${f.expectations.length} preferences selected` : undefined}
        complete={preferencesComplete}
      >
        <div className="space-y-4">
          <div>
            <Label>What kind of partner are you looking for? <span className="text-[#9CA3AF] font-normal">(Select all that apply)</span></Label>
            <MultiSelectWithOtherInput
              values={f.expectations}
              onValuesChange={(v) => {
                set('expectations', v);
                if (!v.includes('Other')) set('expectationsOther', '');
              }}
              options={PARTNER_PREFERENCE_OPTIONS}
              placeholder="Select preferences"
              otherValue="Other"
              otherInputValue={f.expectationsOther}
              onOtherInputChange={(v) => set('expectationsOther', v)}
              otherInputPlaceholder="Describe what you're looking for..."
            />
          </div>
        </div>
      </SignupSectionCard>
    </div>
  );
}
