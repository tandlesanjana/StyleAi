import React, { useState } from 'react';
import { UserProfile, SkinToneAnalysisResult, OutfitRecommendation } from '../types';
import { ShopTheLookSection } from './ShopTheLookSection';
import { ErrorBoundary } from './ErrorBoundary';
import { formatClientErrorMessage, safeParseJsonResponse } from '../utils/errorUtils';
import { processImageFile } from '../utils/imageUtils';
import { apiFetch } from '../utils/apiClient';
import {
  Sparkles,
  Camera,
  X,
  AlertCircle,
  CheckCircle2,
  Palette,
  ShieldAlert,
  Crown,
  BookmarkPlus,
  RefreshCw,
  ExternalLink,
  Scissors,
  Shirt,
  Download,
  Info,
  Heart,
  Sliders,
} from 'lucide-react';

interface SkinToneAnalyzerProps {
  userProfile?: UserProfile;
  onUpdateProfile?: (updatedProfile: Partial<UserProfile>) => void;
  onSaveLook?: (outfit: OutfitRecommendation) => void;
}

const OCCASIONS = [
  'All / Versatile',
  'Casual',
  'College',
  'Office',
  'Interview',
  'Formal',
  'Party',
  'Wedding',
  'Date Night',
  'Traditional',
  'Streetwear',
  'Other',
];

const buildItemSearchQuery = (pieceName?: string, genderPreference?: string): string => {
  if (!pieceName || typeof pieceName !== 'string') return '';
  const genderLower = (genderPreference || '').toLowerCase();
  let genderTag = '';
  if (genderLower.includes('men') && !genderLower.includes('women')) {
    genderTag = "men's";
  } else if (genderLower.includes('women')) {
    genderTag = "women's";
  }

  const pieceLower = pieceName.toLowerCase();
  const queryParts: string[] = [];

  if (genderTag && !pieceLower.includes('men') && !pieceLower.includes('women')) {
    queryParts.push(genderTag);
  }

  queryParts.push(pieceName);

  return queryParts.join(' ').replace(/\s+/g, ' ').trim();
};

