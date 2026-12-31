import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface CenterScrollPanelProps {
  title: string;
  subtitle?: string;
  badge?: string;
  onClose?: () => void;
  widthClass?: string;
  children: ReactNode;
}

/**
 * 從畫面中央往上下展開的東方卷軸資訊面板
 * 使用純 CSS scaleY + 卷軸木桿上下推開動畫，且不使用 backdrop-filter，避免拖慢 WebGL 繪製。
 */
export function CenterScrollPanel({
  title,
  subtitle,
  badge,
  onClose,
  widthClass = 'max-w-lg',
  children,
}: CenterScrollPanelProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-none">
      <div className={`w-full ${widthClass} pointer-events-auto relative`}>
        {/* Top wooden & gold scroll roller */}
        <div
          aria-hidden="true"
          className="animate-scroll-roller-top relative z-10 h-3.5 rounded-full border border-[#a98546] shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
          style={{
            background:
              'linear-gradient(90deg, #5d4022 0%, #c8a258 14%, #5d4022 24%, #402c1b 50%, #5d4022 76%, #c8a258 86%, #5d4022 100%)',
          }}
        />

        {/* Scroll paper body unfolding from center */}
        <div
          role="dialog"
          aria-label={title}
          className="animate-scroll-unfold mx-2.5 bg-[#101c22]/96 border-x-2 border-[#a88649]/75 shadow-[0_24px_60px_rgba(0,0,0,0.72)] overflow-hidden"
        >
          {/* Subtle top/bottom silk trim */}
          <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#d9b46a]/60 to-transparent" />

          <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-[#253a42]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-lg sm:text-xl font-semibold text-[#f5ebd2] tracking-wide">
                  {title}
                </h3>
                {badge && (
                  <span className="px-2 py-0.5 rounded bg-[#27382e] border border-[#4f7c6b] text-[11px] text-[#a6e3c9]">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-[#9cb0b5] mt-0.5">{subtitle}</p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="收起卷軸"
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[#96acb2] hover:text-[#f5ebd2] hover:bg-[#1c2d35] transition-colors shrink-0 cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="px-5 py-4 max-h-[62vh] overflow-y-auto">{children}</div>

          <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#d9b46a]/60 to-transparent" />
        </div>

        {/* Bottom wooden & gold scroll roller */}
        <div
          aria-hidden="true"
          className="animate-scroll-roller-bottom relative z-10 h-3.5 rounded-full border border-[#a98546] shadow-[0_-4px_14px_rgba(0,0,0,0.45)]"
          style={{
            background:
              'linear-gradient(90deg, #5d4022 0%, #c8a258 14%, #5d4022 24%, #402c1b 50%, #5d4022 76%, #c8a258 86%, #5d4022 100%)',
          }}
        />
      </div>
    </div>
  );
}
