import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { Category } from '../../domain/types';
import { Icon } from './Icon';

export interface CategoryGridProps {
  categories: Category[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAddNew?: () => void;
}

export function CategoryGrid({
  categories,
  selectedId,
  onSelect,
  onAddNew,
}: CategoryGridProps) {
  const [page, setPage] = useState<0 | 1>(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const page1 = categories.filter((c) => c.page === 1).slice(0, 9);
  const page2 = categories.filter((c) => c.page === 2 || !page1.includes(c));
  const hasPage2 = page2.length > 0 || Boolean(onAddNew);

  const goToPage = (target: 0 | 1) => {
    setPage(target);
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({
      left: target * el.clientWidth,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    // Reset to page 0 when category list swaps (e.g. Expense <-> Income)
    goToPage(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories.length]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const next = Math.round(el.scrollLeft / el.clientWidth) >= 1 ? 1 : 0;
    if (next !== page) setPage(next);
  };

  const renderCategoryButton = (cat: Category) => {
    const selected = cat.id === selectedId;
    return (
      <motion.button
        key={cat.id}
        type="button"
        aria-pressed={selected}
        whileTap={reducedMotion ? undefined : { scale: 0.94 }}
        transition={{ duration: 0.1, ease: 'easeOut' }}
        onClick={() => onSelect(cat.id)}
        className={[
          'relative w-[72px] h-[72px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change select-none',
          selected
            ? 'bg-primary text-on-primary'
            : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline',
        ].join(' ')}
      >
        {selected && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-6 h-6 rounded-full bg-dark-card text-on-dark-card border-2 border-light-surface dark:border-dark-surface inline-flex items-center justify-center"
          >
            <Icon name="check" size={13} strokeWidth={3} />
          </span>
        )}
        <Icon name={cat.icon} size={24} />
        <span className="font-label text-label-sm max-w-[64px] truncate">{cat.name}</span>
      </motion.button>
    );
  };

  return (
    <section aria-label="Categories" className="flex flex-col gap-md">
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-4 z-10 bg-gradient-to-r from-light-surface dark:from-dark-surface to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-4 z-10 bg-gradient-to-l from-light-surface dark:from-dark-surface to-transparent"
        />
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className="flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar touch-pan-x px-1"
        >
        {/* Page 1 */}
        <div className="w-full shrink-0 snap-center snap-always grid grid-cols-3 gap-sm justify-items-center content-start py-1">
          {page1.map(renderCategoryButton)}
        </div>

        {/* Page 2 */}
        {hasPage2 && (
          <div className="w-full shrink-0 snap-center snap-always grid grid-cols-3 gap-sm justify-items-center content-start py-1">
            {page2.map(renderCategoryButton)}
            {onAddNew && (
              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                transition={{ duration: 0.1, ease: 'easeOut' }}
                onClick={onAddNew}
                className="w-[72px] h-[72px] rounded-full border border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col items-center justify-center gap-0.5 select-none"
              >
                <Icon name="add" size={24} />
                <span className="font-label text-label-sm">+ new</span>
              </motion.button>
            )}
          </div>
        )}
        </div>
      </div>

      {hasPage2 && (
        <div className="flex items-center justify-center gap-sm" role="tablist" aria-label="Category pages">
          <button
            type="button"
            role="tab"
            aria-selected={page === 0}
            aria-label="Category page 1"
            onClick={() => goToPage(0)}
            className={`h-2 rounded-full transition-all duration-state-change ${
              page === 0 ? 'w-6 bg-dark-card dark:bg-primary' : 'w-2 bg-light-outline dark:bg-dark-outline'
            }`}
          />
          <button
            type="button"
            role="tab"
            aria-selected={page === 1}
            aria-label="Category page 2"
            onClick={() => goToPage(1)}
            className={`h-2 rounded-full transition-all duration-state-change ${
              page === 1 ? 'w-6 bg-dark-card dark:bg-primary' : 'w-2 bg-light-outline dark:bg-dark-outline'
            }`}
          />
        </div>
      )}
    </section>
  );
}
