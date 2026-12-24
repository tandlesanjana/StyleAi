import React from 'react';
import { OutfitRecommendation, UserProfile } from '../types';
import {
  X,
  Printer,
  Sparkles,
  Shirt,
  Tag,
  Footprints,
  Palette,
  Scissors,
  CheckCircle2,
  FileText,
} from 'lucide-react';

interface StyleReportModalProps {
  outfit: OutfitRecommendation;
  userProfile?: UserProfile;
  onClose: () => void;
}

export const StyleReportModal: React.FC<StyleReportModalProps> = ({
  outfit,
  userProfile,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="StyleAI Lookbook Report"
      className="fixed inset-0 z-50 bg-[#231F1D]/70 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto animate-fadeIn"
    >
      {/* Modal Container */}
      <div className="bg-[#FAF7F2] text-[#231F1D] rounded-3xl w-full max-w-4xl max-h-[92dvh] overflow-y-auto scrollbar-thin border border-[#E5DACB] shadow-2xl relative print:p-0 print:border-none print:shadow-none print:max-h-none print:static print:w-full">
        {/* Sticky Print & Close Bar (Hidden when printing) */}
        <div className="sticky top-0 z-20 bg-[#F3EDE4]/95 backdrop-blur-md text-[#231F1D] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 border-b border-[#E5DACB] print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4.5 h-4.5 text-[#7A3646] shrink-0" />
            <span className="font-serif font-semibold text-sm sm:text-base text-[#231F1D] truncate">
              StyleAI Lookbook Report
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs inline-flex items-center gap-2 transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4 text-[#E5D1A8]" />
              <span className="hidden sm:inline">Print / Save PDF</span>
              <span className="sm:hidden">Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white hover:bg-[#EBE3D7] text-[#6E655E] hover:text-[#231F1D] border border-[#E0D4C4] transition-colors"
              title="Close Report"
              aria-label="Close report"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE MAGAZINE REPORT BODY */}
        <div className="p-5 sm:p-10 space-y-8 bg-white print:p-6">
          {/* Magazine Cover Header */}
          <div className="border-b border-[#231F1D] pb-6 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[#9E5263] text-[11px] font-semibold uppercase tracking-[0.16em]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>StyleAI Editorial Dossier</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-serif font-semibold tracking-tight text-[#231F1D]">
                {outfit.title}
              </h1>
              <p className="text-[#6E655E] font-sans text-xs">
                Curated for <strong className="text-[#231F1D]">{userProfile?.name || 'Valued Client'}</strong> ·{' '}
                {outfit.vibeTag}
              </p>
            </div>

            <div className="text-left sm:text-right font-sans text-xs text-[#59514B] space-y-0.5 shrink-0">
              <p className="font-semibold uppercase tracking-[0.12em] text-[10px] text-[#8C8178]">
                Styling Context
              </p>
              <p>
                <strong className="text-[#231F1D]">Occasion:</strong> {outfit.occasion}
              </p>
              <p>
                <strong className="text-[#231F1D]">Date:</strong>{' '}
                {new Date(outfit.createdAt).toLocaleDateString()}
              </p>
              {userProfile?.skinTone && (
                <p>
                  <strong className="text-[#231F1D]">Skin Tone:</strong> {userProfile.skinTone}
                </p>
              )}
            </div>
          </div>

          {/* Core Outfit Grid */}
          <div className="space-y-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#8C8178] border-b border-[#EBE3D7] pb-2">
              01. Core Garments &amp; Footwear
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Top */}
              {outfit.top && (
                <div className="bg-[#FAF7F2] p-5 rounded-2xl border border-[#E5DACB] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6E655E] flex items-center gap-1.5">
                      <Shirt className="w-3.5 h-3.5 text-[#7A3646]" />
                      <span>Top Layer</span>
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#D4C6B4]"
                      style={{ backgroundColor: outfit.top.hex || '#333' }}
                    />
                  </div>
                  <h3 className="font-serif font-semibold text-[#231F1D] text-base leading-snug">
                    {outfit.top.name}
                  </h3>
                  <p className="text-xs text-[#59514B] leading-relaxed">{outfit.top.description}</p>
                  <span className="inline-block text-[11px] text-[#6E655E] font-medium pt-0.5">
                    {outfit.top.color}
                    {outfit.top.materialOrFit ? ` · ${outfit.top.materialOrFit}` : ''}
                  </span>
                </div>
              )}

              {/* Bottom */}
              {outfit.bottom && (
                <div className="bg-[#FAF7F2] p-5 rounded-2xl border border-[#E5DACB] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6E655E] flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#7A3646]" />
                      <span>Bottom Garment</span>
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#D4C6B4]"
                      style={{ backgroundColor: outfit.bottom.hex || '#333' }}
                    />
                  </div>
                  <h3 className="font-serif font-semibold text-[#231F1D] text-base leading-snug">
                    {outfit.bottom.name}
                  </h3>
                  <p className="text-xs text-[#59514B] leading-relaxed">{outfit.bottom.description}</p>
                  <span className="inline-block text-[11px] text-[#6E655E] font-medium pt-0.5">
                    {outfit.bottom.color}
                    {outfit.bottom.materialOrFit ? ` · ${outfit.bottom.materialOrFit}` : ''}
                  </span>
                </div>
              )}

              {/* Footwear */}
              {outfit.footwear && (
                <div className="bg-[#FAF7F2] p-5 rounded-2xl border border-[#E5DACB] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6E655E] flex items-center gap-1.5">
                      <Footprints className="w-3.5 h-3.5 text-[#7A3646]" />
                      <span>Footwear</span>
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#D4C6B4]"
                      style={{ backgroundColor: outfit.footwear.hex || '#333' }}
                    />
                  </div>
                  <h3 className="font-serif font-semibold text-[#231F1D] text-base leading-snug">
                    {outfit.footwear.name}
                  </h3>
                  <p className="text-xs text-[#59514B] leading-relaxed">{outfit.footwear.description}</p>
                  <span className="inline-block text-[11px] text-[#6E655E] font-medium pt-0.5">
                    {outfit.footwear.color}
                    {outfit.footwear.materialOrFit ? ` · ${outfit.footwear.materialOrFit}` : ''}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Smart Accessory Breakdown */}
          {(() => {
            const validAccs = (outfit.accessories || []).filter(
              (acc) => acc && acc.name && acc.name.trim() && acc.name.trim().toLowerCase() !== 'accessory'
            );
            if (validAccs.length === 0) return null;

            return (
              <div className="space-y-4">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#8C8178] border-b border-[#EBE3D7] pb-2">
                  02. Accessories &amp; Jewelry
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {validAccs.map((acc, i) => (
                    <div key={i} className="p-4 rounded-2xl border border-[#E5DACB] bg-[#FAF7F2] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A3646] bg-[#F6E9EC] px-2 py-0.5 rounded-md border border-[#EBC7CF]">
                          {acc.specificCategory || 'Accessory'}
                        </span>
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-[#D4C6B4] shrink-0"
                          style={{ backgroundColor: acc.hex }}
                        />
                      </div>
                      <h4 className="font-serif font-semibold text-sm text-[#231F1D]">{acc.name}</h4>
                      <p className="text-xs text-[#59514B] leading-relaxed">{acc.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Color Palette & Hairstyle Recommendations */}
          <div className="grid md:grid-cols-2 gap-8">
            {/* Color Palette */}
            <div className="space-y-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#8C8178] border-b border-[#EBE3D7] pb-2 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#7A3646]" />
                <span>03. Color Harmony Palette</span>
              </h2>

              <div className="flex flex-wrap gap-2 pt-1">
                {outfit.colorPalette.map((cp, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-[#E5DACB] text-xs"
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-[#D4C6B4] shrink-0"
                      style={{ backgroundColor: cp.hex }}
                    />
                    <span className="font-semibold text-[#231F1D]">{cp.name}</span>
                    <span className="text-[10px] text-[#8C8178] font-mono">{cp.hex}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Hairstyles */}
            {outfit.hairstyles && outfit.hairstyles.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#8C8178] border-b border-[#EBE3D7] pb-2 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-[#7A3646]" />
                  <span>04. Recommended Hairstyles</span>
                </h2>

                <div className="space-y-3">
                  {outfit.hairstyles.map((hair, i) => (
                    <div key={i} className="bg-[#FAF7F2] p-4 rounded-2xl border border-[#E5DACB] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-serif font-semibold text-sm text-[#231F1D]">{hair.name}</h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F5ECD9] text-[#7A5D2A] border border-[#E5D1A8] font-semibold uppercase shrink-0">
                          {hair.maintenanceLevel}
                        </span>
                      </div>
                      <p className="text-xs text-[#59514B]">
                        <strong className="text-[#231F1D]">Why it works:</strong> {hair.whyItWorks}
                      </p>
                      <p className="text-xs text-[#6E655E] italic">{hair.stylingTip}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Stylist Explanation & Pro Tips */}
          <div className="bg-[#231F1D] text-[#FAF7F2] rounded-2xl p-6 space-y-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E5D1A8] block mb-1.5">
                Editorial Stylist Rationale
              </span>
              <p className="text-xs text-[#EBE3D7] leading-relaxed italic">{outfit.stylistExplanation}</p>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E5D1A8] block">
                Pro Styling Tips
              </span>
              <div className="grid sm:grid-cols-3 gap-3">
                {outfit.proStylingTips.map((tip, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-xs text-[#E5DACB] bg-white/5 p-3 rounded-xl border border-white/10"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#E5D1A8] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Branding */}
          <div className="pt-5 border-t border-[#EBE3D7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-[#8C8178]">
            <span>Curated by StyleAI Personal Fashion Director</span>
            <span>StyleAI Editorial Dossier · Personal Styling Report</span>
          </div>
        </div>
      </div>
    </div>
  );
};
