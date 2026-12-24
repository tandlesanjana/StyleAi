import React, { useState } from 'react';
import { WardrobeItem } from '../types';
import {
  Shirt,
  Plus,
  Trash2,
  Heart,
  Sparkles,
  Search,
  Check,
  X,
  Tag,
  Footprints,
  Layers,
  Watch,
  AlertCircle,
} from 'lucide-react';

interface WardrobeManagerProps {
  wardrobe: WardrobeItem[];
  setWardrobe: React.Dispatch<React.SetStateAction<WardrobeItem[]>>;
  onMixAndMatchWithAI: (selectedItems: WardrobeItem[]) => void;
}

const CATEGORY_TABS: WardrobeItem['category'][] = [
  'Top',
  'Bottom',
  'Shoes',
  'Outerwear',
  'Dress',
  'Accessory',
];

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

const CATEGORY_ICONS: Record<WardrobeItem['category'], React.ElementType> = {
  Top: Shirt,
  Bottom: Tag,
  Shoes: Footprints,
  Outerwear: Layers,
  Dress: Sparkles,
  Accessory: Watch,
};

export const WardrobeManager: React.FC<WardrobeManagerProps> = ({
  wardrobe,
  setWardrobe,
  onMixAndMatchWithAI,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [mixMatchError, setMixMatchError] = useState<string | null>(null);

  // New Item Form state
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<WardrobeItem['category']>('Top');
  const [newItemColor, setNewItemColor] = useState('Black');
  const [newItemHex, setNewItemHex] = useState('#231F1D');
  const [newItemSeasons, setNewItemSeasons] = useState<string[]>(['Spring', 'Autumn']);
  const [newItemNotes, setNewItemNotes] = useState('');

  const handleToggleFavorite = (id: string) => {
    setWardrobe((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isFavorite: !item.isFavorite } : item))
    );
  };

  const handleDeleteItem = (id: string) => {
    setWardrobe((prev) => prev.filter((item) => item.id !== id));
    setSelectedItemIds((prev) => prev.filter((i) => i !== id));
  };

  const handleToggleSelectForAI = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    const newItem: WardrobeItem = {
      id: `wardrobe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: newItemName.trim(),
      category: newItemCategory,
      color: newItemColor,
      hexColor: newItemHex,
      seasons: newItemSeasons,
      notes: newItemNotes.trim() || undefined,
      isFavorite: false,
    };

    setWardrobe((prev) => [newItem, ...prev]);
    setIsAddModalOpen(false);
    setNewItemName('');
    setNewItemNotes('');
  };

  const handleSeasonToggleInNew = (season: string) => {
    setNewItemSeasons((prev) =>
      prev.includes(season) ? prev.filter((s) => s !== season) : [...prev, season]
    );
  };

  const filteredItems = wardrobe.filter((item) => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.color.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const selectedObjects = wardrobe.filter((item) => selectedItemIds.includes(item.id));

  return (
    <div className="space-y-8 py-2">
      {/* Editorial Wardrobe Header */}
      <div className="rounded-3xl bg-[#F3EDE4] border border-[#E5DACB] p-6 sm:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7A3646]">
            Digital Closet
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-[#231F1D]">
            My Wardrobe{' '}
            <span className="font-normal text-[#6E655E] tabular-nums">({wardrobe.length})</span>
          </h1>
          <p className="text-[#59514B] text-sm max-w-xl leading-relaxed">
            Catalog your clothing pieces and select any combination to generate fresh AI outfits
            around clothes you already own.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="px-5 py-3 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs transition-colors inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#E5D1A8]" />
          <span>Add Clothing Item</span>
        </button>
      </div>

      {/* AI Mix & Match Selection Bar */}
      {selectedItemIds.length > 0 && (
        <div className="bg-[#F5ECD9] rounded-2xl p-4 sm:p-5 border border-[#E5D1A8] flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E5D1A8] text-[#7A3646] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#231F1D] tabular-nums">
                {selectedItemIds.length} Item{selectedItemIds.length > 1 ? 's' : ''} Selected for Mix &amp; Match
              </p>
              <p className="text-xs text-[#59514B] truncate">
                {selectedObjects.map((i) => i.name).join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMixMatchError(null);
                if (selectedObjects.length === 0) {
                  setMixMatchError('Please select at least one wardrobe item to generate an outfit.');
                  return;
                }
                if (typeof onMixAndMatchWithAI !== 'function') {
                  setMixMatchError('Mix & Match is temporarily unavailable. Please refresh and try again.');
                  return;
                }
                try {
                  onMixAndMatchWithAI(selectedObjects);
                } catch (err) {
                  console.error('Mix & Match error:', err);
                  setMixMatchError('Unable to start Mix & Match right now. Please try again.');
                }
              }}
              className="px-5 py-2.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E5D1A8]" />
              <span>Generate Outfit Around Selected</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedItemIds([]);
                setMixMatchError(null);
              }}
              className="px-3.5 py-2.5 rounded-full bg-white hover:bg-[#FAF7F2] text-[#59514B] border border-[#DFC79A] text-xs font-medium transition-colors cursor-pointer"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {mixMatchError && (
        <div className="p-3.5 rounded-2xl bg-[#F6E9EC] border border-[#E4C2CB] text-[#7A3646] text-xs font-medium flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{mixMatchError}</span>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#E5DACB]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#231F1D] text-[#FAF7F2]'
                : 'bg-[#FAF7F2] text-[#59514B] hover:bg-[#F3EDE4] hover:text-[#231F1D]'
            }`}
          >
            All <span className="opacity-75 tabular-nums">({wardrobe.length})</span>
          </button>
          {CATEGORY_TABS.map((cat) => {
            const count = wardrobe.filter((w) => w.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#231F1D] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] text-[#59514B] hover:bg-[#F3EDE4] hover:text-[#231F1D]'
                }`}
              >
                {cat}
                {count > 0 && <span className="ml-1 opacity-75 tabular-nums">({count})</span>}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#8A8078] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by item, color, or note..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-xs text-[#231F1D] placeholder:text-[#8A8078] transition-colors"
          />
        </div>
      </div>

      {/* Wardrobe Grid or Empty States */}
      {wardrobe.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-[#D9CCBC] space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F3EDE4] text-[#7A3646] flex items-center justify-center mx-auto">
            <Shirt className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-semibold text-[#231F1D] text-xl">
              Your wardrobe is empty
            </h3>
            <p className="text-xs text-[#6E655E] max-w-sm mx-auto leading-relaxed">
              Add your favorite jackets, tops, trousers, and shoes to generate custom outfits around
              your real closet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E5D1A8]" />
            <span>Add Your First Item</span>
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-[#D9CCBC] space-y-3">
          <Shirt className="w-8 h-8 text-[#A9864B] mx-auto" />
          <h3 className="font-serif font-semibold text-[#231F1D] text-lg">
            No Matching Wardrobe Items
          </h3>
          <p className="text-xs text-[#6E655E] max-w-sm mx-auto leading-relaxed">
            No items matched your current category filter or search text.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-full bg-[#F3EDE4] hover:bg-[#EBE3D7] text-[#231F1D] text-xs font-semibold transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item) => {
            const isSelected = selectedItemIds.includes(item.id);
            const CategoryIcon = CATEGORY_ICONS[item.category] || Shirt;
            return (
              <article
                key={item.id}
                className={`bg-white rounded-2xl overflow-hidden border transition-all duration-200 flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#7A3646] ring-2 ring-[#7A3646]/25 shadow-md'
                    : 'border-[#E8DFD4] hover:border-[#C7A773] hover:-translate-y-0.5 hover:shadow-sm'
                }`}
              >
                <div>
                  {/* Uniform 4:3 Visual Garment / Swatch Tile */}
                  <div className="relative aspect-[4/3] bg-[#F3EDE4] border-b border-[#EFE7DC] overflow-hidden flex items-center justify-center">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center relative">
                        <div
                          className="absolute inset-0 opacity-15"
                          style={{ backgroundColor: item.hexColor || '#231F1D' }}
                        />
                        <div className="relative z-10 flex flex-col items-center gap-2.5">
                          <div className="w-14 h-14 rounded-2xl bg-white/95 border border-[#E5DACB] shadow-2xs flex items-center justify-center">
                            <CategoryIcon className="w-6 h-6 text-[#362F2B]" />
                          </div>
                          <div className="inline-flex items-center gap-1.5 bg-white/90 px-2.5 py-1 rounded-full border border-[#E5DACB] text-[11px] font-medium text-[#362F2B]">
                            <span
                              className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: item.hexColor || '#231F1D' }}
                            />
                            <span className="truncate max-w-[110px]">{item.color}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Floating Quick Favorite / Delete Controls */}
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(item.id)}
                        className="p-1.5 rounded-full bg-white/90 hover:bg-white border border-[#E5DACB] text-[#6E655E] hover:text-[#7A3646] transition-colors cursor-pointer"
                        title="Toggle Favorite"
                        aria-label="Toggle Favorite"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            item.isFavorite ? 'fill-[#7A3646] text-[#7A3646]' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1.5 rounded-full bg-white/90 hover:bg-white border border-[#E5DACB] text-[#6E655E] hover:text-[#231F1D] transition-colors cursor-pointer"
                        title="Delete Item"
                        aria-label="Delete Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-[#7A3646]">
                      <span>{item.category}</span>
                      {item.seasons && item.seasons.length > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#C7B7A6]">
                            ·
                          </span>
                          <span className="text-[#6E655E] truncate">{item.seasons.join(', ')}</span>
                        </>
                      )}
                    </div>

                    <h4 className="font-serif font-semibold text-[#231F1D] text-base leading-snug line-clamp-2">
                      {item.name}
                    </h4>

                    {item.notes && (
                      <p className="text-xs text-[#59514B] line-clamp-2 leading-relaxed">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Selection Toggle Footer */}
                <div className="px-5 pb-5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleToggleSelectForAI(item.id)}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#7A3646] text-[#FAF7F2]'
                        : 'bg-[#FAF7F2] hover:bg-[#F3EDE4] text-[#231F1D] border border-[#E5DACB]'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#E5D1A8]" />
                        <span>Selected for AI Look</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-[#7A3646]" />
                        <span>Select for Mix &amp; Match</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Item Modal (Scrollable on Mobile) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#231F1D]/65 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 sm:p-8 space-y-6 border border-[#E5DACB] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE7DC] pb-4">
              <div>
                <h3 className="text-xl font-serif font-semibold text-[#231F1D]">
                  Add Wardrobe Item
                </h3>
                <p className="text-xs text-[#6E655E] mt-0.5">
                  Save a garment to include in AI outfit recommendations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-full text-[#6E655E] hover:text-[#231F1D] hover:bg-[#F3EDE4] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#362F2B]">Item Name</label>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="e.g., Cream Linen Blazer, Black Chelsea Boots"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-semibold text-[#362F2B]">Category</label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value as WardrobeItem['category'])}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D] font-medium"
                  >
                    {CATEGORY_TABS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-semibold text-[#362F2B]">Color Name</label>
                  <input
                    type="text"
                    value={newItemColor}
                    onChange={(e) => setNewItemColor(e.target.value)}
                    placeholder="e.g., Warm Ivory"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-semibold text-[#362F2B]">Color Swatch</label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    value={newItemHex}
                    onChange={(e) => setNewItemHex(e.target.value)}
                    className="w-10 h-10 rounded-xl cursor-pointer border border-[#DED2C3] p-0.5 bg-white shrink-0"
                  />
                  <input
                    type="text"
                    value={newItemHex}
                    onChange={(e) => setNewItemHex(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white font-mono text-[#231F1D]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-semibold text-[#362F2B]">Seasons</label>
                <div className="flex flex-wrap gap-2">
                  {SEASONS.map((s) => {
                    const isChecked = newItemSeasons.includes(s);
                    return (
                      <button
                        type="button"
                        key={s}
                        onClick={() => handleSeasonToggleInNew(s)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isChecked
                            ? 'bg-[#231F1D] text-[#FAF7F2]'
                            : 'bg-[#FAF7F2] text-[#59514B] border border-[#E5DACB] hover:bg-[#F3EDE4]'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-semibold text-[#362F2B]">Notes / Fit Details</label>
                <textarea
                  rows={2}
                  value={newItemNotes}
                  onChange={(e) => setNewItemNotes(e.target.value)}
                  placeholder="e.g., Relaxed fit, lightweight linen, great for smart casual..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED2C3] bg-[#FAF7F2] focus:bg-white text-[#231F1D]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE7DC]">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-full bg-[#F3EDE4] hover:bg-[#EBE3D7] text-[#362F2B] font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold transition-colors cursor-pointer"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
