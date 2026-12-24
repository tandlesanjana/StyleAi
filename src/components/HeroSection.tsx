import React from 'react';
import { ActiveTab } from '../types';
import { STYLE_CATEGORIES } from '../data/mockData';
import {
  Sparkles,
  Camera,
  Shirt,
  Heart,
  ArrowRight,
  Sliders,
  Zap,
  Crown,
  Briefcase,
  GraduationCap,
  Award,
  Coffee,
} from 'lucide-react';

interface HeroSectionProps {
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedOccasion: (occasion: string) => void;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Casual: Coffee,
  Formal: Award,
  Party: Sparkles,
  College: GraduationCap,
  Office: Briefcase,
  Traditional: Crown,
  Streetwear: Zap,
  'Date Night': Heart,
};

const EDITORIAL_SWATCHES = [
  { name: 'Warm Ivory', hex: '#FAF7F2' },
  { name: 'Dusty Rose', hex: '#B97A88' },
  { name: 'Champagne', hex: '#DFC79A' },
  { name: 'Espresso', hex: '#362F2B' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  setActiveTab,
  setSelectedOccasion,
}) => {
  const handleCategoryClick = (catId: string) => {
    setSelectedOccasion(catId);
    setActiveTab('generator');
  };

  return (
    <div className="space-y-16 py-4 pb-12">
      {/* Editorial Split Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#F3EDE4] border border-[#E5DACB] p-8 sm:p-12 lg:p-14">
        {/* Soft Editorial Blush & Champagne Ambient Tints */}
        <div className="absolute -top-28 right-12 w-80 h-80 bg-[#F6E9EC] rounded-full blur-3xl opacity-80 pointer-events-none" />
        <div className="absolute -bottom-28 -left-16 w-72 h-72 bg-[#F5ECD9] rounded-full blur-3xl opacity-80 pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Focal Narrative */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#7A3646]">
                Personal AI Fashion Studio
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-serif font-semibold tracking-tight text-[#231F1D] leading-[1.1]">
                StyleAI — Effortless outfits, tailored to{' '}
                <span className="italic font-normal text-[#7A3646]">your wardrobe</span>
              </h1>

              <p className="text-[#59514B] text-base sm:text-[17px] max-w-xl leading-relaxed">
                Discover curated, head-to-toe looks shaped around your occasion, color harmony,
                silhouette, and the clothes you already own.
              </p>

              {/* Primary + Secondary CTA */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('generator')}
                  className="px-7 py-3.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-sm shadow-sm transition-all duration-200 active:scale-[0.99] inline-flex items-center gap-2.5 cursor-pointer"
                >
                  <span>Get Styled Now</span>
                  <ArrowRight className="w-4 h-4 text-[#E5D1A8]" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('image-stylist')}
                  className="px-6 py-3.5 rounded-full bg-white hover:bg-[#FAF7F2] text-[#231F1D] font-semibold text-sm border border-[#DED2C3] hover:border-[#B99455] transition-all duration-200 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-[#7A3646]" />
                  <span>Style a Photo</span>
                </button>
              </div>
            </div>

            {/* Quiet Editorial Proof Strip */}
            <div className="pt-6 border-t border-[#E2D6C7] grid grid-cols-3 gap-6">
              <div>
                <p className="text-lg sm:text-xl font-serif font-semibold text-[#231F1D] tabular-nums">
                  10+ Styles
                </p>
                <p className="text-xs text-[#6E655E] mt-0.5">Everyday to gala</p>
              </div>
              <div>
                <p className="text-lg sm:text-xl font-serif font-semibold text-[#231F1D]">
                  Color Harmony
                </p>
                <p className="text-xs text-[#6E655E] mt-0.5">Undertone palette AI</p>
              </div>
              <div>
                <p className="text-lg sm:text-xl font-serif font-semibold text-[#231F1D]">
                  Smart Closet
                </p>
                <p className="text-xs text-[#6E655E] mt-0.5">Mix &amp; match pieces</p>
              </div>
            </div>
          </div>

          {/* Right Editorial Lookbook Preview Card */}
          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-2xl bg-[#FAF7F2] border border-[#E5DACB] p-6 sm:p-7 flex flex-col justify-between space-y-6 shadow-xs">
              <div className="space-y-2 border-b border-[#EFE7DC] pb-4">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#6E655E]">
                  <span>Curated Editorial Look</span>
                  <span className="text-[#7A3646] font-semibold">Autumn · Minimal Chic</span>
                </div>
                <h2 className="font-serif text-2xl font-semibold text-[#231F1D] leading-snug">
                  Ivory Tailoring &amp; Muted Rose Accents
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-baseline justify-between py-2 border-b border-[#F1E9DF]">
                  <span className="text-[#6E655E] font-medium">Top</span>
                  <span className="font-medium text-[#231F1D] text-right">Draped Cream Silk Blouse</span>
                </div>
                <div className="flex items-baseline justify-between py-2 border-b border-[#F1E9DF]">
                  <span className="text-[#6E655E] font-medium">Bottom</span>
                  <span className="font-medium text-[#231F1D] text-right">High-Waist Espresso Trousers</span>
                </div>
                <div className="flex items-baseline justify-between py-2 border-b border-[#F1E9DF]">
                  <span className="text-[#6E655E] font-medium">Footwear</span>
                  <span className="font-medium text-[#231F1D] text-right">Pointed Leather Slingbacks</span>
                </div>
                <div className="flex items-baseline justify-between py-2">
                  <span className="text-[#6E655E] font-medium">Finish</span>
                  <span className="font-medium text-[#231F1D] text-right">Champagne Gold Hoops</span>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-[#6E655E]">
                  <span>Harmony Palette</span>
                  <span>Warm Undertone Match</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {EDITORIAL_SWATCHES.map((swatch) => (
                    <div key={swatch.name} className="space-y-1">
                      <div
                        className="h-9 rounded-lg border border-[#E2D6C7]"
                        style={{ backgroundColor: swatch.hex }}
                        title={swatch.name}
                      />
                      <span className="block text-[10px] text-[#6E655E] truncate">{swatch.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Style Occasions Showcase */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#231F1D]">
              Explore Style Categories
            </h2>
            <p className="text-sm text-[#6E655E]">
              Choose a mood or occasion to pre-fill your outfit preferences and start styling
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className="text-xs font-semibold text-[#7A3646] hover:text-[#231F1D] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <span>Customize All Preferences</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {STYLE_CATEGORIES.map((cat) => {
            const IconComponent = CATEGORY_ICONS[cat.id] || Sparkles;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className="group text-left p-5 rounded-2xl bg-white border border-[#E8DFD4] hover:border-[#C7A773] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[172px]"
              >
                <div className="space-y-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#F6E9EC]/80 text-[#7A3646] group-hover:bg-[#231F1D] group-hover:text-[#E5D1A8] flex items-center justify-center transition-colors duration-200">
                    <IconComponent className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-serif font-semibold text-[#231F1D] text-lg group-hover:text-[#7A3646] transition-colors">
                      {cat.label}
                    </h3>
                    <p className="text-xs text-[#6E655E] leading-relaxed line-clamp-2 mt-1">
                      {cat.desc}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-[#F3EDE4] flex items-center justify-between text-xs font-medium text-[#7A716A] group-hover:text-[#231F1D] transition-colors">
                  <span>Style This Vibe</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-150" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Features Editorial Triptych */}
      <section className="pt-8 border-t border-[#E5DACB] space-y-8">
        <div className="max-w-xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7A3646]">
            How StyleAI Works
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#231F1D]">
            Thoughtful styling across every part of your closet
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-[#E8DFD4] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#A9864B] tabular-nums">01.</span>
              <Sliders className="w-4 h-4 text-[#7A3646]" />
            </div>
            <h3 className="font-serif font-semibold text-[#231F1D] text-lg">
              Custom Outfit Generator
            </h3>
            <p className="text-[#59514B] text-xs sm:text-[13px] leading-relaxed">
              Select your gender, style preference, occasion, weather, color palette, and silhouette
              for complete outfit recommendations with shopping search links and styling notes.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#E8DFD4] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#A9864B] tabular-nums">02.</span>
              <Camera className="w-4 h-4 text-[#7A3646]" />
            </div>
            <h3 className="font-serif font-semibold text-[#231F1D] text-lg">
              Photo &amp; Skin Tone Analysis
            </h3>
            <p className="text-[#59514B] text-xs sm:text-[13px] leading-relaxed">
              Upload any garment for three distinct outfit pairings, or analyze your undertone to
              unlock flattering colors, jewelry metals, and tailored looks.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#E8DFD4] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#A9864B] tabular-nums">03.</span>
              <Shirt className="w-4 h-4 text-[#7A3646]" />
            </div>
            <h3 className="font-serif font-semibold text-[#231F1D] text-lg">
              Digital Wardrobe &amp; Mix
            </h3>
            <p className="text-[#59514B] text-xs sm:text-[13px] leading-relaxed">
              Catalog your favorite garments in one place and select pieces to generate fresh AI
              outfits built around clothes you already own.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
