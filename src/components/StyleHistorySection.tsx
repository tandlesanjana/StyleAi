import React from 'react';
import { OutfitRecommendation } from '../types';
import {
  History,
  Trash2,
  Heart,
  Calendar,
  ArrowRight,
  Clock,
} from 'lucide-react';

interface StyleHistorySectionProps {
  historyLooks: OutfitRecommendation[];
  savedLooks: OutfitRecommendation[];
  onSelectLook: (outfit: OutfitRecommendation) => void;
  onSaveLook: (outfit: OutfitRecommendation) => void;
  onClearHistory: () => void;
}

export const StyleHistorySection: React.FC<StyleHistorySectionProps> = ({
  historyLooks,
  savedLooks,
  onSelectLook,
  onSaveLook,
  onClearHistory,
}) => {
  if (!historyLooks || historyLooks.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-[#E5DACB] text-center space-y-3">
        <Clock className="w-7 h-7 text-[#A9864B] mx-auto" />
        <h3 className="font-serif font-semibold text-[#231F1D] text-lg">No Recent Looks Yet</h3>
        <p className="text-xs text-[#6E655E] max-w-sm mx-auto leading-relaxed">
          Outfits you generate will appear here so you can revisit and compare previous ideas anytime.
        </p>
      </div>
    );
  }

  const isSaved = (id: string) => savedLooks.some((s) => s.id === id);

  return (
    <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5DACB] shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE7DC] pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#F3EDE4] text-[#7A3646]">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-serif font-semibold text-[#231F1D]">
              Recent Style History
            </h3>
            <p className="text-xs text-[#6E655E]">
              Recently generated outfit iterations from your styling sessions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="px-3.5 py-2 rounded-full bg-[#FAF7F2] hover:bg-[#F6E9EC] text-[#59514B] hover:text-[#7A3646] border border-[#E5DACB] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear History</span>
        </button>
      </div>

      {/* Grid of History Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {historyLooks.map((look) => {
          const saved = isSaved(look.id);
          return (
            <div
              key={look.id}
              className="bg-[#FAF7F2] rounded-2xl p-5 border border-[#E8DFD4] hover:border-[#C7A773] transition-all duration-200 space-y-4 flex flex-col justify-between group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E655E]">
                  <span className="font-semibold text-[#7A3646] truncate">
                    {look.vibeTag || look.occasion}
                  </span>
                  <span className="flex items-center gap-1 shrink-0 tabular-nums">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {new Date(look.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </span>
                </div>

                <h4 className="font-serif font-semibold text-base text-[#231F1D] group-hover:text-[#7A3646] transition-colors">
                  {look.title}
                </h4>

                <p className="text-xs text-[#59514B] line-clamp-2 leading-relaxed">
                  {[look.top?.name, look.bottom?.name, look.footwear?.name]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              {/* Swatch & Actions Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-[#E8DFD4]">
                <div className="flex items-center -space-x-1.5">
                  {(look.colorPalette || []).slice(0, 4).map((c, i) => (
                    <span
                      key={i}
                      className="w-4 h-4 rounded-full border border-white shadow-2xs"
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveLook(look)}
                    className={`p-2 rounded-full transition-colors cursor-pointer ${
                      saved
                        ? 'bg-[#F6E9EC] text-[#7A3646]'
                        : 'bg-white border border-[#E5DACB] hover:bg-[#F3EDE4] text-[#59514B]'
                    }`}
                    title={saved ? 'Saved in Collection' : 'Save to Lookbook'}
                    aria-label={saved ? 'Remove from Saved Looks' : 'Save Look'}
                  >
                    <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-[#7A3646]' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectLook(look)}
                    className="px-3.5 py-1.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs transition-colors inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View</span>
                    <ArrowRight className="w-3 h-3 text-[#E5D1A8]" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
