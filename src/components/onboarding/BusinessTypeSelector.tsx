import React, { useMemo, useState } from 'react';
import {
  Building2,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HeartPulse,
  Search,
  ShoppingBag,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import { BusinessType } from '../../types';
import {
  MainBusinessCategory,
  MainBusinessCategoryId,
  getMainCategoryForBusinessType,
  getVisibleMainBusinessCategories,
  searchMainBusinessCategories,
} from '../../config/businessCategories';

interface BusinessTypeOption {
  value: BusinessType;
  label: string;
  description: string;
}

interface BusinessTypeSelectorProps {
  options: BusinessTypeOption[];
  selectedType: BusinessType;
  onSelect: (type: BusinessType) => void;
  onContinue?: () => void;
}

function CategoryIcon({ iconKey, className }: { iconKey: MainBusinessCategory['iconKey']; className?: string }) {
  switch (iconKey) {
    case 'shopping_bag':
      return <ShoppingBag className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'heart_pulse':
      return <HeartPulse className={className} />;
    case 'car':
      return <Car className={className} />;
  }
}

export const BusinessTypeSelector: React.FC<BusinessTypeSelectorProps> = ({
  options,
  selectedType,
  onSelect,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const selectedMainCategory = useMemo(
    () => getMainCategoryForBusinessType(selectedType),
    [selectedType]
  );
  const [expandedIds, setExpandedIds] = useState<MainBusinessCategoryId[]>([
    selectedMainCategory.id,
  ]);

  const results = useMemo(
    () => searchMainBusinessCategories(searchQuery, options, false),
    [searchQuery, options]
  );

  const selectedOption = useMemo(
    () => options.find((o) => o.value === selectedType),
    [options, selectedType]
  );

  const isSearching = searchQuery.trim().length > 0;

  const toggleCategory = (id: MainBusinessCategoryId) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#111317] dark:text-[#F4EFE6]">
            1. Select Your Business Type
          </h2>
          <p className="text-xs text-[#545861] dark:text-[#A3A8B2] mt-0.5">
            Choose from {getVisibleMainBusinessCategories().length} categories covering {options.length} tailored workspaces. Your dashboard and public page adapt automatically.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#78756C] dark:text-[#A3A8B2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search retail, restaurant, clinic, salon..."
            aria-label="Search business categories and types"
            className="w-full pl-9 pr-8 py-2.5 text-xs bg-[#FFFDFA] dark:bg-[#12161C] text-[#111317] dark:text-[#F4EFE6] border border-[#DFD7C8] dark:border-[#252C36] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B6B54] focus:border-[#0B6B54]"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78756C] hover:text-[#111317] dark:hover:text-[#F4EFE6]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Selected Business Preview */}
      {selectedOption && (
        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#065F46] text-white flex items-center justify-center shrink-0">
              <CategoryIcon iconKey={selectedMainCategory.iconKey} className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#065F46]">
                Selected · {selectedMainCategory.name}
              </p>
              <p className="text-sm font-extrabold text-slate-900 truncate">
                {selectedOption.label}
              </p>
            </div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-[#065F46] shrink-0" />
        </div>
      )}

      {/* Categories Accordion Grid */}
      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800">No matching business types found</p>
          <p className="text-xs text-slate-500">
            Try searching for &ldquo;store&rdquo;, &ldquo;restaurant&rdquo;, &ldquo;property&rdquo;, &ldquo;clinic&rdquo;, &ldquo;car&rdquo;, or &ldquo;plumber&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-2 px-4 py-2 text-xs font-semibold text-[#065F46] border border-[#065F46]/30 rounded-lg hover:bg-emerald-50"
          >
            Reset Search
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map(({ category, matchingOptions }) => {
            const isExpanded = isSearching || expandedIds.includes(category.id);
            const hasSelectedInside = matchingOptions.some((opt) => opt.value === selectedType);

            return (
              <section
                key={category.id}
                className={`rounded-2xl border transition-colors bg-white overflow-hidden ${
                  hasSelectedInside ? 'border-[#065F46]/60 shadow-xs' : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleCategory(category.id)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#065F46]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${
                        hasSelectedInside
                          ? 'bg-[#065F46] text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <CategoryIcon iconKey={category.iconKey} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {category.name}
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-500">
                          ({matchingOptions.length}{' '}
                          {matchingOptions.length === 1 ? 'option' : 'options'})
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {category.shortDescription}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-slate-50/40">
                    {matchingOptions.map((opt) => {
                      const active = selectedType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            onSelect(opt.value);
                            if (!expandedIds.includes(category.id)) {
                              setExpandedIds((prev) => [...prev, category.id]);
                            }
                          }}
                          className={`text-left p-3.5 rounded-xl border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                            active
                              ? 'border-[#065F46] bg-white ring-1 ring-[#065F46] shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900">
                              {opt.label}
                            </span>
                            {active ? (
                              <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0" />
                            ) : (
                              <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed mt-1.5">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
