import React from 'react';
import { StylingPreferences, UserProfile } from '../types';
import { COLOR_PALETTES, STYLE_CATEGORIES } from '../data/mockData';
import {
  Sparkles,
  SunMedium,
  CloudRain,
  Snowflake,
  Wind,
  UserCheck,
  Check,
  Shirt,
  RotateCcw,
} from 'lucide-react';

interface StylePreferenceFormProps {
  preferences: StylingPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<StylingPreferences>>;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  userProfile: UserProfile;
  wardrobeCount: number;
}

const GENDER_OPTIONS = ["Women's", "Men's", 'Unisex'] as const;

export const STYLE_PREFERENCE_OPTIONS = [
  'Casual / Everyday',
  'Formal / Elegant',
  'Party / Glam',
  'College / Campus',
  'Office / Business',
  'Traditional / Ethnic',
  'Streetwear / Edgy',
  'Date Night',
  'Minimal / Chic',
  'Sporty / Athleisure',
] as const;

const WEATHER_OPTIONS = [
  { id: 'Hot / Summer', label: 'Hot / Summer', icon: SunMedium },
  { id: 'Mild / Spring', label: 'Mild / Spring', icon: Wind },
  { id: 'Rainy / Autumn', label: 'Rainy / Autumn', icon: CloudRain },
  { id: 'Cold / Winter', label: 'Cold / Winter', icon: Snowflake },
];

const OUTFIT_TYPES = [
  'Complete Outfit',
  'Layered Ensemble',
  'Minimalist 3-Piece',
  'Statement Party Look',
  'Relaxed Everyday',
];

const BODY_FIT_OPTIONS = [
  'Hourglass / Fitted Waist',
  'Athletic / Tapered',
  'Petite / Proportional',
  'Tall / Long Silhouette',
  'Curvy / Soft Draped',
  'Oversized / Slouchy',
  'Slim / Structured',
];

const QUICK_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Beige / Cream', hex: '#F5F5DC' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Emerald', hex: '#047857' },
  { name: 'Burgundy', hex: '#881337' },
  { name: 'Camel / Tan', hex: '#B45309' },
  { name: 'Slate Grey', hex: '#475569' },
  { name: 'Pastel Pink', hex: '#FBCFE8' },
];

