import React, { useState } from 'react';
import { UserProfile, OutfitRecommendation } from '../types';
import { SkinToneAnalyzer } from './SkinToneAnalyzer';
import { Check, Save } from 'lucide-react';

interface UserProfileSectionProps {
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  wardrobeCount: number;
  savedCount: number;
  onSaveLook?: (outfit: OutfitRecommendation) => void;
}

const PREFERRED_STYLES_LIST = [
  'Chic Minimalist',
  'Smart Casual',
  'Streetwear Edgy',
  'Monochrome',
  'Parisian Tailored',
  'Vintage Retro',
  'Boho Eclectic',
  'Athleisure Luxury',
];

const COLOR_SWATCHES = [
  { name: 'Black', hex: '#1E293B' },
  { name: 'Gold', hex: '#F59E0B' },
  { name: 'White', hex: '#E2E8F0' },
  { name: 'Emerald', hex: '#065F46' },
  { name: 'Violet', hex: '#7C3AED' },
  { name: 'Burgundy', hex: '#881337' },
  { name: 'Camel', hex: '#B45309' },
];

export const UserProfileSection: React.FC<UserProfileSectionProps> = ({
  userProfile,
  setUserProfile,
  wardrobeCount,
  savedCount,
  onSaveLook,
}) => {
  const [profileData, setProfileData] = useState<UserProfile>(userProfile);
  const [isSavedNotice, setIsSavedNotice] = useState(false);

  React.useEffect(() => {
    setProfileData(userProfile);
  }, [userProfile]);

  const handleStyleToggle = (styleName: string) => {
    setProfileData((prev) => {
      const exists = prev.preferredStyles.includes(styleName);
      if (exists) {
        return { ...prev, preferredStyles: prev.preferredStyles.filter((s) => s !== styleName) };
      } else {
        return { ...prev, preferredStyles: [...prev.preferredStyles, styleName] };
      }
    });
  };

  const handleColorToggle = (hex: string) => {
    setProfileData((prev) => {
      const exists = prev.favoriteColors.includes(hex);
      if (exists) {
        return { ...prev, favoriteColors: prev.favoriteColors.filter((c) => c !== hex) };
      } else {
        return { ...prev, favoriteColors: [...prev.favoriteColors, hex] };
      }
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setUserProfile(profileData);
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-8 py-2">
      {/* Editorial Profile Header */}
      <div className="rounded-3xl bg-[#F3EDE4] border border-[#E5DACB] p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7A3646]">
            Personal Style Profile
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-[#231F1D]">
            {profileData.name ? `${profileData.name}’s Fashion Persona` : 'Your Fashion Persona'}
          </h1>
          <p className="text-[#59514B] text-sm max-w-xl leading-relaxed">
            Set your default silhouette, height notes, and favorite palette so every outfit
            recommendation starts tailored to you.
          </p>
        </div>

        {/* Clean Tabular Summary */}
        <div className="flex items-center gap-6 bg-white px-6 py-4 rounded-2xl border border-[#E5DACB] shrink-0">
          <div>
            <span className="block text-2xl font-serif font-semibold text-[#231F1D] tabular-nums">
              {wardrobeCount}
            </span>
            <span className="text-xs text-[#6E655E]">Wardrobe Items</span>
          </div>
          <div className="w-px h-9 bg-[#EFE7DC]" />
          <div>
            <span className="block text-2xl font-serif font-semibold text-[#7A3646] tabular-nums">
              {savedCount}
            </span>
            <span className="text-xs text-[#6E655E]">Saved Looks</span>
          </div>
        </div>
      </div>

      {/* Preferences Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5DACB] shadow-xs space-y-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7DC] pb-4">
          <h2 className="text-xl font-serif font-semibold text-[#231F1D]">
            Profile &amp; Styling Defaults
          </h2>
          {isSavedNotice && (
            <span className="inline-flex items-center gap-1.5 text-emerald-800 text-xs font-semibold animate-fadeIn">
              <Check className="w-4 h-4 text-emerald-700" />
              <span>Preferences saved</span>
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-6 text-xs">
          <div className="space-y-1.5">
            <label className="block font-semibold text-[#362F2B]">Display Name</label>
            <input
              type="text"
              value={profileData.name}
              onChange={(e) => setProfileData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D] font-medium transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#362F2B]">Gender / Style Focus</label>
            <select
              value={profileData.gender || ''}
              onChange={(e) => setProfileData((prev) => ({ ...prev, gender: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D] font-medium transition-colors"
            >
              <option value="">Select Style Focus...</option>
              <option value="Women's">Women&apos;s</option>
              <option value="Men's">Men&apos;s</option>
              <option value="Unisex">Unisex</option>
              <option value="Women's & Unisex">Women&apos;s &amp; Unisex</option>
              <option value="Men's & Unisex">Men&apos;s &amp; Unisex</option>
              <option value="Androgynous Minimalist">Androgynous Minimalist</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#362F2B]">Body Type / Silhouette</label>
            <input
              type="text"
              value={profileData.bodyType || ''}
              onChange={(e) => setProfileData((prev) => ({ ...prev, bodyType: e.target.value }))}
              placeholder="e.g., Hourglass, Athletic, Petite..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D] font-medium transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#362F2B]">
              Skin Tone (For Color Harmony)
            </label>
            <select
              value={profileData.skinTone || ''}
              onChange={(e) => setProfileData((prev) => ({ ...prev, skinTone: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D] font-medium transition-colors"
            >
              <option value="">Not set / Analyze below</option>
              <option value="Fair / Ivory Cool">Fair / Ivory Cool</option>
              <option value="Warm Olive / Golden Tan">Warm Olive / Golden Tan</option>
              <option value="Dusky / Warm Amber">Dusky / Warm Amber</option>
              <option value="Deep Espresso / Bronze">Deep Espresso / Bronze</option>
              <option value="Neutral Wheatish">Neutral Wheatish</option>
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="block font-semibold text-[#362F2B]">Height / Fit Notes</label>
            <input
              type="text"
              value={profileData.heightFit || ''}
              onChange={(e) => setProfileData((prev) => ({ ...prev, heightFit: e.target.value }))}
              placeholder="e.g., 5'7&quot; / Regular Fit, prefers high-rise trousers..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D] font-medium transition-colors"
            />
          </div>
        </div>

        {/* Favorite Colors */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-[#362F2B]">
            Default Favorite Palette
          </label>
          <div className="flex flex-wrap gap-2">
            {COLOR_SWATCHES.map((c) => {
              const isSelected = (profileData.favoriteColors || []).includes(c.hex);
              return (
                <button
                  key={c.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleColorToggle(c.hex)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] font-semibold'
                      : 'bg-[#FAF7F2] border-[#E5DACB] text-[#362F2B] hover:border-[#C7A773]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                  {isSelected && <Check className="w-3 h-3 text-[#E5D1A8]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Style Vibes */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-[#362F2B]">
            Preferred Style Vibes
          </label>
          <div className="flex flex-wrap gap-2">
            {PREFERRED_STYLES_LIST.map((style) => {
              const isSelected = (profileData.preferredStyles || []).includes(style);
              return (
                <button
                  key={style}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleStyleToggle(style)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#7A3646] text-[#FAF7F2] border-[#7A3646]'
                      : 'bg-[#FAF7F2] text-[#59514B] border-[#E5DACB] hover:bg-[#F3EDE4] hover:text-[#231F1D]'
                  }`}
                >
                  {style}
                </button>
              );
            })}
          </div>
        </div>

        {/* Save Button */}
        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#E5D1A8]" />
          <span>Save Profile Preferences</span>
        </button>
      </form>

      {/* Embedded Skin Tone Analyzer */}
      <SkinToneAnalyzer
        userProfile={userProfile}
        onUpdateProfile={(updated) => {
          setUserProfile((prev) => ({ ...prev, ...updated }));
        }}
        onSaveLook={onSaveLook}
      />
    </div>
  );
};
