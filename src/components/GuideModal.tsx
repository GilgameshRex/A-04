import { X, Volume2, VolumeX, Save } from 'lucide-react';
import { GAME_CONFIG } from '../gameConfig';
import { MoonIcon, StatIcon } from './Icons';

interface GuideModalProps {
  muted: boolean;
  onToggleMute: () => void;
  assistMode?: boolean;
  onToggleAssist?: () => void;
  onOpenSave: () => void;
  onClose: () => void;
}

export function GuideModal({
  muted,
  onToggleMute,
  assistMode = false,
  onToggleAssist,
  onOpenSave,
  onClose,
}: GuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070d11]/82 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-[#121e25] border border-[#2d454e] corner-ornament shadow-2xl overflow-hidden animate-soft-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#22353d]">
          <h2 id="guide-modal-title" className="font-display text-xl text-[#f3eddf]">
            茶屋說明與設定
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9cb0b5] hover:text-[#f3eddf] hover:bg-[#1c2c34] transition-colors cursor-pointer"
            aria-label="關閉說明"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Core loop */}
          <div className="space-y-3">
            <h3 className="font-display text-base text-[#f0d79a]">遊玩循環</h3>
            <ol className="space-y-2.5 text-sm text-[#b9c8cc] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <StatIcon id="yield" size={18} className="mt-0.5 shrink-0" />
                <span>
                  <strong className="text-[#efe9dc] font-medium">後院星芽田</strong>：播種茶苗、澆灌晨露與採收星芽葉；每輪月相結算亦會自動推進生長。
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <StatIcon id="satchel" size={18} className="mt-0.5 shrink-0" />
                <span>
                  <strong className="text-[#efe9dc] font-medium">霧林五步採集</strong>：每步從三張路線卡擇一前進，兼顧體力、瘴氣與行囊容量；若提早撤退仍保留保底星塵。
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <StatIcon id="resistance" size={18} className="mt-0.5 shrink-0" />
                <span>
                  <strong className="text-[#efe9dc] font-medium">茶屋奉茶、器具與星芽樹</strong>：搭配月相與茶席器具奉茶培養常客好感，並前往獨立「星芽樹」分頁點亮枝椏芽點以永久升級。
                </span>
              </li>
            </ol>
          </div>

          {/* Moon phase quick reference */}
          <div className="space-y-3 pt-4 border-t border-[#203138]">
            <h3 className="font-display text-base text-[#f0d79a]">月相輪迴一覽</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {GAME_CONFIG.MOON_PHASES.map((phase) => (
                <div
                  key={phase.id}
                  className="rounded-lg bg-[#0f191f] border border-[#24373f] p-3.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-center gap-2">
                    <MoonIcon phase={phase.id} size={22} />
                    <span className="font-display text-sm text-[#efe9dc]">{phase.name}</span>
                  </div>
                  <p className="text-xs text-[#95a9b0] leading-relaxed">{phase.effectSummary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick settings */}
          <div className="pt-4 border-t border-[#203138] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#192830] border border-[#2e4650] text-xs font-medium text-[#efe9dc] hover:border-[#6fb5a6] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                {muted ? '目前靜音（點此開啟）' : '音效開啟（點此靜音）'}
              </button>

              {onToggleAssist && (
                <button
                  type="button"
                  onClick={onToggleAssist}
                  aria-pressed={assistMode}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    assistMode
                      ? 'bg-[#1c3631] border-[#6fb5a6] text-[#a6e3c9]'
                      : 'bg-[#192830] border-[#2e4650] text-[#efe9dc] hover:border-[#6fb5a6]'
                  }`}
                >
                  {assistMode ? '沏茶慢速/輔助：開啟' : '沏茶慢速/輔助：關閉'}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSave}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#192830] border border-[#2e4650] text-xs font-medium text-[#efe9dc] hover:border-[#d9b46a] transition-colors cursor-pointer"
              >
                <Save size={15} />
                開啟存檔管理
              </button>
            </div>

            <span className="text-xs text-[#738890]">快捷鍵：1–5 切換頁籤 · 空白鍵沏茶 · Esc 關閉視窗</span>
          </div>
        </div>
      </div>
    </div>
  );
}
