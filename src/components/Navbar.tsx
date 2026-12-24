import React, { useState, useRef, useEffect } from 'react';
import { ActiveTab } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  Shirt,
  Camera,
  Heart,
  User,
  Menu,
  X,
  Home,
  Palette,
  LogOut,
  ChevronDown,
} from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  wardrobeCount: number;
  savedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  wardrobeCount,
  savedCount,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { user, logout, openAuthModal } = useAuth();

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { id: 'home' as ActiveTab, label: 'Home', icon: Home, protected: false },
    { id: 'generator' as ActiveTab, label: 'Get Styled', icon: Sparkles, protected: true },
    { id: 'image-stylist' as ActiveTab, label: 'Photo Stylist', icon: Camera, protected: true },
    { id: 'skin-tone' as ActiveTab, label: 'Skin & Palette', icon: Palette, protected: true },
    { id: 'wardrobe' as ActiveTab, label: 'Wardrobe', icon: Shirt, count: wardrobeCount, protected: true },
    { id: 'saved' as ActiveTab, label: 'Saved Looks', icon: Heart, count: savedCount, protected: true },
    { id: 'profile' as ActiveTab, label: 'Profile', icon: User, protected: true },
  ];

  // For logged-out users, only show public Home link
  const visibleNavItems = navItems.filter((item) => user || !item.protected);

  const handleNavClick = (tab: ActiveTab, isProtected = false) => {
    if (isProtected && !user) {
      openAuthModal('login', `Please sign in to access your personal ${tab.replace('-', ' ')}.`);
      return;
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    setActiveTab('home');
  };

  const getUserInitials = (name: string) => {
    if (!name) return 'SA';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#E7DDD0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 h-16">
          {/* Zone 1: Editorial Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group text-left"
          >
            <span className="w-8 h-8 rounded-lg bg-[#231F1D] text-[#E5D1A8] flex items-center justify-center transition-colors duration-200 group-hover:bg-[#7A3646]">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-xl font-serif font-semibold tracking-tight text-[#231F1D]">
              Style<span className="text-[#7A3646] italic font-medium">AI</span>
            </span>
          </button>

          {/* Zone 2: Clean Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1 xl:gap-2 overflow-x-auto scrollbar-none"
          >
            {visibleNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id, item.protected)}
                  className={`relative px-3 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'text-[#231F1D] font-semibold'
                      : 'text-[#6E655E] hover:text-[#231F1D]'
                  }`}
                >
                  <span>{item.label}</span>
                  {user && item.count !== undefined && item.count > 0 && (
                    <span className="ml-1.5 text-[11px] font-medium tabular-nums text-[#9E5263]">
                      {item.count}
                    </span>
                  )}
                  <span
                    className={`absolute left-3 right-3 bottom-0.5 h-[2px] rounded-full transition-all duration-200 ${
                      isActive ? 'bg-[#7A3646] opacity-100' : 'bg-[#D8C7B6] opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Right Account / Auth Actions */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-white hover:bg-[#F3EDE4] border border-[#E5DACB] text-[#231F1D] transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  <span className="w-7 h-7 rounded-full bg-[#231F1D] text-[#E5D1A8] font-semibold text-xs flex items-center justify-center">
                    {getUserInitials(user.name)}
                  </span>
                  <span className="text-xs font-semibold max-w-[110px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#6E655E] transition-transform duration-150 ${
                      userDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E5DACB] text-[#231F1D] rounded-2xl shadow-lg py-2 z-50 animate-fadeIn">
                    <div className="px-4 py-2.5 border-b border-[#EFE7DC]">
                      <p className="text-xs font-semibold text-[#231F1D] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#6E655E] truncate">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          handleNavClick('profile', true);
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-medium text-[#362F2B] hover:bg-[#FAF7F2] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <User className="w-4 h-4 text-[#7A3646]" />
                        <span>My Style Profile</span>
                      </button>
                    </div>

                    <div className="border-t border-[#EFE7DC] pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-xs font-medium text-[#9E3B4E] hover:bg-[#F6E9EC]/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-3.5 py-2 text-xs font-semibold text-[#362F2B] hover:text-[#7A3646] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="px-4 py-2 text-xs font-semibold rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>

          {/* Mobile & Tablet Menu Button */}
          <div className="flex lg:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-[#231F1D] hover:bg-[#F3EDE4] transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#E7DDD0] bg-[#FAF7F2] px-4 pt-3 pb-5 space-y-2 shadow-lg animate-fadeIn">
          {user ? (
            <div className="mb-3 p-3.5 rounded-2xl bg-white border border-[#E7DDD0] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#231F1D] text-[#E5D1A8] font-semibold text-xs flex items-center justify-center shrink-0">
                  {getUserInitials(user.name)}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#231F1D] truncate">{user.name}</p>
                  <p className="text-[11px] text-[#6E655E] truncate">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg bg-[#F6E9EC] hover:bg-[#EDD6DC] text-[#7A3646] text-xs font-semibold shrink-0 transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="mb-3 p-3 rounded-2xl bg-white border border-[#E7DDD0] flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('login');
                }}
                className="flex-1 py-2.5 text-xs font-semibold text-[#231F1D] bg-[#F3EDE4] hover:bg-[#EBE3D7] rounded-xl text-center transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('signup');
                }}
                className="flex-1 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#231F1D] hover:bg-[#7A3646] rounded-xl text-center transition-colors cursor-pointer"
              >
                Create Account
              </button>
            </div>
          )}

          <div className="space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id, item.protected)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#231F1D] text-[#FAF7F2]'
                      : 'text-[#362F2B] hover:bg-[#F3EDE4]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#E5D1A8]' : 'text-[#6E655E]'}`} />
                    <span>{item.label}</span>
                  </div>
                  {user && item.count !== undefined && (
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isActive ? 'text-[#E5D1A8]' : 'text-[#6E655E]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
