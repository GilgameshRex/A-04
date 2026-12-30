import { useState } from 'react';
import { X, Copy, Check, RotateCcw, Upload } from 'lucide-react';
import { GAME_CONFIG, type GameSaveState } from '../gameConfig';
import { exportSaveCode, importSaveCode } from '../storage';

interface SaveModalProps {
  state: GameSaveState;
  onClose: () => void;
  onImport: (newState: GameSaveState) => void;
  onReset: () => void;
}

export function SaveModal({ state, onClose, onImport, onReset }: SaveModalProps) {
  const [exportFormat, setExportFormat] = useState<'base64' | 'json'>('base64');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const exportText = exportSaveCode(state, exportFormat);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setImportFeedback({ type: 'err', text: '瀏覽器限制剪貼簿存取，請手動全選並複製上方文字。' });
    }
  };

  const handleImport = () => {
    const result = importSaveCode(importText);
    if (!result.ok) {
      setImportFeedback({ type: 'err', text: result.error });
      return;
    }
    onImport(result.state);
    setImportText('');
    setImportFeedback({
      type: 'ok',
      text: result.migrated
        ? '舊版存檔已自動遷移至 v2 並補齊圖鑑紀錄，現已自動儲存。'
        : '存檔已成功還原並自動儲存。',
    });
  };

  const savedLabel = (() => {
    try {
      return new Date(state.savedAt).toLocaleString('zh-Hant', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '剛剛';
    }
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070b0e]/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-[#141e24] border border-[#2d424b] shadow-2xl overflow-hidden animate-soft-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#24353d]">
          <div>
            <h2 id="save-modal-title" className="font-display text-xl text-[#f3eddf]">
              存檔管理
            </h2>
            <p className="text-xs text-[#8ea1a8] mt-0.5 tabular-nums">
              格式版本 v{GAME_CONFIG.SAVE_SCHEMA_VERSION} · 上次自動儲存：{savedLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9cb0b5] hover:text-[#f3eddf] hover:bg-[#1e2d35] transition-colors cursor-pointer"
            aria-label="關閉存檔管理"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Quick progress summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-[#213138] pb-5">
            <div>
              <div className="text-[#7c9299]">輪迴天數</div>
              <div className="text-base font-semibold text-[#ebe6da] tabular-nums mt-0.5">第 {state.day} 天</div>
            </div>
            <div>
              <div className="text-[#7c9299]">已奉茶盞數</div>
              <div className="text-base font-semibold text-[#ebe6da] tabular-nums mt-0.5">{state.stats.totalBrewed}</div>
            </div>
            <div>
              <div className="text-[#7c9299]">入林次數</div>
              <div className="text-base font-semibold text-[#ebe6da] tabular-nums mt-0.5">{state.stats.totalExpeditions}</div>
            </div>
            <div>
              <div className="text-[#7c9299]">採收星芽</div>
              <div className="text-base font-semibold text-[#ebe6da] tabular-nums mt-0.5">{state.stats.totalHarvested}</div>
            </div>
          </div>

          {/* Export save code */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#ebe6da]">匯出存檔碼</h3>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#0f171c] border border-[#24363e]">
                <button
                  type="button"
                  onClick={() => setExportFormat('base64')}
                  className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                    exportFormat === 'base64'
                      ? 'bg-[#22343d] text-[#f3eddf]'
                      : 'text-[#83979e] hover:text-[#cbd6d8]'
                  }`}
                >
                  Base64
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat('json')}
                  className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                    exportFormat === 'json'
                      ? 'bg-[#22343d] text-[#f3eddf]'
                      : 'text-[#83979e] hover:text-[#cbd6d8]'
                  }`}
                >
                  JSON
                </button>
              </div>
            </div>

            <textarea
              readOnly
              value={exportText}
              rows={3}
              aria-label="匯出存檔碼"
              className="w-full rounded-lg bg-[#0e151a] border border-[#263840] p-3 text-xs font-mono text-[#a9c0c4] focus:outline-none focus:border-[#6fb5a6] resize-none"
              onFocus={(e) => e.currentTarget.select()}
            />

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1f3239] text-[#ebe6da] text-xs font-medium hover:bg-[#2a434c] transition-colors cursor-pointer"
            >
              {copied ? <Check size={14} className="text-[#8fd8be]" /> : <Copy size={14} />}
              {copied ? '已複製存檔碼' : '複製存檔碼'}
            </button>
          </div>

          {/* Import save code */}
          <div className="space-y-2.5 pt-4 border-t border-[#213138]">
            <h3 className="text-sm font-semibold text-[#ebe6da]">匯入存檔碼</h3>
            <textarea
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                if (importFeedback) setImportFeedback(null);
              }}
              placeholder="在此貼上先前匯出的 Base64 存檔碼或 JSON 內容……"
              rows={3}
              aria-label="匯入存檔碼"
              className="w-full rounded-lg bg-[#0e151a] border border-[#263840] p-3 text-xs font-mono text-[#ebe6da] placeholder:text-[#5c7178] focus:outline-none focus:border-[#d9b46a] resize-none"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleImport}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d9b46a] text-[#11181c] text-xs font-semibold hover:bg-[#ebd296] transition-colors cursor-pointer"
              >
                <Upload size={14} />
                驗證並匯入
              </button>
              {importFeedback && (
                <span
                  className={`text-xs ${
                    importFeedback.type === 'ok' ? 'text-[#8fd8be]' : 'text-[#e3a38c]'
                  }`}
                >
                  {importFeedback.text}
                </span>
              )}
            </div>
          </div>

          {/* Reset save */}
          <div className="pt-4 border-t border-[#213138] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#ebe6da]">重置存檔</h3>
              <p className="text-xs text-[#8499a0] mt-0.5">清除所有茶屋進度、資源與永久升級，重新開始。</p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2a1f1e] text-[#e3a38c] border border-[#5a3b36] text-xs font-medium hover:bg-[#382726] transition-colors cursor-pointer"
              >
                <RotateCcw size={14} />
                重置存檔
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onReset();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#b35c4a] text-[#fff8f5] text-xs font-semibold hover:bg-[#c76a56] cursor-pointer"
                >
                  確認清空
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 rounded-lg bg-[#1d2b32] text-[#b4c4c8] text-xs hover:bg-[#263840] cursor-pointer"
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
