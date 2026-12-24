import React, { useState } from 'react';
import { OutfitRecommendation, OutfitPiece } from '../types';
import {
  ExternalLink,
  Search,
  Shirt,
  Tag,
  Footprints,
  Watch,
  Copy,
  Check,
  Sparkles,
  Layers,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';

interface ShopTheLookSectionProps {
  outfit: OutfitRecommendation;
  genderPreference?: string;
  className?: string;
  showHeaderTitle?: boolean;
  showFullLookLink?: boolean;
  showStylingTips?: boolean;
}

export const ShopTheLookSection: React.FC<ShopTheLookSectionProps> = ({
  outfit,
  genderPreference: propGender = '',
  className = '',
  showHeaderTitle = false,
  showFullLookLink = true,
  showStylingTips = true,
}) => {
  const genderPreference = propGender || outfit.gender || '';
  const [copiedQueryIndex, setCopiedQueryIndex] = useState<number | null>(null);

  const buildSearchQuery = (piece: OutfitPiece) => {
    if (piece.searchQuery && piece.searchQuery.trim().length > 3) {
      const qLower = piece.searchQuery.toLowerCase();
      if (qLower !== 'accessory' && !qLower.startsWith('accessory ')) {
        return piece.searchQuery.trim();
      }
    }

    const name = piece.name || '';
    const color = piece.color || '';
    const materialOrFit = piece.material || piece.materialOrFit || '';

    const genderLower = genderPreference.toLowerCase();
    let genderTag = '';
    if (genderLower.includes('men') && !genderLower.includes('women')) {
      genderTag = "men's";
    } else if (genderLower.includes('women')) {
      genderTag = "women's";
    }

    const nameLower = name.toLowerCase();
    const colorLower = color.toLowerCase();
    const queryParts: string[] = [];

    if (genderTag && !nameLower.includes(genderTag) && !nameLower.includes('women') && !nameLower.includes('men')) {
      queryParts.push(genderTag);
    }

    if (color && color.toLowerCase() !== 'coordinated' && !nameLower.includes(colorLower)) {
      queryParts.push(color);
    }

    queryParts.push(name);

    if (materialOrFit) {
      const matLower = materialOrFit.toLowerCase();
      if (!nameLower.includes(matLower)) {
        queryParts.push(materialOrFit);
      }
    }

    return queryParts.join(' ').replace(/\s+/g, ' ').trim();
  };

  const handleCopyQuery = (query: string, index: number) => {
    navigator.clipboard.writeText(query);
    setCopiedQueryIndex(index);
    setTimeout(() => setCopiedQueryIndex(null), 2500);
  };

  const validAccessories = (outfit?.accessories || []).filter(
    (acc) =>
      acc &&
      acc.name &&
      acc.name.trim() &&
      acc.name.trim().toLowerCase() !== 'accessory' &&
      !acc.name.trim().toLowerCase().startsWith('accessory ') &&
      acc.name.trim().toLowerCase() !== 'n/a'
  );

  const allPieces: {
    roleTitle: string;
    piece: OutfitPiece;
    icon: React.ReactNode;
    categoryLabel?: string;
  }[] = [
    ...(outfit?.top
      ? [{ roleTitle: 'Top', piece: outfit.top, icon: <Shirt className="w-4 h-4 text-[#7A3646]" /> }]
      : []),
    ...(outfit?.bottom
      ? [{ roleTitle: 'Bottom', piece: outfit.bottom, icon: <Tag className="w-4 h-4 text-[#7A3646]" /> }]
      : []),
    ...(outfit?.outerwear
      ? [
          {
            roleTitle: 'Outerwear',
            piece: outfit.outerwear,
            icon: <Layers className="w-4 h-4 text-[#7A3646]" />,
            categoryLabel: outfit.outerwear.specificCategory || 'Outerwear',
          },
        ]
      : []),
    ...(outfit?.footwear
      ? [{ roleTitle: 'Footwear', piece: outfit.footwear, icon: <Footprints className="w-4 h-4 text-[#7A3646]" /> }]
      : []),
    ...validAccessories.map((acc) => ({
      roleTitle: 'Accessory',
      piece: acc,
      icon: <Watch className="w-4 h-4 text-[#7A3646]" />,
      categoryLabel: acc.specificCategory || 'Accessory',
    })),
  ].filter((item) => Boolean(item.piece));

  const fullLookSearchQuery = `${genderPreference ? genderPreference + ' ' : ''}${outfit?.title || 'outfit'} ${outfit?.top?.name || ''} ${outfit?.bottom?.name || ''}`.trim();
  const fullLookSearchUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(fullLookSearchQuery)}`;

  return (
    <section
      id={`shop-the-look-${outfit?.id || 'main'}`}
      className={`space-y-6 ${className}`}
    >
      {/* Clean Sub-header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {showHeaderTitle && (
            <h3 className="font-serif font-semibold text-xl text-[#231F1D] mb-0.5">
              {outfit?.title || 'Curated Ensemble Pieces'}
            </h3>
          )}
          <div className="flex items-center gap-2 text-xs text-[#6E655E]">
            <span className="font-semibold text-[#231F1D]">Ensemble Breakdown &amp; Shopping</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {allPieces.length} {allPieces.length === 1 ? 'piece' : 'pieces'}
            </span>
          </div>
        </div>

        {showFullLookLink && (
          <a
            href={fullLookSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F3EDE4] hover:bg-[#E5D1A8]/70 text-[#231F1D] border border-[#E2D6C7] font-semibold text-xs transition-colors shrink-0"
            title="Find complete ensemble online"
          >
            <Search className="w-3.5 h-3.5 text-[#7A3646]" />
            <span>Find Full Look</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#6E655E]" />
          </a>
        )}
      </div>

      {/* Grid of Garment & Accessory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {allPieces.map((itemObj, index) => {
          const searchQuery = buildSearchQuery(itemObj.piece);
          const googleShoppingUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(
            searchQuery
          )}`;
          const isCopied = copiedQueryIndex === index;

          return (
            <div
              key={index}
              className="bg-[#FAF7F2] rounded-2xl p-5 border border-[#E8DFD4] hover:border-[#C7A773] transition-all duration-200 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                {/* Role & Color Swatch Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EDE4D8]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#7A3646]">
                    {itemObj.icon}
                    <span>{itemObj.categoryLabel || itemObj.roleTitle}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-[#59514B]">
                    <span
                      className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: itemObj.piece.hex || '#6E655E' }}
                      title={itemObj.piece.color}
                    />
                    <span className="truncate max-w-[96px]">{itemObj.piece.color}</span>
                  </div>
                </div>

                {/* Piece Title & Details */}
                <div className="space-y-1.5">
                  <h4 className="font-serif font-semibold text-[#231F1D] text-base leading-snug">
                    {itemObj.piece.name}
                  </h4>
                  {itemObj.piece.description && (
                    <p className="text-xs text-[#59514B] leading-relaxed line-clamp-3">
                      {itemObj.piece.description}
                    </p>
                  )}
                  {(itemObj.piece.material || itemObj.piece.materialOrFit) && (
                    <p className="text-[11px] text-[#6E655E] italic">
                      {itemObj.piece.material || itemObj.piece.materialOrFit}
                    </p>
                  )}
                </div>

                {/* Search Query Copy Bar */}
                <div className="bg-white px-3 py-2 rounded-xl border border-[#E8DFD4] flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2 text-[#59514B]">
                    <Search className="w-3 h-3 text-[#A9864B] shrink-0" />
                    <span className="truncate font-mono text-[11px]">
                      {searchQuery}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyQuery(searchQuery, index)}
                    className="p-1 rounded-md hover:bg-[#F3EDE4] text-[#6E655E] hover:text-[#231F1D] transition-colors shrink-0 cursor-pointer"
                    title="Copy search query"
                    aria-label="Copy search query"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Shopping Link CTA */}
              <a
                href={googleShoppingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                title={`Find "${searchQuery}" online`}
              >
                <span>Find This Item</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#E5D1A8]" />
              </a>
            </div>
          );
        })}
      </div>

      {/* Styling Tips & Advice (Single Source of Truth) */}
      {showStylingTips &&
        ((outfit?.proStylingTips && outfit.proStylingTips.length > 0) || outfit?.stylistExplanation) && (
          <div className="pt-4 border-t border-[#EFE7DC] grid md:grid-cols-2 gap-4">
            {outfit?.stylistExplanation && (
              <div className="bg-[#F6E9EC]/45 p-5 rounded-2xl border border-[#ECD6DC] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#7A3646]">
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span>Stylist Notes &amp; Harmony</span>
                </div>
                <p className="text-xs text-[#362F2B] leading-relaxed">
                  {outfit.stylistExplanation}
                </p>
              </div>
            )}

            {outfit?.proStylingTips && outfit.proStylingTips.length > 0 && (
              <div className="bg-[#F5ECD9]/50 p-5 rounded-2xl border border-[#E7D6B6] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#6B4E1E]">
                  <Sparkles className="w-4 h-4 shrink-0 text-[#A9864B]" />
                  <span>Pro Styling Tips</span>
                </div>
                <ul className="space-y-2">
                  {outfit.proStylingTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-[#362F2B] leading-relaxed">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#A9864B] shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
    </section>
  );
};
