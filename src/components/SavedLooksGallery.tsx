import React, { useState } from 'react';
import { OutfitRecommendation, UserProfile } from '../types';
import { OutfitCard } from './OutfitCard';
import { Heart, Search } from 'lucide-react';

interface SavedLooksGalleryProps {
  savedLooks: OutfitRecommendation[];
  setSavedLooks: React.Dispatch<React.SetStateAction<OutfitRecommendation[]>>;
  userProfile?: UserProfile;
}

export const SavedLooksGallery: React.FC<SavedLooksGalleryProps> = ({
  savedLooks,
  setSavedLooks,
  userProfile,
}) => {
  const [selectedOccasionFilter, setSelectedOccasionFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const occasions = ['All', ...Array.from(new Set(savedLooks.map((l) => l.occasion).filter(Boolean)))];

  const handleDeleteLook = (id: string) => {
    setSavedLooks((prev) => prev.filter((l) => l.id !== id));
  };

  const filteredLooks = savedLooks.filter((look) => {
    const matchesOccasion = selectedOccasionFilter === 'All' || look.occasion === selectedOccasionFilter;
    const matchesSearch =
      (look.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (look.vibeTag || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (look.top?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (look.bottom?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesOccasion && matchesSearch;
  });

  return (
    <div className="space-y-8 py-2">
      {/* Editorial Gallery Header */}
      <div className="rounded-3xl bg-[#F3EDE4] border border-[#E5DACB] p-6 sm:p-10 space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7A3646]">
          Curated Lookbook
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-[#231F1D]">
          Saved Outfits{' '}
          <span className="font-normal text-[#6E655E] tabular-nums">({savedLooks.length})</span>
        </h1>
        <p className="text-[#59514B] text-sm max-w-xl leading-relaxed">
          Your personal collection of saved looks, complete with color palettes, shopping search
          links, and printable style reports.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#E5DACB]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {occasions.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setSelectedOccasionFilter(occ)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedOccasionFilter === occ
                  ? 'bg-[#231F1D] text-[#FAF7F2]'
                  : 'bg-[#FAF7F2] text-[#59514B] hover:bg-[#F3EDE4] hover:text-[#231F1D]'
              }`}
            >
              {occ}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#8A8078] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved looks..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-xs text-[#231F1D] placeholder:text-[#8A8078] transition-colors"
          />
        </div>
      </div>

      {/* Looks Collection */}
      {savedLooks.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-[#D9CCBC] space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F6E9EC] text-[#7A3646] flex items-center justify-center mx-auto">
            <Heart className="w-5 h-5" />
          </div>
          <h3 className="font-serif font-semibold text-[#231F1D] text-xl">No saved looks yet</h3>
          <p className="text-xs text-[#6E655E] max-w-sm mx-auto leading-relaxed">
            Generate outfits in &ldquo;Get Styled&rdquo; or &ldquo;Skin &amp; Palette&rdquo; and
            select &ldquo;Save Look&rdquo; to curate your lookbook.
          </p>
        </div>
      ) : filteredLooks.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-[#D9CCBC] space-y-3">
          <Heart className="w-8 h-8 text-[#A9864B] mx-auto" />
          <h3 className="font-serif font-semibold text-[#231F1D] text-lg">
            No Matching Saved Looks
          </h3>
          <p className="text-xs text-[#6E655E] max-w-sm mx-auto leading-relaxed">
            Try clearing your occasion filter or searching with a different keyword.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedOccasionFilter('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-full bg-[#F3EDE4] hover:bg-[#EBE3D7] text-[#231F1D] text-xs font-semibold transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredLooks.map((look) => (
            <div key={look.id}>
              <OutfitCard
                outfit={look}
                userProfile={userProfile}
                isSaved={true}
                onSaveLook={() => handleDeleteLook(look.id)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
