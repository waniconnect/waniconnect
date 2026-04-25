import { Heart, Users, Star, BookOpen, MapPin } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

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
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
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
  const PRESET_HOBBIES = [
    'Reading', 'Cooking', 'Travelling', 'Music', 'Sports', 'Gardening',
    'Fitness / Gym', 'Photography', 'Painting / Art', 'Movies', 'Gaming',
    'Social Work', 'Writing', 'Dancing', 'Yoga / Meditation', 'Hiking / Trekking',
    'Cycling', 'Swimming', 'Baking', 'DIY / Crafts', 'Bird Watching', 'Astronomy',
    'Camping', 'Theatre / Drama', 'Pottery', 'Podcasts / Audiobooks', 'Chess',
    'Calligraphy', 'Volunteering', 'Fashion / Shopping', 'Watching Documentaries',
  ];

  return (
    <div className="space-y-6">

      {/* ── Physical Attributes ── */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <Users className="w-3.5 h-3.5 text-[#6C5CE7]" />
          </div>
          <span className="text-sm font-bold text-[#1A1A1A]">Physical Attributes</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2"><Label>Complexion</Label><ButtonGroup options={['Very Fair', 'Fair', 'Wheatish', 'Olive', 'Dusky', 'Dark']} value={f.complexion} onChange={(v) => set('complexion', v)} /></div>
          <div><Label>Blood Group</Label><ButtonGroup options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} value={f.bloodGroup} onChange={(v) => set('bloodGroup', v)} /></div>
          <div><Label>Any Disability / Special Needs</Label><ButtonGroup options={['None', 'Hearing', 'Vision', 'Physical', 'Other']} value={f.disability} onChange={(v) => set('disability', v)} /></div>
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* ── Lifestyle & Habits ── */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <Heart className="w-3.5 h-3.5 text-[#6C5CE7]" />
          </div>
          <span className="text-sm font-bold text-[#1A1A1A]">Lifestyle &amp; Habits</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><Label>Diet</Label><ButtonGroup options={['Vegetarian', 'Non-Veg', 'Eggetarian']} value={f.diet} onChange={(v) => set('diet', v)} /></div>
          <div><Label>Exercise / Fitness</Label><ButtonGroup options={['Never', 'Sometimes', 'Regularly']} value={f.exercise} onChange={(v) => set('exercise', v)} /></div>
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* ── Hobbies & Interests ── */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <Star className="w-3.5 h-3.5 text-[#6C5CE7]" />
          </div>
          <span className="text-sm font-bold text-[#1A1A1A]">Hobbies &amp; Interests</span>
        </div>
        <div className="space-y-4">
          <div>
            <Label>Hobbies <span className="text-[#9CA3AF] font-normal">(Select all that apply)</span></Label>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {PRESET_HOBBIES.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => toggleHobby(h)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                    hobbies.includes(h)
                      ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
                      : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
                  }`}
                >
                  {h}
                </button>
              ))}
              {/* Custom hobbies added by user */}
              {hobbies.filter((h) => !PRESET_HOBBIES.includes(h)).map((h) => (
                <span key={h} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#6C5CE7] border border-[#6C5CE7] text-white">
                  {h}
                  <button type="button" onClick={() => setHobbies((prev) => prev.filter((x) => x !== h))} className="ml-0.5 leading-none hover:opacity-70">×</button>
                </span>
              ))}
              {/* Other toggle */}
              <button
                type="button"
                onClick={() => setShowOtherHobbyInput((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  showOtherHobbyInput
                    ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
                    : 'bg-white border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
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
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#6C5CE7] hover:opacity-90 transition-opacity flex-shrink-0"
                >
                  Add
                </button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Favourite Cuisine</Label>
              <input type="text" value={f.favCuisine} onChange={(e) => set('favCuisine', e.target.value)} placeholder="e.g. Maharashtrian, Italian" className={inputCls} />
            </div>
            <div>
              <Label>Favourite Music Genre</Label>
              <input type="text" value={f.favMusic} onChange={(e) => set('favMusic', e.target.value)} placeholder="e.g. Classical, Jazz" className={inputCls} />
            </div>
            <div>
              <Label>Favourite Sports / Activity</Label>
              <input type="text" value={f.favSports} onChange={(e) => set('favSports', e.target.value)} placeholder="e.g. Cricket, Badminton" className={inputCls} />
            </div>
            <div>
              <Label>Languages Known</Label>
              <input type="text" value={f.languagesKnown} onChange={(e) => set('languagesKnown', e.target.value)} placeholder="e.g. Marathi, Hindi, English, German" className={inputCls} />
            </div>
          </div>
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* ── Kundali / Astrological Details ── */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-3.5 h-3.5 text-[#6C5CE7]" />
          </div>
          <span className="text-sm font-bold text-[#1A1A1A]">Kundali / Astrological Details</span>
        </div>
        <div className="space-y-4">
          <div>
            <Label>Birth Name <span className="text-[#9CA3AF] font-normal">(as per records / kundali)</span></Label>
            <input type="text" value={f.birthName} onChange={(e) => set('birthName', e.target.value)} placeholder="Full birth name or birth name initial" className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Birth Place</Label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                <input type="text" value={f.birthPlace} onChange={(e) => set('birthPlace', e.target.value)} placeholder="e.g. Nashik" className={`${inputCls} pl-10`} />
              </div>
            </div>
            <div>
              <Label>Birth Time</Label>
              <input
                type="time"
                value={f.birthTime}
                onChange={(e) => set('birthTime', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <Label>Manglik</Label>
              <ButtonGroup options={['Yes', 'No', 'Partial', 'Do not know']} value={f.manglik} onChange={(v) => set('manglik', v)} />
            </div>
            <div>
              <Label>Kundali Available</Label>
              <ButtonGroup options={['Yes', 'No', 'Can arrange']} value={f.kundaliAvailable} onChange={(v) => set('kundaliAvailable', v)} />
            </div>
            <div>
              <Label>Rashi (Moon Sign)</Label>
              <Select value={f.rashi} onValueChange={(v) => set('rashi', v)}>
                <SelectTrigger><SelectValue placeholder="Select Rashi" /></SelectTrigger>
                <SelectContent>
                  {['Mesh (Aries)', 'Vrishabh (Taurus)', 'Mithun (Gemini)', 'Kark (Cancer)', 'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchik (Scorpio)', 'Dhanu (Sagittarius)', 'Makar (Capricorn)', 'Kumbh (Aquarius)', 'Meen (Pisces)'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Nakshatra (Birth Star)</Label>
              <Select value={f.nakshatra} onValueChange={(v) => set('nakshatra', v)}>
                <SelectTrigger><SelectValue placeholder="Select Nakshatra" /></SelectTrigger>
                <SelectContent>
                  {['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
