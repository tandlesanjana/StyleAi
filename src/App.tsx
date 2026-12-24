import React, { useState, useEffect, useRef } from 'react';
import { ActiveTab, OutfitRecommendation, StylingPreferences, UserProfile, WardrobeItem } from './types';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { StylePreferenceForm } from './components/StylePreferenceForm';
import { OutfitCard } from './components/OutfitCard';
import { ImageStylist } from './components/ImageStylist';
import { SkinToneAnalyzer } from './components/SkinToneAnalyzer';
import { WardrobeManager } from './components/WardrobeManager';
import { SavedLooksGallery } from './components/SavedLooksGallery';
import { StyleHistorySection } from './components/StyleHistorySection';
import { UserProfileSection } from './components/UserProfileSection';
import { FashionChatbot } from './components/FashionChatbot';
import { ErrorBoundary } from './components/ErrorBoundary';
import { formatClientErrorMessage, safeParseJsonResponse } from './utils/errorUtils';
import { apiFetch } from './utils/apiClient';
import { AlertCircle, Sparkles, Lock, RefreshCw } from 'lucide-react';

const EMPTY_PROFILE: UserProfile = {
  name: '',
  gender: '',
  bodyType: '',
  favoriteColors: [],
  preferredStyles: [],
  heightFit: '',
  defaultOccasion: '',
  skinTone: '',
};

const CATEGORY_TO_STYLE_PREFERENCE: Record<string, string> = {
  Casual: 'Casual / Everyday',
  Formal: 'Formal / Elegant',
  Party: 'Party / Glam',
  College: 'College / Campus',
  Office: 'Office / Business',
  Traditional: 'Traditional / Ethnic',
  Streetwear: 'Streetwear / Edgy',
  'Date Night': 'Date Night',
};