export const StylePreferenceForm: React.FC<StylePreferenceFormProps> = ({
  preferences,
  setPreferences,
  onSubmit,
  isLoading,
  userProfile,
  wardrobeCount,
}) => {
  // AI Recommended Swatches from saved user profile
  const aiSwatches = [
    ...(userProfile?.recommendedColors || []),
    ...(userProfile?.neutralColors || []),
    ...(userProfile?.accentColors || []),
  ];

  const isAiRecommended = (hex: string, name: string) => {
    return aiSwatches.some(
      (s) =>
        (s.hex && s.hex.toLowerCase() === hex.toLowerCase()) ||
        (s.name && s.name.toLowerCase() === name.toLowerCase())
    );
  };

  // Combine QUICK_COLORS with AI recommended swatches
  const displayColors = [...QUICK_COLORS];
  aiSwatches.forEach((swatch) => {
    if (
      swatch.hex &&
      !displayColors.some(
        (c) =>
          c.hex.toLowerCase() === swatch.hex.toLowerCase() ||
          c.name.toLowerCase() === swatch.name.toLowerCase()
      )
    ) {
      displayColors.push({ name: swatch.name, hex: swatch.hex });
    }
  });

  const handleColorToggle = (hex: string) => {
    setPreferences((prev) => {
      const exists = prev.preferredColors.includes(hex);
      if (exists) {
        return { ...prev, preferredColors: prev.preferredColors.filter((c) => c !== hex) };
      } else {
        return { ...prev, preferredColors: [...prev.preferredColors, hex] };
      }
    });
  };

  const handleApplyPalette = (hexes: string[]) => {
    setPreferences((prev) => ({ ...prev, preferredColors: hexes }));
  };

  const isPaletteSelected = (hexes: string[]) =>
    hexes.length === preferences.preferredColors.length &&
    hexes.every((h) => preferences.preferredColors.includes(h));

  const handleUseAiPalette = () => {
    const aiHexes = aiSwatches
      .map((s) => s.hex)
      .filter((h): h is string => Boolean(h));
    if (aiHexes.length > 0) {
      const uniqueHexes = Array.from(new Set(aiHexes)).slice(0, 5);
      setPreferences((prev) => ({ ...prev, preferredColors: uniqueHexes }));
    }
  };

  const handleApplyProfileDefaults = () => {
    setPreferences((prev) => ({
      ...prev,
      gender: userProfile.gender || prev.gender,
      bodyType: userProfile.bodyType || prev.bodyType,
      preferredColors: userProfile.favoriteColors || prev.preferredColors,
      occasion: userProfile.defaultOccasion || prev.occasion,
    }));
  };

  const handleResetForm = () => {
    setPreferences({
      gender: userProfile.gender || "Women's",
      stylePreference: 'Casual / Everyday',
      occasion: userProfile.defaultOccasion || '',
      preferredColors: userProfile.favoriteColors || [],
      seasonWeather: '',
      outfitType: 'Complete Outfit',
      bodyType: userProfile.bodyType || '',
      extraNotes: '',
      useWardrobeItems: false,
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 border border-[#E5DACB] shadow-xs space-y-8"
    >
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EFE7DC] pb-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A3646]">
            Styling Preferences
          </p>
          <h2 className="text-2xl font-serif font-semibold text-[#231F1D]">
            Personalize Your Outfit
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleApplyProfileDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F3EDE4] hover:bg-[#EBE3D7] text-[#231F1D] text-xs font-semibold transition-colors cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#7A3646]" />
            <span>Apply Profile Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleResetForm}
            className="p-2 rounded-full text-[#6E655E] hover:text-[#231F1D] hover:bg-[#F3EDE4] transition-colors cursor-pointer"
            title="Reset Preferences"
            aria-label="Reset Preferences"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 01. Gender Selection */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
          01. Gender
        </label>
        <div className="flex flex-wrap gap-2.5">
          {GENDER_OPTIONS.map((g) => {
            const isSelected = (preferences.gender || "Women's") === g;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPreferences((prev) => ({ ...prev, gender: g }))}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] shadow-xs'
                    : 'bg-[#FAF7F2] border-[#E5DACB] text-[#362F2B] hover:border-[#C7A773] hover:bg-[#F3EDE4]'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 text-[#E5D1A8]" />}
                <span>{g}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 02. Style Preference Selection */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
            02. Style Preference
          </label>
          <span className="text-xs text-[#6E655E]">
            Active:{' '}
            <strong className="font-semibold text-[#7A3646]">
              {preferences.stylePreference || 'Casual / Everyday'}
            </strong>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {STYLE_PREFERENCE_OPTIONS.map((style) => {
            const isSelected = (preferences.stylePreference || 'Casual / Everyday') === style;
            return (
              <button
                key={style}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPreferences((prev) => ({ ...prev, stylePreference: style }))}
                className={`px-3.5 py-3 rounded-xl text-left border text-xs transition-all duration-150 flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#7A3646] text-[#FAF7F2] border-[#7A3646] shadow-xs font-semibold'
                    : 'bg-white border-[#E5DACB] text-[#362F2B] hover:border-[#C7A773] hover:bg-[#FAF7F2]'
                }`}
              >
                <span className="leading-snug">{style}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#E5D1A8] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 03. Occasion Category */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
          03. Occasion / Event Category
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {STYLE_CATEGORIES.map((cat) => {
            const isSelected = preferences.occasion === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPreferences((prev) => ({ ...prev, occasion: cat.id }))}
                className={`p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] shadow-xs'
                    : 'bg-white border-[#E5DACB] text-[#362F2B] hover:border-[#C7A773] hover:bg-[#FAF7F2]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-serif font-semibold">{cat.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#E5D1A8] shrink-0" />}
                </div>
                <p
                  className={`text-[11px] mt-1 line-clamp-1 ${
                    isSelected ? 'text-[#E5D1A8]/90' : 'text-[#6E655E]'
                  }`}
                >
                  {cat.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 04. Season / Weather */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
          04. Season / Weather Condition
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {WEATHER_OPTIONS.map((w) => {
            const Icon = w.icon;
            const isSelected = preferences.seasonWeather === w.id;
            return (
              <button
                key={w.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPreferences((prev) => ({ ...prev, seasonWeather: w.id }))}
                className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl border transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] font-semibold shadow-xs'
                    : 'bg-white border-[#E5DACB] text-[#362F2B] hover:border-[#C7A773] hover:bg-[#FAF7F2]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-[#E5D1A8]' : 'text-[#7A3646]'}`} />
                  <span className="text-xs">{w.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#E5D1A8] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 05. Preferred Colors & Palette Presets */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
            05. Preferred Colors{' '}
            <span className="font-normal text-[#6E655E] tabular-nums">
              ({preferences.preferredColors.length} selected)
            </span>
          </label>
          <div className="flex items-center gap-3">
            {aiSwatches.length > 0 && (
              <button
                type="button"
                onClick={handleUseAiPalette}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5ECD9] hover:bg-[#E5D1A8] text-[#231F1D] text-xs font-semibold transition-colors border border-[#DFC79A] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#7A3646] shrink-0" />
                <span>Use My AI Palette</span>
              </button>
            )}
            <span className="text-[11px] text-[#6E655E]">Select one or more tones</span>
          </div>
        </div>

        {/* Color Swatch Buttons */}
        <div className="flex flex-wrap gap-2">
          {displayColors.map((c) => {
            const isSelected = preferences.preferredColors.includes(c.hex);
            const recommended = isAiRecommended(c.hex, c.name);
            return (
              <button
                key={c.name + c.hex}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleColorToggle(c.hex)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition-all duration-150 cursor-pointer border ${
                  isSelected
                    ? 'border-[#231F1D] bg-[#231F1D] text-[#FAF7F2] font-semibold shadow-2xs'
                    : 'bg-[#FAF7F2] border-[#E5DACB] text-[#362F2B] hover:border-[#C7A773]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: c.hex }}
                />
                <span>{c.name}</span>
                {recommended && (
                  <span
                    className={`text-[10px] font-semibold ${
                      isSelected ? 'text-[#E5D1A8]' : 'text-[#7A3646]'
                    }`}
                  >
                    · Match
                  </span>
                )}
                {isSelected && <Check className="w-3 h-3 text-[#E5D1A8] shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Thematic Palette Presets */}
        <div className="pt-1 space-y-2">
          <span className="text-xs font-medium text-[#6E655E] block">
            Or apply a curated palette:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {COLOR_PALETTES.map((palette) => {
              const active = isPaletteSelected(palette.hexes);
              return (
                <button
                  key={palette.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleApplyPalette(palette.hexes)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#F3EDE4] border-[#231F1D] text-[#231F1D] font-semibold'
                      : 'bg-[#FAF7F2] hover:bg-[#F3EDE4] border-[#E5DACB] text-[#362F2B]'
                  }`}
                >
                  <span className="text-xs truncate pr-2">{palette.name}</span>
                  <div className="flex -space-x-1 shrink-0">
                    {palette.hexes.map((hex, idx) => (
                      <span
                        key={idx}
                        className="w-4 h-4 rounded-full border border-white shadow-2xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 06. Outfit Style Type & Silhouette */}
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
            06. Outfit Style Type
          </label>
          <select
            value={preferences.outfitType}
            onChange={(e) => setPreferences((prev) => ({ ...prev, outfitType: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] text-xs font-medium text-[#231F1D] focus:bg-white transition-colors"
          >
            {OUTFIT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
            07. Body Silhouette / Fit
          </label>
          <select
            value={preferences.bodyType}
            onChange={(e) => setPreferences((prev) => ({ ...prev, bodyType: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] text-xs font-medium text-[#231F1D] focus:bg-white transition-colors"
          >
            <option value="">Select Silhouette / Fit (Optional)</option>
            {BODY_FIT_OPTIONS.map((fit) => (
              <option key={fit} value={fit}>
                {fit}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Wardrobe Integration Toggle & Extra Notes */}
      <div className="space-y-5 pt-4 border-t border-[#EFE7DC]">
        <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#F5ECD9]/55 border border-[#E5D1A8] cursor-pointer">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E5D1A8] text-[#7A3646] flex items-center justify-center shrink-0">
              <Shirt className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#231F1D]">Include My Wardrobe Items</p>
              <p className="text-xs text-[#59514B] mt-0.5">
                Prioritize items from your digital closet ({wardrobeCount} available)
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.useWardrobeItems}
            onChange={(e) => setPreferences((prev) => ({ ...prev, useWardrobeItems: e.target.checked }))}
            className="w-5 h-5 rounded accent-[#7A3646] cursor-pointer shrink-0"
          />
        </label>

        <div className="space-y-2">
          <label className="block text-xs font-semibold tracking-wide text-[#362F2B]">
            Additional Styling Notes (Optional)
          </label>
          <input
            type="text"
            value={preferences.extraNotes}
            onChange={(e) => setPreferences((prev) => ({ ...prev, extraNotes: e.target.value }))}
            placeholder="e.g., Comfortable shoes for walking, prefer gold jewelry, soft romantic mood..."
            className="w-full px-4 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-xs text-[#231F1D] placeholder:text-[#8A8078] transition-colors"
          />
        </div>
      </div>

      {/* Primary Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-4 rounded-2xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-sm shadow-sm active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2.5 disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer"
      >
        {isLoading ? (
          <>
            <div className="w-4 h-4 border-2 border-[#E5D1A8] border-t-transparent rounded-full animate-spin" />
            <span>Curating Your Outfit...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 text-[#E5D1A8]" />
            <span>Generate Personalized Outfit</span>
          </>
        )}
      </button>
    </form>
  );
};
