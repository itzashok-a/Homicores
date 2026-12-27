import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { EditableBlock } from './admin/EditableBlock';

export const AnnouncementBar: React.FC = () => {
  const { siteConfig } = useStore();
  const [idx, setIdx] = useState(0);

  const slides = siteConfig.announcement.slides;

  useEffect(() => {
    if (!siteConfig.announcement.enabled || slides.length <= 1) return;
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [siteConfig.announcement.enabled, slides.length]);

  const isHidden = !siteConfig.announcement.enabled || slides.length === 0;
  const current = slides.length > 0 ? slides[idx % slides.length] : null;

  return (
    <EditableBlock
      id="announcement"
      label="Top Announcement Bar"
      isHidden={isHidden}
    >
      {current ? (
        <div
          className="text-xs font-medium"
          style={{
            backgroundColor: siteConfig.colors.topbarBg,
            color: siteConfig.colors.topbarText,
          }}
        >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 min-h-[38px] py-1.5 flex items-center justify-between gap-2">
        <span className="hidden lg:inline-block w-32" />

        <div className="flex items-center justify-center gap-1.5 sm:gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setIdx((prev) => (prev - 1 + slides.length) % slides.length)}
            className="opacity-70 hover:opacity-100 transition p-1 shrink-0"
            aria-label="Previous announcement"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <Link
            to={current.to || '/shop'}
            className="inline-flex items-center justify-center gap-1.5 text-center text-[11px] sm:text-xs leading-tight hover:opacity-90 transition min-w-0"
          >
            <Sparkles
              className="w-3.5 h-3.5 hidden md:block shrink-0"
              style={{ color: siteConfig.colors.topbarHighlight }}
            />
            <span className="truncate">
              {current.text}{' '}
              <span
                className="font-semibold ml-1"
                style={{ color: siteConfig.colors.topbarHighlight }}
              >
                {current.highlight}
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setIdx((prev) => (prev + 1) % slides.length)}
            className="opacity-70 hover:opacity-100 transition p-1 shrink-0"
            aria-label="Next announcement"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="hidden lg:flex items-center justify-end w-32 text-[11px] font-semibold opacity-85 whitespace-nowrap">
          {siteConfig.brand.currencyBadge}
        </div>
      </div>
    </div>
      ) : null}
    </EditableBlock>
  );
};