function StyleAIContent() {
  const { user, loadUserData, saveUserDataToServer, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');

  // User Data State - Starts completely empty for new users
  const [userProfile, setUserProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [savedLooks, setSavedLooks] = useState<OutfitRecommendation[]>([]);
  const [historyLooks, setHistoryLooks] = useState<OutfitRecommendation[]>([]);

  // Form & Generator State - Fresh clean initial state
  const [preferences, setPreferences] = useState<StylingPreferences>({
    gender: "Women's",
    stylePreference: 'Casual / Everyday',
    occasion: '',
    preferredColors: [],
    seasonWeather: '',
    outfitType: 'Complete Outfit',
    bodyType: '',
    extraNotes: '',
    useWardrobeItems: false,
  });

  const [currentOutfit, setCurrentOutfit] = useState<OutfitRecommendation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncingUser, setIsSyncingUser] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoadedInitialUserData, setHasLoadedInitialUserData] = useState(false);
  const lastGenerateRequestRef = useRef<{
    isVariation: boolean;
    overrides?: {
      preferences?: StylingPreferences;
      wardrobeItems?: WardrobeItem[];
    };
  } | null>(null);

  // Synchronize form preferences when user profile is loaded or updated
  useEffect(() => {
    if (userProfile && hasLoadedInitialUserData) {
      setPreferences((prev) => ({
        ...prev,
        gender: userProfile.gender || prev.gender || "Women's",
        bodyType: prev.bodyType || userProfile.bodyType || '',
        occasion: prev.occasion || userProfile.defaultOccasion || '',
        preferredColors:
          prev.preferredColors.length > 0
            ? prev.preferredColors
            : userProfile.favoriteColors && userProfile.favoriteColors.length > 0
            ? userProfile.favoriteColors
            : [],
      }));
    }
  }, [userProfile, hasLoadedInitialUserData]);

  // Synchronize User Data on Auth change
  useEffect(() => {
    let isMounted = true;

    // Immediately clear/reset state when user changes to prevent data leakage between accounts
    setHasLoadedInitialUserData(false);
    setCurrentOutfit(null);

    if (user) {
      setIsSyncingUser(true);
      // Clean blank state while loading user data
      setUserProfile({
        name: user.name,
        gender: '',
        bodyType: '',
        skinTone: '',
        favoriteColors: [],
        preferredStyles: [],
        heightFit: '',
        defaultOccasion: '',
      });
      setWardrobe([]);
      setSavedLooks([]);
      setHistoryLooks([]);
    } else {
      setIsSyncingUser(false);
      setUserProfile(EMPTY_PROFILE);
      setWardrobe([]);
      setSavedLooks([]);
      setHistoryLooks([]);
    }

    const syncDataOnAuth = async () => {
      if (user) {
        const serverData = await loadUserData();
        if (isMounted) {
          if (serverData) {
            setUserProfile(
              serverData.profile
                ? { ...EMPTY_PROFILE, name: user.name, ...serverData.profile }
                : {
                    name: user.name,
                    gender: '',
                    bodyType: '',
                    skinTone: '',
                    favoriteColors: [],
                    preferredStyles: [],
                    heightFit: '',
                    defaultOccasion: '',
                  }
            );
            setWardrobe(serverData.wardrobe || []);
            setSavedLooks(serverData.savedLooks || []);
            setHistoryLooks(serverData.historyLooks || []);
          }
          setIsSyncingUser(false);
        }
      }
      if (isMounted) setHasLoadedInitialUserData(true);
    };

    syncDataOnAuth();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  // Save changes to server for logged-in user
  useEffect(() => {
    if (user && hasLoadedInitialUserData && !isSyncingUser) {
      saveUserDataToServer({
        profile: userProfile,
        wardrobe,
        savedLooks,
        historyLooks,
      });
    }
  }, [userProfile, wardrobe, savedLooks, historyLooks, user, hasLoadedInitialUserData, isSyncingUser]);

  // Protected Tab Navigation Check (all AI features and personal tabs are protected)
  const protectedTabs: ActiveTab[] = [
    'generator',
    'image-stylist',
    'skin-tone',
    'wardrobe',
    'saved',
    'profile',
  ];

  const handleTabChange = (tab: ActiveTab) => {
    if (protectedTabs.includes(tab) && !user) {
      openAuthModal('login', `Please sign in or register to access StyleAI features.`);
      return;
    }
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const path = tab === 'home' ? '/' : `/${tab}`;
      window.history.pushState(null, '', path);
    }
  };

  // URL Path Routing & Protected Route Protection
  useEffect(() => {
    const parsePathToTab = (): ActiveTab => {
      const path = window.location.pathname.replace(/^\//, '').toLowerCase();
      if (path === 'wardrobe') return 'wardrobe';
      if (path === 'saved' || path === 'saved-looks') return 'saved';
      if (path === 'profile') return 'profile';
      if (path === 'skin-tone' || path === 'palette' || path === 'skin') return 'skin-tone';
      if (path === 'image-stylist' || path === 'photo-stylist') return 'image-stylist';
      if (path === 'generator' || path === 'get-styled') return 'generator';
      return 'home';
    };

    const urlTab = parsePathToTab();
    if (protectedTabs.includes(urlTab) && !user) {
      setActiveTab('home');
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/');
      }
      openAuthModal('login', `Please sign in to access your personal ${urlTab}.`);
    } else if (urlTab !== 'home' && urlTab !== activeTab) {
      setActiveTab(urlTab);
    }

    const handlePopState = () => {
      const currentTab = parsePathToTab();
      if (protectedTabs.includes(currentTab) && !user) {
        setActiveTab('home');
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', '/');
        }
        openAuthModal('login', `Please sign in to access your personal ${currentTab}.`);
      } else {
        setActiveTab(currentTab);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  // Fallback protection: if user logs out while on a protected tab
  useEffect(() => {
    if (!user && protectedTabs.includes(activeTab)) {
      setActiveTab('home');
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/');
      }
    }
  }, [user, activeTab]);

  // Handle Generator Form Submit & Variation
  const handleGenerateOutfit = async (
    e?: React.FormEvent,
    isVariation: boolean = false,
    overrides?: {
      preferences?: StylingPreferences;
      wardrobeItems?: WardrobeItem[];
    }
  ) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    setError(null);

    lastGenerateRequestRef.current = { isVariation, overrides };

    const effectivePreferences = overrides?.preferences ?? preferences;
    const effectiveWardrobeItems =
      overrides?.wardrobeItems ?? (effectivePreferences.useWardrobeItems ? wardrobe : []);

    try {
      const response = await apiFetch('/api/gemini/recommend-outfit', {
        method: 'POST',
        body: JSON.stringify({
          preferences: effectivePreferences,
          wardrobeItems: effectiveWardrobeItems,
          userProfile,
          isVariation,
          previousTitle: currentOutfit?.title,
        }),
      });

      const { data, errorMessage } = await safeParseJsonResponse<{
        success?: boolean;
        outfit?: OutfitRecommendation;
        error?: string;
      }>(response);

      if (response.ok && data?.success && data.outfit) {
        const newOutfit: OutfitRecommendation = {
          ...data.outfit,
          fromWardrobe: effectiveWardrobeItems.length > 0 ? true : data.outfit.fromWardrobe,
        };
        setCurrentOutfit(newOutfit);

        // Add to history looks (max 15)
        setHistoryLooks((prev) => {
          const filtered = prev.filter((item) => item.id !== newOutfit.id);
          return [newOutfit, ...filtered].slice(0, 15);
        });

        // Auto scroll down to outfit card
        setTimeout(() => {
          const el = document.getElementById('outfit-result');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        setError(
          formatClientErrorMessage(
            data?.error || errorMessage || 'Failed to generate outfit recommendation. Please try again.'
          )
        );
      }
    } catch (err: unknown) {
      setError(formatClientErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // Handle "Save Look"
  const handleSaveLook = (outfitToSave: OutfitRecommendation) => {
    if (!user) {
      openAuthModal('login', 'Please sign in to save your favorite outfit looks.');
      return;
    }

    setSavedLooks((prev) => {
      const exists = prev.some((l) => l.id === outfitToSave.id);
      if (exists) {
        return prev.filter((l) => l.id !== outfitToSave.id);
      } else {
        return [{ ...outfitToSave, isSaved: true }, ...prev];
      }
    });
  };

  // Handle "Mix & Match with AI" from Wardrobe
  const handleMixAndMatchWithAI = (selectedItems: WardrobeItem[]) => {
    if (!Array.isArray(selectedItems) || selectedItems.length === 0) {
      setError('Please select at least one wardrobe item before generating a Mix & Match outfit.');
      return;
    }

    try {
      const itemSummary = selectedItems
        .map((i) => `${i.name} (${i.color}${i.notes ? ` - ${i.notes}` : ''})`)
        .join(', ');
      const mixMatchDirective = `Explicitly build look around these selected closet items: ${itemSummary}`;
      const existingUserNotes = (preferences.extraNotes || '')
        .replace(/Explicitly build look around these selected closet items:[\s\S]*$/i, '')
        .trim();
      const combinedNotes = existingUserNotes
        ? `${existingUserNotes}\n${mixMatchDirective}`
        : mixMatchDirective;

      const nextPreferences: StylingPreferences = {
        ...preferences,
        useWardrobeItems: true,
        extraNotes: combinedNotes,
      };

      setPreferences(nextPreferences);
      handleTabChange('generator');
      void handleGenerateOutfit(undefined, false, {
        preferences: nextPreferences,
        wardrobeItems: selectedItems,
      });
    } catch (err) {
      console.error('Failed to initiate Mix & Match:', err);
      setError(formatClientErrorMessage(err));
    }
  };

  const isCurrentOutfitSaved = currentOutfit
    ? savedLooks.some((l) => l.id === currentOutfit.id)
    : false;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#231F1D] font-sans antialiased selection:bg-[#7A3646] selection:text-[#FAF7F2]">
      {/* Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        wardrobeCount={wardrobe.length}
        savedCount={savedLooks.length}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12">
        {/* Tab 1: Home / Landing */}
        {activeTab === 'home' && (
          <HeroSection
            setActiveTab={handleTabChange}
            setSelectedOccasion={(occ) =>
              setPreferences((prev) => ({
                ...prev,
                occasion: occ,
                stylePreference: CATEGORY_TO_STYLE_PREFERENCE[occ] || prev.stylePreference,
              }))
            }
          />
        )}

        {/* Tab 2: Style Generator */}
        {activeTab === 'generator' && (
          <div className="space-y-10 py-2">
            {/* Editorial Page Header */}
            <div className="rounded-3xl bg-[#F3EDE4] border border-[#E5DACB] p-6 sm:p-10 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7A3646]">
                AI Style Generator
              </p>
              <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-[#231F1D]">
                Custom Outfit Recommendation Engine
              </h1>
              <p className="text-[#59514B] text-sm max-w-2xl leading-relaxed">
                Configure your gender, style preference, occasion, weather, and favorite colors for
                complete outfit recommendations with item breakdowns, hairstyles, and styling tips.
              </p>
            </div>

            {/* Preference Form */}
            <StylePreferenceForm
              preferences={preferences}
              setPreferences={setPreferences}
              onSubmit={(e) => handleGenerateOutfit(e, false)}
              isLoading={isLoading}
              userProfile={userProfile}
              wardrobeCount={wardrobe.length}
            />

            {/* Error Message if any */}
            {error && (
              <div className="p-4 rounded-2xl bg-[#F6E9EC] border border-[#E4C2CB] text-[#7A3646] text-xs font-medium flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <AlertCircle className="w-5 h-5 text-[#7A3646] shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const last = lastGenerateRequestRef.current;
                    void handleGenerateOutfit(undefined, last?.isVariation ?? false, last?.overrides);
                  }}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#7A3646] hover:bg-[#231F1D] text-[#FAF7F2] text-xs font-semibold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Outfit Result Card */}
            {currentOutfit && (
              <div id="outfit-result" className="pt-2 space-y-4">
                <div className="flex items-center gap-2 text-[#7A3646] font-serif font-semibold text-xl">
                  <Sparkles className="w-5 h-5 text-[#A9864B]" />
                  <span>Your Curated Outfit Look</span>
                </div>
                <ErrorBoundary
                  fallbackTitle="Unable to display this outfit recommendation"
                  onReset={() => setCurrentOutfit(null)}
                >
                  <OutfitCard
                    outfit={currentOutfit}
                    userProfile={userProfile}
                    onGenerateAnother={() => handleGenerateOutfit(undefined, true)}
                    onSaveLook={handleSaveLook}
                    onClear={() => setCurrentOutfit(null)}
                    isSaved={isCurrentOutfitSaved}
                  />
                </ErrorBoundary>
              </div>
            )}

            {/* Style History Log */}
            {historyLooks.length > 0 && (
              <div className="pt-6">
                <StyleHistorySection
                  historyLooks={historyLooks}
                  savedLooks={savedLooks}
                  onSelectLook={(look) => {
                    setCurrentOutfit(look);
                    const el = document.getElementById('outfit-result');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  onSaveLook={handleSaveLook}
                  onClearHistory={() => setHistoryLooks([])}
                />
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Photo Stylist */}
        {activeTab === 'image-stylist' && <ImageStylist />}

        {/* Tab 4: Skin & Palette Analysis (Protected) */}
        {activeTab === 'skin-tone' && (
          <div className="space-y-6 py-4">
            <SkinToneAnalyzer
              userProfile={userProfile}
              onUpdateProfile={(updated) => setUserProfile((prev) => ({ ...prev, ...updated }))}
              onSaveLook={handleSaveLook}
            />
          </div>
        )}

        {/* Tab 5: Digital Wardrobe (Protected) */}
        {activeTab === 'wardrobe' && (
          <ErrorBoundary fallbackTitle="Unable to display your Wardrobe right now">
            <WardrobeManager
              wardrobe={wardrobe}
              setWardrobe={setWardrobe}
              onMixAndMatchWithAI={handleMixAndMatchWithAI}
            />
          </ErrorBoundary>
        )}

        {/* Tab 6: Saved Looks Gallery (Protected) */}
        {activeTab === 'saved' && (
          <div className="space-y-8">
            <SavedLooksGallery
              savedLooks={savedLooks}
              setSavedLooks={setSavedLooks}
              userProfile={userProfile}
            />

            {/* Style History Section */}
            {historyLooks.length > 0 && (
              <StyleHistorySection
                historyLooks={historyLooks}
                savedLooks={savedLooks}
                onSelectLook={(look) => {
                  setCurrentOutfit(look);
                  setActiveTab('generator');
                }}
                onSaveLook={handleSaveLook}
                onClearHistory={() => setHistoryLooks([])}
              />
            )}
          </div>
        )}

        {/* Tab 7: User Profile (Protected) */}
        {activeTab === 'profile' && (
          <UserProfileSection
            userProfile={userProfile}
            setUserProfile={setUserProfile}
            wardrobeCount={wardrobe.length}
            savedCount={savedLooks.length}
            onSaveLook={handleSaveLook}
          />
        )}
      </main>

      {/* Floating AI Fashion Assistant Chatbot (Only for Authenticated Users) */}
      {user && (
        <FashionChatbot
          userProfile={userProfile}
          currentOutfit={currentOutfit}
        />
      )}

      {/* Auth Modal for Login, Register, Password Reset & Onboarding */}
      <AuthModal
        onOnboardingComplete={(profileData) => {
          setUserProfile((prev) => ({ ...prev, ...profileData }));
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StyleAIContent />
    </AuthProvider>
  );
}
