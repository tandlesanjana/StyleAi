import React, { useState } from 'react';
import { OutfitRecommendation, UserProfile } from '../types';
import { ShopTheLookSection } from './ShopTheLookSection';
import { StyleReportModal } from './StyleReportModal';
import {
  Heart,
  RotateCcw,
  Palette,
  Share2,
  Scissors,
  FileText,
  Check,
} from 'lucide-react';

interface OutfitCardProps {
  outfit: OutfitRecommendation;
  userProfile?: UserProfile;
  onGenerateAnother?: () => void;
  onSaveLook?: (outfit: OutfitRecommendation) => void;
  onClear?: () => void;
  isSaved?: boolean;
}

export const OutfitCard: React.FC<OutfitCardProps> = ({
  outfit,
  userProfile,
  onGenerateAnother,
  onSaveLook,
  onClear,
  isSaved = false,
}) => {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const copyColor = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1800);
  };

  const copySummaryText = () => {
    const validAccessories = (outfit.accessories || [])
      .filter((a) => a && a.name && a.name.toLowerCase() !== 'accessory')
      .map((a) => a.name)
      .join(', ');

    const summary = `
${outfit.title || 'Outfit Look'} (${outfit.vibeTag || ''})
Occasion: ${outfit.occasion || 'Everyday'}

${outfit.top ? `Top: ${outfit.top.name} (${outfit.top.color})` : ''}
${outfit.bottom ? `Bottom: ${outfit.bottom.name} (${outfit.bottom.color})` : ''}
${outfit.footwear ? `Shoes: ${outfit.footwear.name} (${outfit.footwear.color})` : ''}
${validAccessories ? `Accessories: ${validAccessories}` : ''}

Stylist Notes: ${outfit.stylistExplanation || ''}
Palette: ${(outfit.colorPalette || []).map((p) => p?.name).filter(Boolean).join(', ')}

Styled with StyleAI
`.trim();

    navigator.clipboard.writeText(summary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const metaItems = [
    outfit.gender,
    outfit.stylePreference,
    outfit.occasion,
    outfit.vibeTag,
    outfit.fromWardrobe ? 'Wardrobe Integrated' : null,
  ].filter(Boolean) as string[];

  return (
    <article className="bg-white text-[#231F1D] rounded-3xl p-6 sm:p-8 lg:p-10 border border-[#E5DACB] shadow-xs space-y-8 animate-fadeIn">
      {/* Editorial Card Header (Single Title + Single Action Bar) */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 border-b border-[#EFE7DC] pb-6">
        <div className="space-y-2">
          {metaItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#7A3646]">
              {metaItems.map((item, idx) => (
                <React.Fragment key={`${item}-${idx}`}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#C7B7A6]">
                      ·
                    </span>
                  )}
                  <span>{item}</span>
                </React.Fragment>
              ))}
            </div>
          )}

          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-[#231F1D] tracking-tight leading-tight">
            {outfit.title}
          </h2>
        </div>

        {/* Single Action Bar (No Duplicate Buttons in Footer) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSaveLook && (
            <button
              type="button"
              onClick={() => onSaveLook(outfit)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                isSaved
                  ? 'bg-[#7A3646] text-[#FAF7F2] border-[#7A3646]'
                  : 'bg-[#FAF7F2] hover:bg-[#F3EDE4] text-[#231F1D] border-[#DED2C3]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#FAF7F2]' : 'text-[#7A3646]'}`} />
              <span>{isSaved ? 'Saved' : 'Save Look'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF7F2] hover:bg-[#F3EDE4] text-[#231F1D] border border-[#DED2C3] text-xs font-semibold transition-colors cursor-pointer"
            title="View or print editorial style report"
          >
            <FileText className="w-3.5 h-3.5 text-[#A9864B]" />
            <span>Style Report</span>
          </button>

          <button
            type="button"
            onClick={copySummaryText}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FAF7F2] hover:bg-[#F3EDE4] text-[#59514B] hover:text-[#231F1D] border border-[#DED2C3] text-xs font-medium transition-colors cursor-pointer"
            title="Copy outfit summary"
            aria-label="Copy outfit summary"
          >
            {copiedSummary ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span className="text-emerald-800 font-semibold">Copied</span>
              </>
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Ensemble Breakdown & Shopping Links (Title Hidden to Prevent Duplication) */}
      <ShopTheLookSection
        outfit={outfit}
        genderPreference={userProfile?.gender}
        showHeaderTitle={false}
        showFullLookLink={true}
        showStylingTips={true}
      />

      {/* Hairstyle Recommendations */}
      {outfit.hairstyles && outfit.hairstyles.length > 0 && (
        <div className="pt-6 border-t border-[#EFE7DC] space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#7A3646]">
            <Scissors className="w-4 h-4" />
            <span>Recommended Hairstyles</span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {outfit.hairstyles.map((hair, idx) => (
              <div
                key={idx}
                className="bg-[#FAF7F2] p-5 rounded-2xl border border-[#E8DFD4] space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-serif font-semibold text-base text-[#231F1D]">{hair.name}</h4>
                  <span className="text-[11px] font-medium text-[#6E655E] shrink-0">
                    {hair.maintenanceLevel} care
                  </span>
                </div>
                <p className="text-xs text-[#362F2B] leading-relaxed">{hair.whyItWorks}</p>
                <p className="text-xs text-[#6E655E] italic">Tip: {hair.stylingTip}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Color Palette Preview */}
      {outfit.colorPalette && outfit.colorPalette.length > 0 && (
        <div className="pt-6 border-t border-[#EFE7DC] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#7A3646]">
              <Palette className="w-4 h-4" />
              <span>Coordinated Color Palette</span>
            </div>
            <span className="text-[11px] text-[#6E655E]">Click a swatch to copy hex</span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {outfit.colorPalette.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => copyColor(item.hex)}
                className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3EDE4] border border-[#E5DACB] transition-colors text-xs cursor-pointer"
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: item.hex }}
                />
                <span className="font-medium text-[#231F1D]">{item.name}</span>
                <span className="text-[11px] text-[#6E655E] font-mono tabular-nums">
                  {copiedHex === item.hex ? 'Copied' : item.hex}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clean Footer for Generation Controls Only */}
      {(onGenerateAnother || onClear) && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-[#EFE7DC]">
          {onGenerateAnother ? (
            <button
              type="button"
              onClick={onGenerateAnother}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs transition-colors active:scale-[0.99] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#E5D1A8]" />
              <span>Generate Another Variation</span>
            </button>
          ) : (
            <div />
          )}

          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="px-4 py-2 rounded-full text-[#6E655E] hover:text-[#231F1D] hover:bg-[#F3EDE4] text-xs font-medium transition-colors cursor-pointer"
            >
              Clear Result
            </button>
          )}
        </div>
      )}

      {/* Editorial Report Modal */}
      {showReportModal && (
        <StyleReportModal
          outfit={outfit}
          userProfile={userProfile}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </article>
  );
};
