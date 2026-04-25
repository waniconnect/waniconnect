import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Star, MapPin, Briefcase, GraduationCap,
  Users, MessageCircle, Settings,
  LogOut, User, Search, SlidersHorizontal, X, ChevronDown, Check,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';

/* ─── Sort options ───────────────────────────────────────────────────────── */
const sortOptions = [
  { value: 'compatibility_desc', label: 'Compatibility', sub: 'High to Low' },
  { value: 'compatibility_asc',  label: 'Compatibility', sub: 'Low to High' },
  { value: 'age_asc',            label: 'Age',           sub: 'Youngest First' },
  { value: 'age_desc',           label: 'Age',           sub: 'Oldest First' },
  { value: 'name_asc',           label: 'Name',          sub: 'A to Z' },
  { value: 'name_desc',          label: 'Name',          sub: 'Z to A' },
];

/* ─── Filter options (mirrors PreferencesScreen) ────────────────────────── */
const ageOptions          = Array.from({ length: 30 }, (_, i) => String(21 + i));
const heightOptions       = [
  { value: '147', label: "4'10\"" }, { value: '150', label: "4'11\"" },
  { value: '152', label: "5'0\""  }, { value: '155', label: "5'1\""  },
  { value: '157', label: "5'2\""  }, { value: '160', label: "5'3\""  },
  { value: '163', label: "5'4\""  }, { value: '165', label: "5'5\""  },
  { value: '168', label: "5'6\""  }, { value: '170', label: "5'7\""  },
  { value: '173', label: "5'8\""  }, { value: '175', label: "5'9\""  },
  { value: '178', label: "5'10\"" }, { value: '180', label: "5'11\"" },
  { value: '183', label: "6'0\""  }, { value: '185', label: "6'1\""  },
  { value: '188', label: "6'2\""  }, { value: '191', label: "6'3\""  },
];
const maritalOptions          = ['Never Married', 'Divorced', 'Widowed'];
const indianCities            = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat', 'Nagpur', 'Nashik'];
const gotraOptions            = ['Kashyap', 'Bharadwaj', 'Vasishtha', 'Atri', 'Gautama', 'Agastya', 'Vishwamitra', 'Garg'];
const kuldeviOptions          = ['Tulja Bhavani', 'Renukamata', 'Amba Mata', 'Chamundeshwari', 'Mahur Bhavani', 'Saptashringi', 'Ekvira Devi'];
const motherTongueOptions     = ['Marathi', 'Hindi', 'Urdu', 'English', 'Gujarati', 'Punjabi', 'Bengali', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Odia'];
const complexionOptions       = ['Very Fair', 'Fair', 'Wheatish', 'Olive', 'Dusky', 'Dark'];
const bloodGroupOptions       = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const educationLevels         = ["High School", "Diploma", "Bachelor's", "Master's", "PhD", "MBA", "B.Tech", "M.Tech", "MBBS", "CA"];
const occupations             = ['Business', 'Government Job', 'Private Job', 'Self-Employed', 'Professional'];
const employmentStatusOptions = ['Employed', 'Business Owner', 'Self-Employed', 'Student'];
const incomeRanges            = ['Below ₹5L', '₹5L–₹10L', '₹10L–₹20L', '₹20L–₹50L', '₹50L+', 'No preference'];
const dietOptions             = ['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Eggetarian'];
const exerciseOptions         = ['Daily', '3–4× / Week', 'Occasionally', 'Rarely'];
const smokingOptions          = ['Non-Smoker', 'Occasional'];
const drinkingOptions         = ['Non-Drinker', 'Occasional'];
const hobbiesOptions          = ['Reading', 'Travel', 'Music', 'Sports', 'Cooking', 'Art', 'Photography', 'Dancing', 'Fitness', 'Gaming', 'Gardening', 'Yoga', 'Movies', 'Cricket', 'Trekking', 'Meditation'];
const familyTypeOptions       = ['Joint', 'Nuclear'];
const manglikOptions          = ['Non-Manglik', 'Manglik', 'Partial Manglik'];

/* ─── Profile data ───────────────────────────────────────────────────────── */
const allMatches = [
  {
    id: '1',
    name: 'Priya Sharma',
    age: 26,
    location: 'Mumbai, Maharashtra',
    education: 'MBA',
    collegeName: 'IIM Bangalore',
    occupation: 'Product Manager',
    photo: 'https://images.unsplash.com/photo-1645856048695-8ca6260c1f10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBicmlkZSUyMHBvcnRyYWl0JTIwcHJvZmVzc2lvbmFsfGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    compatibility: 95,
    height: "5'6\"",
    gotra: 'Kashyap',
    kuldevi: 'Tulja Bhavani',
    motherTongue: 'Marathi',
    complexion: 'Fair',
    bloodGroup: 'B+',
    maritalStatus: 'Never Married',
    diet: 'Vegetarian',
    manglik: 'Non-Manglik',
    familyType: 'Joint',
    income: '₹18 LPA',
    employmentStatus: 'Employed',
  },
  {
    id: '2',
    name: 'Rahul Patel',
    age: 28,
    location: 'Pune, Maharashtra',
    education: 'B.Tech',
    collegeName: 'IIT Delhi',
    occupation: 'Software Engineer',
    photo: 'https://images.unsplash.com/photo-1766763845727-6970fb9b5295?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBncm9vbSUyMHByb2Zlc3Npb25hbCUyMHBvcnRyYWl0fGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    compatibility: 92,
    height: "5'11\"",
    gotra: 'Bharadwaj',
    kuldevi: 'Renukamata',
    motherTongue: 'Marathi',
    complexion: 'Wheatish',
    bloodGroup: 'O+',
    maritalStatus: 'Never Married',
    diet: 'Non-Vegetarian',
    manglik: 'Non-Manglik',
    familyType: 'Nuclear',
    income: '₹32 LPA',
    employmentStatus: 'Employed',
  },
  {
    id: '3',
    name: 'Ananya Desai',
    age: 25,
    location: 'Bangalore, Karnataka',
    education: 'M.Tech',
    collegeName: 'Delhi University',
    occupation: 'Data Scientist',
    photo: 'https://images.unsplash.com/photo-1577878317861-2a54eb46ed42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjB3b21hbiUyMHByb2Zlc3Npb25hbCUyMGhlYWRzaG90fGVufDF8fHx8MTc3NjMyOTQ3N3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    compatibility: 88,
    height: "5'5\"",
    gotra: 'Vasishtha',
    kuldevi: 'Amba Mata',
    motherTongue: 'Marathi',
    complexion: 'Fair',
    bloodGroup: 'A+',
    maritalStatus: 'Never Married',
    diet: 'Vegetarian',
    manglik: 'Partial Manglik',
    familyType: 'Joint',
    income: '₹14 LPA',
    employmentStatus: 'Employed',
  },
  {
    id: '4',
    name: 'Arjun Singh',
    age: 29,
    location: 'Delhi NCR',
    education: 'CA',
    collegeName: 'ICAI',
    occupation: 'Chartered Accountant',
    photo: 'https://images.unsplash.com/photo-1649433658557-54cf58577c68?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBtYW4lMjBwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdHxlbnwxfHx8fDE3NzYzNjkzOTF8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    compatibility: 90,
    height: "6'0\"",
    gotra: 'Garg',
    kuldevi: 'Chamundeshwari',
    motherTongue: 'Hindi',
    complexion: 'Wheatish',
    bloodGroup: 'B+',
    maritalStatus: 'Never Married',
    diet: 'Non-Vegetarian',
    manglik: 'Non-Manglik',
    familyType: 'Joint',
    income: '₹38 LPA',
    employmentStatus: 'Business Owner',
  },
  {
    id: '5',
    name: 'Kavya Nair',
    age: 27,
    location: 'Chennai, Tamil Nadu',
    education: 'MBBS',
    collegeName: 'AIIMS Delhi',
    occupation: 'Doctor',
    photo: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    compatibility: 87,
    height: "5'4\"",
    gotra: 'Atri',
    kuldevi: 'Mahur Bhavani',
    motherTongue: 'Tamil',
    complexion: 'Dusky',
    bloodGroup: 'O-',
    maritalStatus: 'Never Married',
    diet: 'Non-Vegetarian',
    manglik: 'Manglik',
    familyType: 'Nuclear',
    income: '₹24 LPA',
    employmentStatus: 'Employed',
  },
  {
    id: '6',
    name: 'Rohan Kapoor',
    age: 30,
    location: 'Hyderabad, Telangana',
    education: 'MBA',
    collegeName: 'ISB Hyderabad',
    occupation: 'Entrepreneur',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    compatibility: 84,
    height: "6'1\"",
    gotra: 'Gautama',
    kuldevi: 'Saptashringi',
    motherTongue: 'Hindi',
    complexion: 'Fair',
    bloodGroup: 'A-',
    maritalStatus: 'Divorced',
    diet: 'Vegetarian',
    manglik: 'Non-Manglik',
    familyType: 'Nuclear',
    income: '₹80 LPA',
    employmentStatus: 'Business Owner',
  },
];

const tabs = ['All Matches', 'Liked', 'Shortlisted'];

/* ─── Chip button ────────────────────────────────────────────────────────── */
function FilterChip({ label, active, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
        active
          ? 'bg-[#6C5CE7] text-white border-[#6C5CE7]'
          : 'bg-[#F8F9FB] text-[#6B7280] border-[#E5E7EB] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
      }`}
    >
      {label}
    </button>
  );
}

function SingleSelect({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(value === opt ? '' : opt)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            value === opt
              ? 'bg-[#6C5CE7] text-white border-[#6C5CE7]'
              : 'bg-[#F8F9FB] text-[#6B7280] border-[#E5E7EB] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function RangeRow({ label, minVal, maxVal, options, onMin, onMax }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">{label}</p>
      <div className="flex items-center gap-2">
        <select
          value={minVal}
          onChange={(e) => onMin(e.target.value)}
          className="flex-1 px-3 py-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl text-xs text-[#1A1A1A] focus:outline-none focus:border-[#6C5CE7]"
        >
          {options.map((o) => (
            <option key={typeof o === 'object' ? o.value : o} value={typeof o === 'object' ? o.value : o}>
              {typeof o === 'object' ? o.label : o}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#9CA3AF]">to</span>
        <select
          value={maxVal}
          onChange={(e) => onMax(e.target.value)}
          className="flex-1 px-3 py-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl text-xs text-[#1A1A1A] focus:outline-none focus:border-[#6C5CE7]"
        >
          {options.map((o) => (
            <option key={typeof o === 'object' ? o.value : o} value={typeof o === 'object' ? o.value : o}>
              {typeof o === 'object' ? o.label : o}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/* ─── Filter Modal ───────────────────────────────────────────────────────── */
function FilterModal({ filters, onToggleChip, onSingleSelect, onRangeChange, onClear, onClose, totalCount }) {
  const sections = [
    {
      id: 'basic', title: 'Basic',
      content: (
        <div className="space-y-4">
          <RangeRow label="Age" minVal={filters.ageMin} maxVal={filters.ageMax}
            options={ageOptions} onMin={(v) => onRangeChange('ageMin', v)} onMax={(v) => onRangeChange('ageMax', v)} />
          <RangeRow label="Height" minVal={filters.heightMin} maxVal={filters.heightMax}
            options={heightOptions} onMin={(v) => onRangeChange('heightMin', v)} onMax={(v) => onRangeChange('heightMax', v)} />
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Location</p>
            <div className="flex flex-wrap gap-2">
              {indianCities.map((c) => (
                <FilterChip key={c} label={c} active={filters.locations.includes(c)}
                  onToggle={() => onToggleChip('locations', c)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Marital Status</p>
            <div className="flex flex-wrap gap-2">
              {maritalOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.marital.includes(o)}
                  onToggle={() => onToggleChip('marital', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'heritage', title: 'Heritage',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Gotra</p>
            <div className="flex flex-wrap gap-2">
              {gotraOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.gotra.includes(o)}
                  onToggle={() => onToggleChip('gotra', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Kuldevi</p>
            <div className="flex flex-wrap gap-2">
              {kuldeviOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.kuldevi.includes(o)}
                  onToggle={() => onToggleChip('kuldevi', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Mother Tongue</p>
            <div className="flex flex-wrap gap-2">
              {motherTongueOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.motherTongue.includes(o)}
                  onToggle={() => onToggleChip('motherTongue', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Manglik</p>
            <SingleSelect options={manglikOptions} value={filters.manglik}
              onChange={(v) => onSingleSelect('manglik', v)} />
          </div>
        </div>
      ),
    },
    {
      id: 'physical', title: 'Physical',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Complexion</p>
            <div className="flex flex-wrap gap-2">
              {complexionOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.complexion.includes(o)}
                  onToggle={() => onToggleChip('complexion', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Blood Group</p>
            <div className="flex flex-wrap gap-2">
              {bloodGroupOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.bloodGroup.includes(o)}
                  onToggle={() => onToggleChip('bloodGroup', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'education', title: 'Education & Career',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Education</p>
            <div className="flex flex-wrap gap-2">
              {educationLevels.map((o) => (
                <FilterChip key={o} label={o} active={filters.education.includes(o)}
                  onToggle={() => onToggleChip('education', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Occupation</p>
            <div className="flex flex-wrap gap-2">
              {occupations.map((o) => (
                <FilterChip key={o} label={o} active={filters.occupation.includes(o)}
                  onToggle={() => onToggleChip('occupation', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Employment Status</p>
            <div className="flex flex-wrap gap-2">
              {employmentStatusOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.empStatus.includes(o)}
                  onToggle={() => onToggleChip('empStatus', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Income</p>
            <SingleSelect options={incomeRanges} value={filters.income}
              onChange={(v) => onSingleSelect('income', v)} />
          </div>
        </div>
      ),
    },
    {
      id: 'lifestyle', title: 'Lifestyle',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Diet</p>
            <div className="flex flex-wrap gap-2">
              {dietOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.diet.includes(o)}
                  onToggle={() => onToggleChip('diet', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Smoking</p>
            <SingleSelect options={smokingOptions} value={filters.smoking}
              onChange={(v) => onSingleSelect('smoking', v)} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Drinking</p>
            <SingleSelect options={drinkingOptions} value={filters.drinking}
              onChange={(v) => onSingleSelect('drinking', v)} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Exercise</p>
            <SingleSelect options={exerciseOptions} value={filters.exercise}
              onChange={(v) => onSingleSelect('exercise', v)} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Hobbies & Interests</p>
            <div className="flex flex-wrap gap-2">
              {hobbiesOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.hobbies.includes(o)}
                  onToggle={() => onToggleChip('hobbies', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'family', title: 'Family',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Family Type</p>
            <div className="flex flex-wrap gap-2">
              {familyTypeOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.familyType.includes(o)}
                  onToggle={() => onToggleChip('familyType', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
  ];

  const [activeSection, setActiveSection] = useState('basic');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backdropFilter: 'blur(6px)', backgroundColor: 'rgba(0,0,0,0.45)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.18 }}
        className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)] w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] flex-shrink-0">
          <div>
            <h3 className="font-semibold text-[#1A1A1A] text-lg">Filters</h3>
            <p className="text-xs text-[#9CA3AF] mt-0.5">{totalCount} profiles match current filters</p>
          </div>
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Section tabs (left column) */}
          <div className="w-40 flex-shrink-0 border-r border-[#E5E7EB] py-3 overflow-y-auto">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeSection === s.id
                    ? 'bg-[#6C5CE715] text-[#6C5CE7] border-r-2 border-[#6C5CE7]'
                    : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>

          {/* Section content (right column) */}
          <div className="flex-1 overflow-y-auto p-6">
            {sections.find((s) => s.id === activeSection)?.content}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-[#E5E7EB] px-6 py-4 flex items-center justify-between gap-3">
          <button
            onClick={onClear}
            className="text-sm font-medium text-[#EF4444] hover:underline transition-colors"
          >
            Clear All Filters
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-[#6C5CE7] text-white rounded-xl text-sm font-medium hover:bg-[#5B4CD6] transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Main screen ────────────────────────────────────────────────────────── */
export function SearchScreen() {
  const navigate    = useNavigate();
  const sortMenuRef = useRef(null);
  const profileMenuRef = useRef(null);

  const [activeTab,           setActiveTab]           = useState('All Matches');
  const [likedProfiles,       setLikedProfiles]       = useState(['1', '2', '3']);
  const [shortlistedProfiles, setShortlistedProfiles] = useState(['4', '5']);
  const [search,              setSearch]              = useState('');
  const [sortBy,              setSortBy]              = useState('compatibility_desc');
  const [showSortMenu,        setShowSortMenu]        = useState(false);
  const [showFilterPanel,     setShowFilterPanel]     = useState(false);
  const [showLogout,          setShowLogout]          = useState(false);
  const [profileMenuOpen,     setProfileMenuOpen]     = useState(false);

  /* Filter state — mirrors all PreferencesScreen fields */
  const [filters, setFilters] = useState({
    /* basic */
    ageMin:       '21',
    ageMax:       '50',
    heightMin:    '147',
    heightMax:    '191',
    locations:    [],
    marital:      [],
    /* heritage */
    gotra:        [],
    kuldevi:      [],
    motherTongue: [],
    manglik:      '',
    /* physical */
    complexion:   [],
    bloodGroup:   [],
    /* education & career */
    education:    [],
    occupation:   [],
    empStatus:    [],
    income:       '',
    /* lifestyle */
    diet:         [],
    smoking:      '',
    drinking:     '',
    exercise:     '',
    hobbies:      [],
    /* family */
    familyType:   [],
  });

  /* Close sort menu when clicking outside */
  useEffect(() => {
    const handler = (e) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target)) {
        setShowSortMenu(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggleLike = (id) =>
    setLikedProfiles((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );

  const toggleShortlist = (id) =>
    setShortlistedProfiles((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );

  const toggleFilterChip = (key, value) =>
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((v) => v !== value)
        : [...prev[key], value],
    }));

  const setSingleFilter = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const setRangeFilter = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () =>
    setFilters({
      ageMin: '21', ageMax: '50', heightMin: '147', heightMax: '191',
      locations: [], marital: [], gotra: [], kuldevi: [], motherTongue: [],
      manglik: '', complexion: [], bloodGroup: [], education: [], occupation: [],
      empStatus: [], income: '', diet: [], smoking: '', drinking: '', exercise: '',
      hobbies: [], familyType: [],
    });

  const activeFilterCount = [
    filters.locations.length, filters.marital.length, filters.gotra.length,
    filters.kuldevi.length, filters.motherTongue.length, filters.manglik ? 1 : 0,
    filters.complexion.length, filters.bloodGroup.length, filters.education.length,
    filters.occupation.length, filters.empStatus.length, filters.income ? 1 : 0,
    filters.diet.length, filters.smoking ? 1 : 0, filters.drinking ? 1 : 0,
    filters.exercise ? 1 : 0, filters.hobbies.length, filters.familyType.length,
  ].reduce((a, b) => a + b, 0);

  /* ── filter ── */
  const filtered = allMatches.filter((m) => {
    const matchesTab =
      activeTab === 'All Matches' ||
      (activeTab === 'Liked'       && likedProfiles.includes(m.id)) ||
      (activeTab === 'Shortlisted' && shortlistedProfiles.includes(m.id));

    const q = search.toLowerCase();
    const matchesSearch =
      !search ||
      m.name.toLowerCase().includes(q) ||
      m.location.toLowerCase().includes(q) ||
      m.occupation.toLowerCase().includes(q) ||
      m.motherTongue.toLowerCase().includes(q) ||
      m.gotra.toLowerCase().includes(q) ||
      m.maritalStatus.toLowerCase().includes(q);

    if (!matchesTab || !matchesSearch) return false;

    if (filters.locations.length     && !filters.locations.some((loc) => m.location.includes(loc))) return false;
    if (filters.marital.length      && !filters.marital.includes(m.maritalStatus))     return false;
    if (filters.gotra.length         && !filters.gotra.includes(m.gotra))               return false;
    if (filters.kuldevi.length       && !filters.kuldevi.includes(m.kuldevi))           return false;
    if (filters.motherTongue.length  && !filters.motherTongue.includes(m.motherTongue)) return false;
    if (filters.manglik              && !m.manglik.includes(filters.manglik))            return false;
    if (filters.complexion.length    && !filters.complexion.includes(m.complexion))     return false;
    if (filters.bloodGroup.length    && !filters.bloodGroup.includes(m.bloodGroup))     return false;
    if (filters.education.length     && !filters.education.includes(m.education))       return false;
    if (filters.empStatus.length     && !filters.empStatus.includes(m.employmentStatus)) return false;
    if (filters.familyType.length    && !filters.familyType.includes(m.familyType))     return false;
    if (filters.diet.length          && !filters.diet.includes(m.diet))                 return false;

    return true;
  });

  /* ── sort ── */
  const sortedMatches = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'compatibility_desc': return b.compatibility - a.compatibility;
      case 'compatibility_asc':  return a.compatibility - b.compatibility;
      case 'age_asc':            return a.age - b.age;
      case 'age_desc':           return b.age - a.age;
      case 'name_asc':           return a.name.localeCompare(b.name);
      case 'name_desc':          return b.name.localeCompare(a.name);
      default:                   return 0;
    }
  });

  const currentSort = sortOptions.find((o) => o.value === sortBy);

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">

      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>



      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <div>
              <h1 className="text-[#1A1A1A] font-semibold text-base sm:text-xl leading-tight">Search</h1>
              <p className="text-[#6B7280] text-xs sm:text-sm">
                {sortedMatches.length} of {allMatches.length} profiles shown
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  A
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                  <p className="text-xs text-[#6B7280]">Free Plan</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB]">
                      <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                      <p className="text-xs text-[#6B7280]">atharva@example.com</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        Settings
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Toolbar */}
        <div className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3 flex-shrink-0 space-y-2.5">

          {/* Row 1: Tabs */}
          <div
            className="flex items-center gap-1 bg-[#F8F9FB] rounded-xl p-1 w-fit max-w-full overflow-x-auto"
            style={{ scrollbarWidth: 'none' }}
          >
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-white text-[#6C5CE7] shadow-sm'
                    : 'text-[#6B7280] hover:text-[#1A1A1A]'
                }`}
              >
                {tab}
                {tab === 'Liked' && likedProfiles.length > 0 && (
                  <span className="bg-[#6C5CE7] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {likedProfiles.length}
                  </span>
                )}
                {tab === 'Shortlisted' && shortlistedProfiles.length > 0 && (
                  <span className="bg-[#6C5CE7] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {shortlistedProfiles.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Row 2: Search + Filter + Sort */}
          <div className="flex items-center gap-2">

            {/* Search */}
            <div className="flex-1 relative min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
              <input
                type="text"
                placeholder="Search name, location, gotra..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl text-sm text-[#1A1A1A] placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7] transition-colors"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#1A1A1A]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filters button */}
            <button
              onClick={() => setShowFilterPanel((v) => !v)}
              className={`relative flex items-center gap-1.5 px-3 sm:px-4 py-2 border rounded-xl text-xs sm:text-sm font-medium transition-colors flex-shrink-0 ${
                showFilterPanel || activeFilterCount > 0
                  ? 'border-[#6C5CE7] text-[#6C5CE7] bg-[#6C5CE715]'
                  : 'border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="bg-[#6C5CE7] text-white text-xs w-4 h-4 rounded-full flex items-center justify-center leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Sort dropdown */}
            <div className="relative flex-shrink-0" ref={sortMenuRef}>
              <button
                onClick={() => setShowSortMenu((v) => !v)}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 border rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                  showSortMenu
                    ? 'border-[#6C5CE7] text-[#6C5CE7] bg-[#6C5CE715]'
                    : 'border-[#E5E7EB] text-[#1A1A1A] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
                }`}
              >
                <span className="hidden sm:inline text-[#6B7280]">Sort:</span>
                <span className="font-semibold hidden sm:inline">{currentSort.label}</span>
                <span className="text-[#9CA3AF] text-xs hidden sm:inline">— {currentSort.sub}</span>
                <span className="sm:hidden font-medium">Sort</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showSortMenu ? 'rotate-180' : ''}`} />
              </button>

              {showSortMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-[#E5E7EB] rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.1)] overflow-hidden z-30"
                >
                  <p className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider px-4 pt-3 pb-1.5">
                    Sort by
                  </p>
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => { setSortBy(opt.value); setShowSortMenu(false); }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-sm transition-colors ${
                        sortBy === opt.value
                          ? 'bg-[#6C5CE715] text-[#6C5CE7]'
                          : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
                      }`}
                    >
                      <span>
                        <span className="font-medium">{opt.label}</span>
                        <span className="text-xs text-[#9CA3AF] ml-1.5">{opt.sub}</span>
                      </span>
                      {sortBy === opt.value && <Check className="w-3.5 h-3.5 text-[#6C5CE7] flex-shrink-0" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Matches grid */}
        <main className="flex-1 overflow-y-auto px-3 pt-3 sm:px-6 sm:pt-6 pb-20 lg:pb-6">
          {sortedMatches.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-16 h-16 bg-[#6C5CE715] rounded-full flex items-center justify-center mb-4">
                <Heart className="w-8 h-8 text-[#6C5CE7]" />
              </div>
              <p className="text-[#1A1A1A] font-medium mb-1">No profiles found</p>
              <p className="text-[#6B7280] text-sm">Try adjusting your filters or search terms</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
              {sortedMatches.map((match, index) => (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ y: -4 }}
                  className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.06)] overflow-hidden hover:shadow-[0px_8px_24px_rgba(0,0,0,0.1)] transition-all group"
                >
                  {/* Photo */}
                  <div
                    className="relative overflow-hidden"
                    style={{ aspectRatio: '3/4' }}
                  >
                    <ImageWithFallback
                      src={match.photo}
                      alt={match.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                      onClick={() => navigate(`/profile/${match.id}`)}
                    />

                    {/* Compatibility badge */}
                    <div className="absolute top-2.5 left-2.5 bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] text-white px-2 sm:px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-white" />
                      <span className="text-xs font-medium">{match.compatibility}%</span>
                    </div>

                    {/* Shortlist star */}
                    <button
                      onClick={() => toggleShortlist(match.id)}
                      className={`absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                        shortlistedProfiles.includes(match.id)
                          ? 'bg-[#F59E0B] text-white shadow-md'
                          : 'bg-white/80 text-[#6B7280] hover:bg-white'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${shortlistedProfiles.includes(match.id) ? 'fill-white' : ''}`}
                      />
                    </button>

                    {/* Gradient + name overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    <div
                      className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3 text-white cursor-pointer"
                      onClick={() => navigate(`/profile/${match.id}`)}
                    >
                      <p className="font-semibold text-sm leading-tight">{match.name}, {match.age}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white/80 flex-shrink-0" />
                        <span className="text-xs text-white/80 truncate">{match.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="p-2.5 sm:p-3.5">
                    <div className="space-y-2 mb-2.5">

                      <div className="flex items-center gap-1.5">
                        <GraduationCap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#6B7280] flex-shrink-0" />
                        <span className="text-xs font-semibold text-[#1A1A1A]">{match.education}</span>
                        <span className="text-[#D1D5DB] text-xs">·</span>
                        <span className="text-xs font-semibold text-[#1A1A1A] truncate">{match.collegeName}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Briefcase className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#6B7280] flex-shrink-0" />
                        <span className="text-xs font-semibold text-[#1A1A1A] truncate">{match.occupation}</span>
                        <span className="text-[#D1D5DB] text-xs">·</span>
                        <span className="text-xs font-semibold text-[#1A1A1A] flex-shrink-0">{match.income}</span>
                      </div>

                      {/* Height + Blood Group */}
                      <div className="flex items-center gap-1 text-xs">
                        <span className="font-semibold text-[#1A1A1A]">{match.height}</span>
                        <span className="text-[#D1D5DB]">·</span>
                        <span className="font-semibold text-[#1A1A1A]">{match.bloodGroup}</span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-1.5 sm:gap-2">
                      <button
                        onClick={() => toggleLike(match.id)}
                        className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 text-xs font-medium transition-all ${
                          likedProfiles.includes(match.id)
                            ? 'bg-[#E84393] text-white'
                            : 'bg-[#F8F9FB] text-[#6B7280] hover:bg-[#E84393]/10 hover:text-[#E84393]'
                        }`}
                      >
                        <Heart
                          className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${likedProfiles.includes(match.id) ? 'fill-white' : ''}`}
                        />
                        {likedProfiles.includes(match.id) ? 'Liked' : 'Like'}
                      </button>
                      <button
                        onClick={() => navigate(`/profile/${match.id}`)}
                        className="flex-1 py-2 rounded-xl bg-[#6C5CE7] text-white text-xs font-medium hover:bg-[#5B4CD6] transition-colors"
                      >
                        View
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </main>
      </div>

      <AppNavbar />

      {/* Inline Filter Panel */}
      <AnimatePresence>
        {showFilterPanel && (
          <FilterModal
            filters={filters}
            onToggleChip={toggleFilterChip}
            onSingleSelect={setSingleFilter}
            onRangeChange={setRangeFilter}
            onClear={clearFilters}
            onClose={() => setShowFilterPanel(false)}
            totalCount={sortedMatches.length}
          />
        )}
      </AnimatePresence>

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
                  Stay
                </button>
                <button onClick={() => navigate('/')} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
