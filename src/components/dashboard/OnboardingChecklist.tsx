import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { ArrowRight, CheckCircle2, Circle, Sparkles, X } from 'lucide-react';
import { db } from '../../firebase/config';
import { useDashboard } from '../../dashboard/DashboardContext';
import { getOnboardingTasksForBusinessType } from '../../config/onboardingChecklist';

const DISMISSED_KEY = '__dismissed';

export const OnboardingChecklist: React.FC = () => {
  const { shop, refreshDashboard } = useDashboard();
  const [busyId, setBusyId] = useState<string | null>(null);

  const tasks = useMemo(
    () => (shop ? getOnboardingTasksForBusinessType(shop.businessType) : []),
    [shop]
  );

  if (!shop) return null;

  const state = shop.onboardingChecklist || {};
  const isDismissed = Boolean(state[DISMISSED_KEY]);

  const completedCount = tasks.filter((t) => Boolean(state[t.id])).length;
  const allDone = completedCount === tasks.length;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const updateKey = async (key: string, value: boolean) => {
    setBusyId(key);
    try {
      await updateDoc(doc(db, 'shops', shop.id), {
        [`onboardingChecklist.${key}`]: value,
        updatedAt: new Date().toISOString(),
      });
      await refreshDashboard();
    } finally {
      setBusyId(null);
    }
  };

  if (isDismissed || allDone) {
    return isDismissed && !allDone ? (
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => updateKey(DISMISSED_KEY, false)}
          className="text-xs font-semibold text-[#065F46] hover:underline inline-flex items-center gap-1"
        >
          <Sparkles className="w-3.5 h-3.5" /> Resume setup checklist ({completedCount}/{tasks.length})
        </button>
      </div>
    ) : null;
  }

  return (
    <section className="mb-6 bg-white border border-emerald-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#065F46] inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Getting Started Checklist
          </p>
          <h2 className="text-base font-extrabold text-slate-900 mt-0.5">
            Set up {shop.name} ({completedCount} of {tasks.length} complete)
          </h2>
        </div>
        <button
          type="button"
          onClick={() => updateKey(DISMISSED_KEY, true)}
          aria-label="Dismiss setup checklist"
          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#065F46] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {tasks.map((task) => {
          const done = Boolean(state[task.id]);
          return (
            <div
              key={task.id}
              className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition ${
                done ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/40'
              }`}
            >
              <button
                type="button"
                disabled={busyId === task.id}
                onClick={() => updateKey(task.id, !done)}
                className="flex items-start gap-2.5 text-left min-w-0"
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className={`text-xs font-bold ${done ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                    {task.label}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{task.description}</p>
                </div>
              </button>
              {!done && (
                <Link
                  to={task.to}
                  className="shrink-0 text-[11px] font-bold text-[#065F46] hover:underline inline-flex items-center gap-0.5 mt-0.5"
                >
                  Go <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
