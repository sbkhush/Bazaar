import React from 'react';
import { CheckCircle2, ShoppingBag, Store, UtensilsCrossed, Wrench } from 'lucide-react';
import { ACCOUNT_TYPE_OPTIONS, AccountType } from '../../config/registration';

interface AccountTypeSelectorProps {
  selected: AccountType;
  onSelect: (accountType: AccountType) => void;
  disabled?: boolean;
}

const ICONS: Record<AccountType, React.FC<{ className?: string }>> = {
  merchant: Store,
  restaurant_owner: UtensilsCrossed,
  service_provider: Wrench,
  customer: ShoppingBag,
};

export const AccountTypeSelector: React.FC<AccountTypeSelectorProps> = ({
  selected,
  onSelect,
  disabled = false,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Choose Your Account Type
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            One account, one sign-in. We will tailor your setup based on what you select.
          </p>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Account type"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {ACCOUNT_TYPE_OPTIONS.map((option) => {
          const Icon = ICONS[option.id];
          const active = selected === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onSelect(option.id)}
              className={`group relative text-left p-4 rounded-2xl border transition flex flex-col justify-between gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                active
                  ? 'border-[#065F46] bg-emerald-50/70 ring-1 ring-[#065F46] shadow-xs'
                  : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                      active
                        ? 'bg-[#065F46] text-white'
                        : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-100 group-hover:text-[#065F46]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {active ? (
                    <CheckCircle2 className="w-5 h-5 text-[#065F46] shrink-0" />
                  ) : option.badge ? (
                    <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {option.badge}
                    </span>
                  ) : null}
                </div>

                <div>
                  <p className="text-sm font-extrabold text-slate-900 leading-snug">
                    {option.label}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {option.description}
                  </p>
                </div>
              </div>

              <p
                className={`text-[10px] font-bold uppercase tracking-wider pt-2 border-t ${
                  active
                    ? 'border-emerald-200/80 text-[#065F46]'
                    : 'border-slate-100 text-slate-400'
                }`}
              >
                Opens: {option.destinationLabel}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