export const SkinToneAnalyzer: React.FC<SkinToneAnalyzerProps> = ({
  userProfile,
  onUpdateProfile,
  onSaveLook,
}) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isProcessingImage, setIsProcessingImage] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [compressionNotice, setCompressionNotice] = useState<string | null>(null);
  const [isRefreshingRecs, setIsRefreshingRecs] = useState<boolean>(false);
  const [selectedOccasion, setSelectedOccasion] = useState<string>('All / Versatile');
  const [result, setResult] = useState<SkinToneAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedAction, setFailedAction] = useState<
    { type: 'analyze' } | { type: 'refresh'; occasion: string } | null
  >(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [savedLookIds, setSavedLookIds] = useState<Set<string>>(new Set());

  const handleFileSelect = async (file: File | null | undefined) => {
    if (!file) return;

    setIsProcessingImage(true);
    setError(null);
    setFailedAction(null);
    setCompressionNotice(null);

    try {
      const processed = await processImageFile(file);
      setMimeType(processed.mimeType);
      setSelectedImage(processed.dataUrl);
      setResult(null);
      setSaveSuccessMsg(null);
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

  const handleAnalyze = async (occasionOverride?: string) => {
    if (!selectedImage) {
      setError('Please upload a photo of your face or skin surface first.');
      setFailedAction(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setFailedAction(null);
    setSaveSuccessMsg(null);

    const occasionToUse = occasionOverride || selectedOccasion;

    try {
      const response = await apiFetch('/api/gemini/analyze-skin-tone', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64: selectedImage,
          mimeType,
          selectedOccasion: occasionToUse,
          userProfile,
        }),
      });

      const { data, errorMessage } = await safeParseJsonResponse<{
        success?: boolean;
        result?: SkinToneAnalysisResult;
        error?: string;
      }>(response);

      if (
        response.ok &&
        data?.success &&
        data.result &&
        data.result.skinToneCategory &&
        data.result.undertone
      ) {
        setResult(data.result);
        setFailedAction(null);
      } else {
        setError(
          formatClientErrorMessage(
            data?.error || errorMessage || 'Failed to analyze skin tone. Please try again.'
          )
        );
        setFailedAction({ type: 'analyze' });
      }
    } catch (err: unknown) {
      setError(formatClientErrorMessage(err));
      setFailedAction({ type: 'analyze' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshRecommendations = async (newOccasion?: string, previousOccasion?: string) => {
    if (!result) return;

    const occasionToUse = newOccasion || selectedOccasion;
    setIsRefreshingRecs(true);
    setError(null);
    setFailedAction(null);

    try {
      const response = await apiFetch('/api/gemini/generate-skin-tone-recommendations', {
        method: 'POST',
        body: JSON.stringify({
          skinToneCategory: result.skinToneCategory,
          undertone: result.undertone,
          recommendedColors: result.recommendedColors,
          selectedOccasion: occasionToUse,
          userProfile,
        }),
      });

      const { data, errorMessage } = await safeParseJsonResponse<{
        success?: boolean;
        styleRecommendations?: SkinToneAnalysisResult['styleRecommendations'];
        outfitRecommendations?: OutfitRecommendation[];
        hairstyles?: SkinToneAnalysisResult['hairstyles'];
        smartAccessories?: SkinToneAnalysisResult['smartAccessories'];
        error?: string;
      }>(response);

      if (response.ok && data?.success) {
        const hasOutfits = Array.isArray(data.outfitRecommendations) && data.outfitRecommendations.length > 0;
        const hasHairstyles = Array.isArray(data.hairstyles) && data.hairstyles.length > 0;
        const hasAccessories = Array.isArray(data.smartAccessories) && data.smartAccessories.length > 0;
        const hasStyleRecs = Boolean(
          data.styleRecommendations &&
            (data.styleRecommendations.explanation ||
              (Array.isArray(data.styleRecommendations.dos) && data.styleRecommendations.dos.length > 0))
        );

        if (!hasOutfits && !hasHairstyles && !hasAccessories && !hasStyleRecs) {
          if (previousOccasion) setSelectedOccasion(previousOccasion);
          setError(
            'The AI returned an incomplete styling refresh. Your previous outfits, hairstyles, and accessories have been preserved.'
          );
          setFailedAction({ type: 'refresh', occasion: occasionToUse });
          return;
        }

        if (newOccasion) {
          setSelectedOccasion(newOccasion);
        }

        setResult((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            styleRecommendations: hasStyleRecs ? data.styleRecommendations : prev.styleRecommendations,
            outfitRecommendations: hasOutfits ? data.outfitRecommendations : prev.outfitRecommendations,
            hairstyles: hasHairstyles ? data.hairstyles : prev.hairstyles,
            smartAccessories: hasAccessories ? data.smartAccessories : prev.smartAccessories,
          };
        });
        setFailedAction(null);
      } else {
        if (previousOccasion) setSelectedOccasion(previousOccasion);
        const baseMsg = formatClientErrorMessage(
          data?.error || errorMessage || 'Failed to generate updated recommendations.'
        );
        setError(`${baseMsg} Your previous recommendations have been preserved.`);
        setFailedAction({ type: 'refresh', occasion: occasionToUse });
      }
    } catch (err: unknown) {
      if (previousOccasion) setSelectedOccasion(previousOccasion);
      setError(`${formatClientErrorMessage(err)} Your previous recommendations have been preserved.`);
      setFailedAction({ type: 'refresh', occasion: occasionToUse });
    } finally {
      setIsRefreshingRecs(false);
    }
  };

  const handleOccasionChange = (occ: string) => {
    if (occ === selectedOccasion || isRefreshingRecs) return;
    const prevOccasion = selectedOccasion;
    setSelectedOccasion(occ);
    if (result) {
      void handleRefreshRecommendations(occ, prevOccasion);
    }
  };

  const handleRetryFailedAction = () => {
    if (!failedAction) return;
    if (failedAction.type === 'analyze') {
      void handleAnalyze();
    } else {
      void handleRefreshRecommendations(failedAction.occasion, selectedOccasion);
    }
  };

  const handleApplyToProfile = () => {
    if (!result || !onUpdateProfile) return;

    const newRecommendedColorNames = (result.recommendedColors || []).map((c) => c.name);

    onUpdateProfile({
      skinTone: `${result.skinToneCategory} (${result.undertone} Undertone)`,
      skinUndertone: result.undertone,
      recommendedJewelryMetal: result.recommendedJewelryMetal,
      recommendedColors: result.recommendedColors || [],
      neutralColors: result.recommendedNeutrals || [],
      accentColors: result.accentColors || [],
      lessComplementaryColors: result.lessComplementaryColors || [],
      favoriteColors: Array.from(
        new Set([...(userProfile?.favoriteColors || []), ...newRecommendedColorNames])
      ),
    });

    setSaveSuccessMsg('Your Style Profile has been updated with your Skin & Palette analysis.');
    setTimeout(() => setSaveSuccessMsg(null), 4000);
  };

  const handleSaveOutfit = (outfit: OutfitRecommendation) => {
    if (onSaveLook) {
      onSaveLook(outfit);
      setSavedLookIds((prev) => {
        const next = new Set(prev);
        if (next.has(outfit.id)) {
          next.delete(outfit.id);
        } else {
          next.add(outfit.id);
        }
        return next;
      });
    }
  };

  const handleDownloadReport = () => {
    if (!result) return;

    const reportText = `==================================================
StyleAI - Personal Color Harmony & Skin Tone Analysis Report
Generated: ${new Date().toLocaleDateString()}
==================================================

1. COLOR HARMONY ANALYSIS
--------------------------------------------------
Estimated Skin Tone: ${result.skinToneCategory}
Undertone: ${result.undertone}
Recommended Jewelry Metal: ${result.recommendedJewelryMetal}

Highly Complementary Clothing Colors:
${(result.recommendedColors || []).map((c) => `- ${c.name} (${c.hex})`).join('\n')}

Best Neutral Anchors:
${(result.recommendedNeutrals || []).map((c) => `- ${c.name} (${c.hex})`).join('\n')}

Accent Pop Shades:
${(result.accentColors || []).map((c) => `- ${c.name} (${c.hex})`).join('\n')}

Less Complementary Tones:
${(result.lessComplementaryColors || []).map((c) => `- ${c.name}`).join('\n')}

2. PERSONALIZED STYLING GUIDANCE
--------------------------------------------------
Contrast Level: ${result.styleRecommendations?.contrastLevel || 'Medium Contrast'}
Recommended Fabrics: ${(result.styleRecommendations?.recommendedFabrics || []).join(', ')}

Styling Do's:
${(result.styleRecommendations?.dos || []).map((d) => `- ${d}`).join('\n')}

Styling Cautions:
${(result.styleRecommendations?.cautions || []).map((c) => `- ${c}`).join('\n')}

Stylist Rationale:
${result.styleRecommendations?.explanation || ''}

3. RECOMMENDED OUTFITS
--------------------------------------------------
${(result.outfitRecommendations || [])
  .map(
    (look, i) => `
Look ${i + 1}: ${look.title} (${look.occasion})
- Top: ${look.top?.name || 'N/A'}
- Bottom: ${look.bottom?.name || 'N/A'}
${look.outerwear ? `- Outerwear: ${look.outerwear.name}\n` : ''}- Footwear: ${look.footwear?.name || 'N/A'}
- Accessories: ${(look.accessories || []).map((a) => a.name).join(', ')}
- Stylist Tip: ${look.proStylingTips?.[0] || look.stylistExplanation}
`
  )
  .join('\n')}

4. RECOMMENDED HAIRSTYLES
--------------------------------------------------
${(result.hairstyles || []).map((h) => `- ${h.name} (${h.maintenanceLevel} Maintenance): ${h.whyItWorks}`).join('\n')}

--------------------------------------------------
${result.disclaimer}
`;

    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `StyleAI-SkinTone-Report-${Date.now()}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      {/* Main Skin Tone Analysis Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5DACB] shadow-xs space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE7DC] pb-5">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-[#F6E9EC] text-[#7A3646]">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-serif font-semibold text-[#231F1D]">
                Skin Tone &amp; Undertone Analysis
              </h2>
              <p className="text-xs text-[#6E655E] mt-0.5">
                Visual estimate for flattering color palettes, jewelry metals, contrast, and tailored outfits.
              </p>
            </div>
          </div>

          {userProfile?.skinTone && (
            <div className="text-left sm:text-right">
              <span className="text-[11px] text-[#6E655E] block">Saved in Profile</span>
              <span className="text-xs font-semibold text-[#7A3646]">{userProfile.skinTone}</span>
            </div>
          )}
        </div>

        {/* Target Occasion Filter Bar */}
        <div className="space-y-2.5 bg-[#FAF7F2] p-4 rounded-2xl border border-[#E8DFD4]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#231F1D] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#7A3646]" />
              <span>Target Occasion Focus</span>
            </span>
            <span className="text-[11px] text-[#6E655E]">
              Switch occasions to refresh looks without re-uploading
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {OCCASIONS.map((occ) => (
              <button
                key={occ}
                type="button"
                disabled={isRefreshingRecs}
                onClick={() => handleOccasionChange(occ)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                  selectedOccasion === occ
                    ? 'bg-[#231F1D] text-[#FAF7F2]'
                    : 'bg-white text-[#59514B] hover:text-[#231F1D] hover:bg-[#F3EDE4] border border-[#E5DACB]'
                }`}
              >
                {occ}
              </button>
            ))}
          </div>
        </div>

        {/* Upload & Palette Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Upload Column */}
          <div className="lg:col-span-5 space-y-4">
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
                  <Camera className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#231F1D]">
                    {isProcessingImage
                      ? 'Optimizing your photo...'
                      : isDragging
                      ? 'Drop your portrait here'
                      : 'Drag & drop a portrait, or click to browse'}
                  </p>
                  <p className="text-xs text-[#6E655E]">JPG, PNG, or WEBP · natural daylight recommended</p>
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
                    alt="Skin tone reference"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove portrait photo"
                    onClick={() => {
                      setSelectedImage(null);
                      setResult(null);
                      setError(null);
                      setFailedAction(null);
                      setCompressionNotice(null);
                    }}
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

            {error && (
              <div className="p-3.5 rounded-xl bg-[#F6E9EC] border border-[#E4C2CB] text-[#7A3646] text-xs flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                {failedAction && (
                  <button
                    type="button"
                    onClick={handleRetryFailedAction}
                    disabled={isLoading || isRefreshingRecs || isProcessingImage}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#7A3646] hover:bg-[#231F1D] text-[#FAF7F2] text-[11px] font-semibold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${isLoading || isRefreshingRecs ? 'animate-spin' : ''}`}
                    />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleAnalyze()}
              disabled={isLoading || isProcessingImage || !selectedImage}
              className="w-full py-3.5 rounded-2xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#E5D1A8]" />
                  <span>Analyzing Color Harmony...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#E5D1A8]" />
                  <span>Analyze Skin Tone &amp; Generate Styling</span>
                </>
              )}
            </button>
          </div>

          {/* Initial Palette Analysis Column */}
          <div className="lg:col-span-7 space-y-5">
            {!result && !isLoading && (
              <div className="bg-[#FAF7F2] rounded-2xl p-10 border border-dashed border-[#D9CCBC] text-center space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-white border border-[#E5DACB] text-[#7A3646] flex items-center justify-center mx-auto">
                  <Palette className="w-5 h-5" />
                </div>
                <h4 className="font-serif font-semibold text-[#231F1D] text-lg">
                  No Portrait Analyzed Yet
                </h4>
                <p className="text-xs text-[#6E655E] max-w-xs mx-auto leading-relaxed">
                  Upload a natural-light portrait or skin reference photo to reveal your best
                  clothing colors, undertone, jewelry metals, and tailored looks.
                </p>
              </div>
            )}

            {isLoading && (
              <div className="bg-[#FAF7F2] rounded-2xl p-10 border border-[#E5DACB] text-center space-y-3">
                <div className="w-8 h-8 border-2 border-[#7A3646] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-[#231F1D]">
                  Evaluating undertone, color harmony, and generating personalized looks...
                </p>
              </div>
            )}

            {result && (
              <div className="space-y-5 animate-fadeIn">
                {/* Editorial Palette Dossier Card */}
                <div className="bg-[#F3EDE4] rounded-2xl p-6 border border-[#E5DACB] space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2D6C7] pb-4">
                    <div>
                      <span className="text-[11px] font-medium text-[#6E655E] block">
                        Estimated Skin Tone
                      </span>
                      <h3 className="text-2xl font-serif font-semibold text-[#231F1D] mt-0.5">
                        {result.skinToneCategory}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                      <span className="text-[#7A3646]">{result.undertone} Undertone</span>
                      <span aria-hidden="true" className="text-[#C7B7A6]">
                        ·
                      </span>
                      <span className="text-[#6B4E1E]">{result.recommendedJewelryMetal} Metals</span>
                    </div>
                  </div>

                  {/* Color Swatch Groups */}
                  <div className="space-y-4">
                    <div>
                      <span className="text-xs font-semibold text-[#231F1D] block mb-2">
                        Highly Complementary Clothing Colors
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {result.recommendedColors.map((c, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-2 bg-white border border-[#E5DACB] px-3 py-1.5 rounded-xl text-xs"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span className="font-medium text-[#231F1D]">{c.name}</span>
                            <span className="text-[10px] text-[#6E655E] font-mono tabular-nums">
                              {c.hex}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-[#231F1D] block mb-2">
                        Best Neutral Anchors
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {result.recommendedNeutrals.map((c, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-2 bg-white border border-[#E5DACB] px-3 py-1.5 rounded-xl text-xs"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span className="font-medium text-[#231F1D]">{c.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <span className="text-xs font-semibold text-[#6B4E1E] block mb-2">
                          Accent Pop Shades
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {result.accentColors.map((c, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-lg bg-white text-[#231F1D] text-xs border border-[#E5DACB] inline-flex items-center gap-1.5"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: c.hex }}
                              />
                              <span>{c.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-xs font-semibold text-[#6E655E] block mb-2">
                          Less Complementary Tones
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {result.lessComplementaryColors.map((c, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] text-[#7A716A] text-xs border border-[#E5DACB] line-through"
                            >
                              {c.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Disclaimer */}
                  <div className="p-3 rounded-xl bg-white/80 border border-[#E5DACB] text-[11px] text-[#59514B] flex items-start gap-2 leading-relaxed">
                    <ShieldAlert className="w-4 h-4 text-[#A9864B] shrink-0 mt-0.5" />
                    <p>{result.disclaimer}</p>
                  </div>
                </div>

                {/* Single Save-to-Profile Action */}
                {onUpdateProfile && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleApplyToProfile}
                      className="w-full py-3 rounded-xl bg-[#7A3646] hover:bg-[#231F1D] text-[#FAF7F2] font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <BookmarkPlus className="w-4 h-4 text-[#E5D1A8]" />
                      <span>Use Palette in My Style Profile</span>
                    </button>

                    {saveSuccessMsg && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs text-center font-medium flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>{saveSuccessMsg}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 1: PERSONALIZED STYLE RECOMMENDATIONS */}
      {result?.styleRecommendations && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5DACB] shadow-xs space-y-6 animate-fadeIn">
          <div className="flex items-center gap-3 border-b border-[#EFE7DC] pb-4">
            <div className="p-2.5 rounded-xl bg-[#F5ECD9] text-[#6B4E1E]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-serif font-semibold text-[#231F1D]">
                Personalized Style Guidance
              </h3>
              <p className="text-xs text-[#6E655E]">
                Practical contrast, texture, and styling guidance tailored to your undertone.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8DFD4] space-y-1">
              <span className="text-[11px] font-medium text-[#6E655E] block">Contrast Level</span>
              <p className="text-base font-serif font-semibold text-[#231F1D]">
                {result.styleRecommendations.contrastLevel}
              </p>
            </div>

            <div className="bg-[#F5ECD9]/55 rounded-2xl p-4 border border-[#E5D1A8] space-y-1">
              <span className="text-[11px] font-medium text-[#6B4E1E] block">Jewelry Metal</span>
              <p className="text-base font-serif font-semibold text-[#231F1D]">
                {result.recommendedJewelryMetal} Finishes
              </p>
            </div>

            <div className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8DFD4] space-y-1.5">
              <span className="text-[11px] font-medium text-[#6E655E] block">
                Favored Fabrics &amp; Textures
              </span>
              <p className="text-xs font-medium text-[#231F1D] leading-relaxed">
                {(result.styleRecommendations.recommendedFabrics || []).join(' · ')}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-[#FAF7F2] rounded-2xl p-5 border border-[#E8DFD4] space-y-3">
              <h4 className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Styling Do&apos;s</span>
              </h4>
              <ul className="space-y-2">
                {(result.styleRecommendations?.dos || []).map((d, i) => (
                  <li key={i} className="text-xs text-[#362F2B] flex items-start gap-2 leading-relaxed">
                    <span className="text-emerald-700 font-semibold shrink-0">✓</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#F6E9EC]/45 rounded-2xl p-5 border border-[#ECD6DC] space-y-3">
              <h4 className="text-xs font-semibold text-[#7A3646] flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#7A3646] shrink-0" />
                <span>Styling Cautions</span>
              </h4>
              <ul className="space-y-2">
                {(result.styleRecommendations?.cautions || []).map((c, i) => (
                  <li key={i} className="text-xs text-[#362F2B] flex items-start gap-2 leading-relaxed">
                    <span className="text-[#7A3646] font-semibold shrink-0">!</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {result.styleRecommendations?.explanation && (
            <p className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8DFD4] text-xs text-[#362F2B] leading-relaxed">
              <strong className="font-semibold text-[#231F1D]">Color Harmony Rationale: </strong>
              {result.styleRecommendations.explanation}
            </p>
          )}
        </div>
      )}

      {/* SECTION 2: PERSONALIZED OUTFIT RECOMMENDATIONS (DEDUPLICATED) */}
      {result?.outfitRecommendations && result.outfitRecommendations.length > 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5DACB] shadow-xs space-y-6 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7DC] pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#F6E9EC] text-[#7A3646]">
                <Shirt className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-serif font-semibold text-[#231F1D]">
                  Personalized Outfit Suggestions
                </h3>
                <p className="text-xs text-[#6E655E]">
                  Complete outfit combinations tailored to your color harmony.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleRefreshRecommendations()}
              disabled={isRefreshingRecs}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F3EDE4] hover:bg-[#E5D1A8]/60 text-[#231F1D] border border-[#E2D6C7] text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#7A3646] ${isRefreshingRecs ? 'animate-spin' : ''}`} />
              <span>{isRefreshingRecs ? 'Refreshing...' : 'Generate New Outfits'}</span>
            </button>
          </div>

          {error && failedAction?.type === 'refresh' && (
            <div className="p-3.5 rounded-xl bg-[#F6E9EC] border border-[#E4C2CB] text-[#7A3646] text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={handleRetryFailedAction}
                disabled={isRefreshingRecs}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#7A3646] hover:bg-[#231F1D] text-[#FAF7F2] text-[11px] font-semibold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshingRecs ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            </div>
          )}

          <ErrorBoundary
            fallback={
              <div className="p-4 bg-[#F5ECD9] border border-[#E5D1A8] rounded-xl text-xs text-[#362F2B]">
                Outfit recommendations encountered a temporary display issue. Click &ldquo;Generate New Outfits&rdquo; above to retry.
              </div>
            }
          >
            <div className="space-y-6">
              {result.outfitRecommendations.map((look, idx) => {
                const isSaved = savedLookIds.has(look.id);

                return (
                  <ErrorBoundary key={look.id || idx}>
                    <div className="bg-white rounded-2xl p-6 border border-[#E8DFD4] space-y-5">
                      {/* Look Header (Single Title + Save + Palette Swatches) */}
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFE7DC] pb-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#7A3646]">
                            <span>Look {idx + 1}</span>
                            <span aria-hidden="true" className="text-[#C7B7A6]">
                              ·
                            </span>
                            <span>{look.occasion}</span>
                            {look.vibeTag && (
                              <>
                                <span aria-hidden="true" className="text-[#C7B7A6]">
                                  ·
                                </span>
                                <span className="text-[#6E655E]">{look.vibeTag}</span>
                              </>
                            )}
                          </div>
                          <h4 className="text-xl font-serif font-semibold text-[#231F1D]">
                            {look.title}
                          </h4>
                        </div>

                        <div className="flex items-center gap-3">
                          {(look.colorPalette || []).length > 0 && (
                            <div className="hidden sm:flex items-center -space-x-1" title="Look Palette">
                              {(look.colorPalette || []).slice(0, 5).map((cp, cpIdx) => (
                                <span
                                  key={cpIdx}
                                  className="w-4 h-4 rounded-full border border-white shadow-2xs"
                                  style={{ backgroundColor: cp.hex }}
                                  title={cp.name}
                                />
                              ))}
                            </div>
                          )}

                          {onSaveLook && (
                            <button
                              type="button"
                              onClick={() => handleSaveOutfit(look)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border cursor-pointer ${
                                isSaved
                                  ? 'bg-[#7A3646] text-[#FAF7F2] border-[#7A3646]'
                                  : 'bg-[#FAF7F2] text-[#231F1D] hover:bg-[#F3EDE4] border-[#DED2C3]'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#FAF7F2]' : 'text-[#7A3646]'}`} />
                              <span>{isSaved ? 'Saved' : 'Save Look'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Single Breakdown, Single Find Full Look, Single Stylist Rationale */}
                      <ShopTheLookSection
                        outfit={look}
                        genderPreference={userProfile?.gender}
                        showHeaderTitle={false}
                        showFullLookLink={true}
                        showStylingTips={true}
                      />
                    </div>
                  </ErrorBoundary>
                );
              })}
            </div>
          </ErrorBoundary>
        </div>
      )}

      {/* SECTION 3: HAIRSTYLES & SMART ACCESSORIES */}
      {(result?.hairstyles?.length || result?.smartAccessories?.length) && (
        <div className="grid md:grid-cols-2 gap-6">
          {result?.hairstyles && result.hairstyles.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5DACB] shadow-xs space-y-4 animate-fadeIn">
              <div className="flex items-center gap-3 border-b border-[#EFE7DC] pb-3.5">
                <div className="p-2.5 rounded-xl bg-[#F5ECD9] text-[#6B4E1E]">
                  <Scissors className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-semibold text-[#231F1D]">
                    Complementary Hairstyles
                  </h3>
                  <p className="text-xs text-[#6E655E]">
                    Cuts and styling tailored to frame your features and color harmony.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {result.hairstyles.map((hair, i) => {
                  const hairSearchQuery = buildItemSearchQuery(
                    `${hair.name} hair styling product`,
                    userProfile?.gender
                  );
                  const hairSearchUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(
                    hairSearchQuery
                  )}`;

                  return (
                    <div
                      key={i}
                      className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8DFD4] space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-sm font-serif font-semibold text-[#231F1D]">
                          {hair.name}
                        </h4>
                        <span className="text-[11px] font-medium text-[#6E655E] shrink-0">
                          {hair.maintenanceLevel} care
                        </span>
                      </div>

                      <p className="text-xs text-[#362F2B] leading-relaxed">{hair.whyItWorks}</p>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDE4D8]">
                        <p className="text-[11px] text-[#6E655E] italic flex-1 min-w-[160px]">
                          Tip: {hair.stylingTip}
                        </p>

                        <a
                          href={hairSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] text-[11px] font-semibold transition-colors shrink-0"
                          title={`Search for "${hairSearchQuery}" online`}
                        >
                          <span>Find Product</span>
                          <ExternalLink className="w-3 h-3 text-[#E5D1A8]" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {result?.smartAccessories && result.smartAccessories.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5DACB] shadow-xs space-y-4 animate-fadeIn">
              <div className="flex items-center gap-3 border-b border-[#EFE7DC] pb-3.5">
                <div className="p-2.5 rounded-xl bg-[#F6E9EC] text-[#7A3646]">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-semibold text-[#231F1D]">
                    Curated Smart Accessories
                  </h3>
                  <p className="text-xs text-[#6E655E]">
                    Metals and finishing pieces harmonized to your undertone.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {result.smartAccessories.map((acc, i) => {
                  const accQuery = buildItemSearchQuery(acc.name, userProfile?.gender);
                  const accSearchUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(
                    accQuery
                  )}`;

                  return (
                    <div
                      key={i}
                      className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8DFD4] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-semibold text-[#7A3646]">{acc.category}</span>
                          <span aria-hidden="true" className="text-[#C7B7A6]">
                            ·
                          </span>
                          <span className="text-[#6E655E] truncate">{acc.metalOrColor}</span>
                        </div>
                        <p
                          className="text-sm font-serif font-semibold text-[#231F1D] truncate"
                          title={acc.name}
                        >
                          {acc.name}
                        </p>
                        <p className="text-xs text-[#59514B] line-clamp-2">{acc.description}</p>
                      </div>

                      <a
                        href={accSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] text-[11px] font-semibold transition-colors"
                        title={`Search for "${accQuery}" online`}
                      >
                        <span>Shop</span>
                        <ExternalLink className="w-3 h-3 text-[#E5D1A8]" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: EXPORT FOOTER (No Duplicate Save to Profile Button) */}
      {result && (
        <div className="bg-[#F3EDE4] rounded-3xl p-6 sm:p-8 border border-[#E5DACB] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-lg font-serif font-semibold text-[#231F1D]">
              Export Your Color Harmony Report
            </h4>
            <p className="text-xs text-[#59514B] max-w-md">
              Download your full skin tone palette, styling guidance, and outfit suggestions for
              reference anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#E5D1A8]" />
            <span>Download Report (.txt)</span>
          </button>
        </div>
      )}
    </div>
  );
};
