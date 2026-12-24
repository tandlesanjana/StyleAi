import React, { useState } from 'react';
import { ImageStylingResult, OutfitRecommendation } from '../types';
import { ShopTheLookSection } from './ShopTheLookSection';
import { formatClientErrorMessage, safeParseJsonResponse } from '../utils/errorUtils';
import { processImageFile } from '../utils/imageUtils';
import { apiFetch } from '../utils/apiClient';
import {
  Camera,
  Upload,
  Sparkles,
  X,
  AlertCircle,
  Eye,
  RefreshCw,
} from 'lucide-react';

export const ImageStylist: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [genderPreference, setGenderPreference] = useState<string>("Women's");
  const [stylePreference, setStylePreference] = useState<string>('Casual / Everyday');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [compressionNotice, setCompressionNotice] = useState<string | null>(null);
  const [result, setResult] = useState<ImageStylingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (file: File | null | undefined) => {
    if (!file) return;

    setIsProcessingImage(true);
    setError(null);
    setCompressionNotice(null);

    try {
      const processed = await processImageFile(file);
      setMimeType(processed.mimeType);
      setSelectedImage(processed.dataUrl);
      setResult(null);
      if (processed.compressed) {
        const origMB = (processed.originalSizeBytes / (1024 * 1024)).toFixed(1);
        const finalMB = (processed.finalSizeBytes / (1024 * 1024)).toFixed(2);
        setCompressionNotice(`Photo optimized (${origMB} MB → ${finalMB} MB) for faster analysis.`);
      }
    } catch (err: unknown) {
      setError(formatClientErrorMessage(err));
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    void handleFileSelect(file);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFileSelect(file);
  };

  const handleClearImage = () => {
    setSelectedImage(null);
    setResult(null);
    setError(null);
    setCompressionNotice(null);
  };

  const handleAnalyzeAndStyle = async () => {
    if (!selectedImage) {
      setError('Please upload an image of a clothing item first.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiFetch('/api/gemini/style-uploaded-item', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64: selectedImage,
          mimeType,
          additionalNotes,
          genderPreference,
          stylePreference,
        }),
      });

      const { data, errorMessage } = await safeParseJsonResponse<{
        success?: boolean;
        result?: ImageStylingResult;
        error?: string;
      }>(response);

      if (
        response.ok &&
        data?.success &&
        data.result &&
        data.result.itemAnalysis &&
        Array.isArray(data.result.outfitIdeas) &&
        data.result.outfitIdeas.length > 0
      ) {
        setResult(data.result);
      } else {
        setError(
          formatClientErrorMessage(
            data?.error || errorMessage || 'Failed to analyze clothing item. Please try again.'
          )
        );
      }
    } catch (err: unknown) {
      setError(formatClientErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 py-2">
      {/* Editorial Header */}
      <div className="rounded-3xl bg-[#F3EDE4] border border-[#E5DACB] p-6 sm:p-10 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7A3646]">
          Photo Stylist
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-[#231F1D]">
          Upload Clothing &amp; Get Styled
        </h1>
        <p className="text-[#59514B] text-sm max-w-2xl leading-relaxed">
          Upload a photo of any garment — blazer, dress, sneakers, or denim jacket — and receive
          three complete, distinct outfit pairings built around your piece.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Upload & Controls Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E5DACB] shadow-xs space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl font-serif font-semibold text-[#231F1D]">
                Clothing Reference Photo
              </h2>
              <p className="text-xs text-[#6E655E]">
                Clear natural lighting helps identify fabric, color, and cut accurately.
              </p>
            </div>

            {/* Drag-and-Drop Upload Area / Balanced Preview */}
            {!selectedImage ? (
              <label
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`aspect-[4/3] border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 space-y-3.5 text-center ${
                  isDragging
                    ? 'border-[#7A3646] bg-[#F6E9EC]/65 scale-[1.01]'
                    : 'border-[#D9CCBC] hover:border-[#7A3646] bg-[#FAF7F2] hover:bg-[#F3EDE4]/70'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                    isDragging
                      ? 'bg-[#7A3646] text-[#FAF7F2]'
                      : 'bg-white border border-[#E5DACB] text-[#7A3646]'
                  }`}
                >
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#231F1D]">
                    {isProcessingImage
                      ? 'Optimizing your photo...'
                      : isDragging
                      ? 'Drop your photo to upload'
                      : 'Drag & drop a photo, or click to browse'}
                  </p>
                  <p className="text-xs text-[#6E655E]">JPG, PNG, or WEBP · up to 15 MB</p>
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="space-y-2">
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#E5DACB] bg-[#FAF7F2]">
                  <img
                    src={selectedImage}
                    alt="Uploaded clothing piece"
                    className="w-full h-full object-contain p-3"
                  />
                  <button
                    type="button"
                    onClick={handleClearImage}
                    aria-label="Remove uploaded photo"
                    className="absolute top-3 right-3 p-2 rounded-full bg-[#231F1D]/85 text-[#FAF7F2] hover:bg-[#7A3646] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {compressionNotice && (
                  <p className="text-[11px] text-[#6E655E] px-1">{compressionNotice}</p>
                )}
              </div>
            )}

            {/* Styling Controls */}
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#362F2B]">Gender</label>
                  <select
                    value={genderPreference}
                    onChange={(e) => setGenderPreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-xs font-medium text-[#231F1D] transition-colors"
                  >
                    <option value="Women's">Women&apos;s</option>
                    <option value="Men's">Men&apos;s</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#362F2B]">
                    Style Preference
                  </label>
                  <select
                    value={stylePreference}
                    onChange={(e) => setStylePreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-xs font-medium text-[#231F1D] transition-colors"
                  >
                    <option value="Casual / Everyday">Casual / Everyday</option>
                    <option value="Formal / Elegant">Formal / Elegant</option>
                    <option value="Party / Glam">Party / Glam</option>
                    <option value="College / Campus">College / Campus</option>
                    <option value="Office / Business">Office / Business</option>
                    <option value="Traditional / Ethnic">Traditional / Ethnic</option>
                    <option value="Streetwear / Edgy">Streetwear / Edgy</option>
                    <option value="Date Night">Date Night</option>
                    <option value="Minimal / Chic">Minimal / Chic</option>
                    <option value="Sporty / Athleisure">Sporty / Athleisure</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#362F2B]">
                  Optional Notes (Occasion or Vibe)
                </label>
                <input
                  type="text"
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="e.g., Ideas for an autumn dinner or office presentation..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-xs text-[#231F1D] placeholder:text-[#8A8078] transition-colors"
                />
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-[#F6E9EC] border border-[#E4C2CB] text-[#7A3646] text-xs flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                {selectedImage && (
                  <button
                    type="button"
                    onClick={handleAnalyzeAndStyle}
                    disabled={isLoading || isProcessingImage}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#7A3646] hover:bg-[#231F1D] text-[#FAF7F2] text-[11px] font-semibold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleAnalyzeAndStyle}
              disabled={isLoading || isProcessingImage || !selectedImage}
              className="w-full py-3.5 rounded-2xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#E5D1A8] border-t-transparent rounded-full animate-spin" />
                  <span>Analyzing Clothing Item...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#E5D1A8]" />
                  <span>Style This Item</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-7 space-y-6">
          {!result && !isLoading && (
            <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-[#D9CCBC] space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F3EDE4] text-[#7A3646] flex items-center justify-center mx-auto">
                <Camera className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-semibold text-[#231F1D] text-xl">
                Ready to Style Your Piece
              </h3>
              <p className="text-xs text-[#6E655E] max-w-sm mx-auto leading-relaxed">
                Upload a clothing photo on the left and click &ldquo;Style This Item&rdquo; to
                receive three tailored outfit ideas with shopping links.
              </p>
            </div>
          )}

          {isLoading && (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#E5DACB] space-y-4">
              <div className="w-10 h-10 border-2 border-[#7A3646] border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="space-y-1">
                <h3 className="font-serif font-semibold text-[#231F1D] text-xl">
                  Analyzing Fabric &amp; Silhouette
                </h3>
                <p className="text-xs text-[#6E655E]">
                  Identifying item details, color harmony, and curating three complete pairings...
                </p>
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-6 animate-fadeIn">
              {/* Item Analysis Summary */}
              <div className="bg-[#F3EDE4] rounded-3xl p-6 border border-[#E5DACB] space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#7A3646]">
                  <Eye className="w-4 h-4" />
                  <span>Visual Garment Analysis</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
                  <div className="bg-white/80 rounded-xl p-3 border border-[#E8DFD4]">
                    <span className="text-[11px] text-[#6E655E] block">Detected Item</span>
                    <span className="text-xs font-semibold text-[#231F1D] mt-0.5 block">
                      {result.itemAnalysis.detectedItem}
                    </span>
                  </div>
                  <div className="bg-white/80 rounded-xl p-3 border border-[#E8DFD4]">
                    <span className="text-[11px] text-[#6E655E] block">Category</span>
                    <span className="text-xs font-semibold text-[#231F1D] mt-0.5 block">
                      {result.itemAnalysis.category}
                    </span>
                  </div>
                  <div className="bg-white/80 rounded-xl p-3 border border-[#E8DFD4]">
                    <span className="text-[11px] text-[#6E655E] block">Primary Color</span>
                    <span className="text-xs font-semibold text-[#231F1D] mt-0.5 block">
                      {result.itemAnalysis.primaryColor}
                    </span>
                  </div>
                  <div className="bg-white/80 rounded-xl p-3 border border-[#E8DFD4]">
                    <span className="text-[11px] text-[#6E655E] block">Style Vibe</span>
                    <span className="text-xs font-semibold text-[#7A3646] mt-0.5 block">
                      {result.itemAnalysis.styleVibe}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3 Curated Outfit Ideas (Deduplicated Find Full Look & Stylist Advice) */}
              <div className="space-y-5">
                <h3 className="text-2xl font-serif font-semibold text-[#231F1D]">
                  Curated Outfit Styling Ideas
                </h3>

                {result.outfitIdeas.map((idea, idx) => {
                  const outfitObj: OutfitRecommendation = {
                    id: `photo-stylist-${idx}-${Date.now()}`,
                    title: idea.lookName,
                    vibeTag: result.itemAnalysis.styleVibe || 'Stylist Pick',
                    occasion: idea.occasion,
                    gender: genderPreference,
                    stylePreference,
                    top: {
                      name:
                        result.itemAnalysis.category?.toLowerCase().includes('top') ||
                        result.itemAnalysis.category?.toLowerCase().includes('shirt')
                          ? result.itemAnalysis.detectedItem
                          : idea.pairingPieces[0] || 'Top Piece',
                      category: 'top',
                      color: result.itemAnalysis.primaryColor || 'Primary',
                      hex: idea.colorPalette[0]?.hex || '#362F2B',
                      description: `Anchor piece: ${result.itemAnalysis.detectedItem}`,
                    },
                    bottom: {
                      name:
                        result.itemAnalysis.category?.toLowerCase().includes('pant') ||
                        result.itemAnalysis.category?.toLowerCase().includes('skirt') ||
                        result.itemAnalysis.category?.toLowerCase().includes('jean')
                          ? result.itemAnalysis.detectedItem
                          : idea.pairingPieces.find(
                              (p) =>
                                p.toLowerCase().includes('jean') ||
                                p.toLowerCase().includes('pant') ||
                                p.toLowerCase().includes('skirt') ||
                                p.toLowerCase().includes('trouser')
                            ) ||
                            idea.pairingPieces[1] ||
                            'Bottom Piece',
                      category: 'bottom',
                      color: 'Coordinated',
                      hex: idea.colorPalette[1]?.hex || '#6E655E',
                      description: 'Coordinated bottom garment',
                    },
                    footwear: {
                      name:
                        idea.pairingPieces.find(
                          (p) =>
                            p.toLowerCase().includes('shoe') ||
                            p.toLowerCase().includes('sneaker') ||
                            p.toLowerCase().includes('boot') ||
                            p.toLowerCase().includes('loafer') ||
                            p.toLowerCase().includes('heel')
                        ) ||
                        idea.pairingPieces[2] ||
                        'Footwear',
                      category: 'footwear',
                      color: 'Coordinated',
                      hex: idea.colorPalette[2]?.hex || '#231F1D',
                      description: 'Coordinated footwear pairing',
                    },
                    accessories: idea.pairingPieces
                      .slice(2)
                      .filter((p) => p && p.trim() && p.trim().toLowerCase() !== 'accessory')
                      .map((p, pIdx) => {
                        const trimmed = p.trim();
                        const pLower = trimmed.toLowerCase();
                        const specCategory = pLower.includes('earring')
                          ? 'Earrings'
                          : pLower.includes('necklace')
                          ? 'Necklace'
                          : pLower.includes('watch')
                          ? 'Watch'
                          : pLower.includes('bag') ||
                            pLower.includes('clutch') ||
                            pLower.includes('tote')
                          ? 'Handbag'
                          : pLower.includes('sunglass')
                          ? 'Sunglasses'
                          : pLower.includes('belt')
                          ? 'Belt'
                          : undefined;
                        return {
                          name: trimmed,
                          category: 'accessory' as const,
                          color: 'Accent',
                          hex: idea.colorPalette[pIdx + 3]?.hex || '#A9864B',
                          description: `Finishing ${trimmed.toLowerCase()} pairing.`,
                          specificCategory: specCategory,
                          searchQuery: trimmed,
                        };
                      }),
                    colorPalette: idea.colorPalette,
                    stylistExplanation: idea.stylingAdvice,
                    proStylingTips: [],
                    createdAt: new Date().toISOString(),
                  };

                  return (
                    <article
                      key={idx}
                      className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E5DACB] shadow-xs space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7DC] pb-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-medium text-[#7A3646]">
                            <span>Look {idx + 1}</span>
                            <span aria-hidden="true" className="text-[#C7B7A6]">
                              ·
                            </span>
                            <span>{idea.occasion}</span>
                          </div>
                          <h4 className="text-xl font-serif font-semibold text-[#231F1D]">
                            {idea.lookName}
                          </h4>
                        </div>

                        {/* Palette Preview */}
                        {idea.colorPalette && idea.colorPalette.length > 0 && (
                          <div className="flex items-center gap-1.5" title="Look Color Palette">
                            {idea.colorPalette.map((p, pIdx) => (
                              <span
                                key={pIdx}
                                className="w-5 h-5 rounded-full border border-black/15"
                                style={{ backgroundColor: p.hex }}
                                title={p.name}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Single Breakdown, Single Find Full Look, Single Stylist Advice */}
                      <ShopTheLookSection
                        outfit={outfitObj}
                        genderPreference={genderPreference}
                        showHeaderTitle={false}
                        showFullLookLink={true}
                        showStylingTips={true}
                      />
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
