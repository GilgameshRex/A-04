import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  CODEX_RECIPES,
  GAME_CONFIG,
  type RecipeConfig,
} from '../gameConfig';
import { teaAudio } from '../audio';

export interface BrewMiniGameResult {
  tempScore: number; // 0..50
  pourScore: number; // 0..50
  totalScore: number; // 0..100
  skipped: boolean;
}

interface BrewMiniGameModalProps {
  recipe: RecipeConfig;
  assistMode: boolean;
  onToggleAssist: () => void;
  /** 來自茶席茶壺器具的控溫區間寬度加成 */
  tempWidthBonus?: number;
  onComplete: (result: BrewMiniGameResult) => void;
  onCancel: () => void;
}

/** 輕量「沏茶小玩法」：控溫定格條（0~50）→ 3 次注水光圈對齊（0~50） */
export function BrewMiniGameModal({
  recipe,
  assistMode,
  onToggleAssist,
  tempWidthBonus = 0,
  onComplete,
  onCancel,
}: BrewMiniGameModalProps) {
  const cfg = GAME_CONFIG.BREWING_MINIGAME;
  const recipeSwatch = CODEX_RECIPES.find((r) => r.id === recipe.id);
  const liquorColor = recipeSwatch?.swatchHex ?? '#7ec4a8';
  const liquorGlow = recipeSwatch?.accentHex ?? '#c8f2e0';

  const speedMult = assistMode ? cfg.assistSpeedMultiplier : 1;
  const tempOneWayMs = cfg.tempOneWayMs / speedMult;
  const pourCycleMs = cfg.pourCycleMs / speedMult;

  const baseMid = (cfg.tempTargetStart + cfg.tempTargetEnd) / 2;
  const baseWidth = cfg.tempTargetEnd - cfg.tempTargetStart;
  const totalTempWidth = Math.min(
    0.58,
    baseWidth + tempWidthBonus + (assistMode ? cfg.assistTempWidthBonus : 0)
  );
  const effTempStart = Math.max(0.06, baseMid - totalTempWidth / 2);
  const effTempEnd = Math.min(0.94, baseMid + totalTempWidth / 2);
  const effPourPerfectTol = cfg.pourPerfectTol + (assistMode ? cfg.assistPourTolBonus : 0);

  const [stage, setStage] = useState<'TEMP' | 'POUR' | 'RESULT'>('TEMP');
  const [tempPos, setTempPos] = useState(0.08);
  const [tempScore, setTempScore] = useState<number | null>(null);

  const [pourIndex, setPourIndex] = useState(0); // 0..2
  const [pourScale, setPourScale] = useState(cfg.pourMinRatio);
  const [pourScores, setPourScores] = useState<number[]>([]);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [rippleKey, setRippleKey] = useState(0);

  const tempPosRef = useRef(0.08);
  const pourScaleRef = useRef(cfg.pourMinRatio);
  const stageStartRef = useRef<number>(performance.now());
  const pourScoresRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  // Smooth requestAnimationFrame pacing for TEMP (linear ping-pong) & POUR (gentle cosine pulse)
  useEffect(() => {
    if (stage === 'RESULT') return;
    stageStartRef.current = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - stageStartRef.current;
      if (stage === 'TEMP') {
        const phase = (elapsed % (tempOneWayMs * 2)) / tempOneWayMs;
        const pos = phase <= 1 ? phase : 2 - phase;
        tempPosRef.current = pos;
        setTempPos(pos);
      } else if (stage === 'POUR') {
        const wave = 0.5 - 0.5 * Math.cos((elapsed / pourCycleMs) * Math.PI * 2);
        const ratio = cfg.pourMinRatio + wave * (cfg.pourMaxRatio - cfg.pourMinRatio);
        pourScaleRef.current = ratio;
        setPourScale(ratio);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stage, pourIndex, tempOneWayMs, pourCycleMs, cfg.pourMinRatio, cfg.pourMaxRatio]);

  const totalPourScore = Math.min(
    cfg.pourMaxScore,
    pourScores.reduce((a, b) => a + b, 0)
  );
  const finalTotalScore = Math.min(100, (tempScore ?? 0) + totalPourScore);
  const matchedTier =
    cfg.TIERS.find((t) => finalTotalScore >= t.minScore) ?? cfg.TIERS[cfg.TIERS.length - 1];

  const handleLockTemp = useCallback(() => {
    if (stage !== 'TEMP') return;
    const p = tempPosRef.current;
    let pts = 0;
    if (p >= effTempStart && p <= effTempEnd) {
      pts = cfg.tempMaxScore;
      setLastFeedback('命中溫區 +50');
      teaAudio.harvest();
    } else {
      const dist = p < effTempStart ? effTempStart - p : p - effTempEnd;
      const ratio = Math.max(0, 1 - dist / cfg.tempGraceRange);
      pts = Math.round(ratio * cfg.tempMaxScore);
      setLastFeedback(pts >= 35 ? `差一點點 +${pts}` : `火候偏離 +${pts}`);
      teaAudio.tap();
    }
    setTempScore(pts);
    setStage('POUR');
    setPourIndex(0);
    pourScoresRef.current = [];
    setPourScores([]);
  }, [stage, effTempStart, effTempEnd, cfg.tempGraceRange, cfg.tempMaxScore]);

  const handlePour = useCallback(() => {
    if (stage !== 'POUR') return;
    const cur = pourScaleRef.current;
    const dist = Math.abs(cur - cfg.pourTargetRatio);
    const maxPerPour = cfg.pourMaxScore / cfg.pourCount;
    let pts = 0;
    if (dist <= effPourPerfectTol) {
      pts = Math.round(maxPerPour);
      setLastFeedback(`注水完美 +${pts}`);
      teaAudio.water();
    } else {
      const ratio = Math.max(0, 1 - (dist - effPourPerfectTol) / cfg.pourGraceRange);
      pts = Math.round(ratio * maxPerPour);
      setLastFeedback(pts >= 11 ? `水韻穩健 +${pts}` : `略偏光圈 +${pts}`);
      teaAudio.tap();
    }

    setRippleKey((k) => k + 1);
    const nextList = [...pourScoresRef.current, pts];
    pourScoresRef.current = nextList;
    setPourScores(nextList);

    if (nextList.length >= cfg.pourCount) {
      teaAudio.brew();
      setStage('RESULT');
    } else {
      setPourIndex(nextList.length);
    }
  }, [stage, cfg.pourTargetRatio, effPourPerfectTol, cfg.pourGraceRange, cfg.pourMaxScore, cfg.pourCount]);

  const handleFinish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const tScore = tempScore ?? 0;
    const pSum = Math.min(
      cfg.pourMaxScore,
      pourScoresRef.current.reduce((a, b) => a + b, 0)
    );
    onComplete({
      tempScore: tScore,
      pourScore: pSum,
      totalScore: Math.min(100, tScore + pSum),
      skipped: false,
    });
  }, [onComplete, tempScore, cfg.pourMaxScore]);

  const handleSkip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const quick = cfg.quickBrewScore;
    const half = Math.floor(quick / 2);
    onComplete({
      tempScore: half,
      pourScore: quick - half,
      totalScore: quick,
      skipped: true,
    });
  };

  // Keyboard support (Space / Enter to act, Escape to cancel)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (stage === 'TEMP') handleLockTemp();
        else if (stage === 'POUR') handlePour();
        else if (stage === 'RESULT') handleFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, handleLockTemp, handlePour, handleFinish, onCancel]);

  const targetLeftPct = effTempStart * 100;
  const targetWidthPct = (effTempEnd - effTempStart) * 100;
  const inTempTarget = tempPos >= effTempStart && tempPos <= effTempEnd;
  const isPourAligned = Math.abs(pourScale - cfg.pourTargetRatio) <= effPourPerfectTol;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070d11]/84 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brew-minigame-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#121f26] border border-[#354f59] corner-ornament overflow-hidden shadow-2xl animate-soft-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#22353d]">
          <div>
            <h2 id="brew-minigame-title" className="font-display text-xl text-[#f4eee0]">
              沏茶儀式：{recipe.name}
            </h2>
            <p className="text-xs text-[#91a7ae] mt-0.5 tabular-nums">
              {stage === 'TEMP'
                ? `步驟 1 / 2 · 控溫定格（單趟 ${(tempOneWayMs / 1000).toFixed(1)}s）`
                : stage === 'POUR'
                  ? `步驟 2 / 2 · 注水對齊（第 ${Math.min(pourIndex + 1, cfg.pourCount)} / ${cfg.pourCount} 注）`
                  : '沖泡完成 · 準備奉茶'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9cb0b5] hover:text-[#f3eddf] hover:bg-[#1c2d35] transition-colors cursor-pointer"
            aria-label="取消泡茶"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* STAGE A: Temperature Lock Bar */}
          {stage === 'TEMP' && (
            <div className="space-y-4">
              <p className="text-sm text-[#c0d0d4] text-center leading-relaxed">
                指標滑入<span className="text-[#f0d79a] font-medium">暖金目標區</span>時按下定格，即可獲得滿分 50 分。
              </p>

              {/* Alignment timing hint */}
              <div className="h-5 text-center text-xs font-medium">
                {inTempTarget ? (
                  <span className="text-[#f7e7ba]">趁現在！點擊或按空白鍵定格</span>
                ) : (
                  <span className="text-[#7c9299] tabular-nums">
                    溫區寬度約 {Math.round(targetWidthPct)}%
                    {tempWidthBonus > 0 ? '（含茶壺穩溫）' : ''}
                  </span>
                )}
              </div>

              {/* Gauge */}
              <div
                className={`relative h-12 rounded-xl bg-[#0b1318] border overflow-hidden transition-colors ${
                  inTempTarget ? 'border-[#f0d79a] shadow-[0_0_16px_rgba(240,215,154,0.28)]' : 'border-[#2a3f48]'
                }`}
              >
                {/* Cool-to-warm subtle background gradient */}
                <div
                  className="absolute inset-0 opacity-45"
                  style={{
                    background:
                      'linear-gradient(90deg, #2d5563 0%, #589e92 46%, #d9b46a 68%, #c96f59 100%)',
                  }}
                />
                {/* Ideal target zone */}
                <div
                  className={`absolute top-0 bottom-0 border-x-2 border-[#f0d79a] transition-colors ${
                    inTempTarget ? 'bg-[#f0d79a]/38' : 'bg-[#f0d79a]/22'
                  }`}
                  style={{
                    left: `${targetLeftPct}%`,
                    width: `${targetWidthPct}%`,
                  }}
                />
                {/* Moving needle */}
                <div
                  className={`absolute top-1 bottom-1 w-2.5 rounded-sm transition-shadow ${
                    inTempTarget
                      ? 'bg-[#fffbe6] shadow-[0_0_16px_rgba(255,245,217,1)]'
                      : 'bg-[#fff5d9] shadow-[0_0_10px_rgba(255,245,217,0.75)]'
                  }`}
                  style={{
                    left: `calc(${(tempPos * 100).toFixed(2)}% - 5px)`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-[#7c9299] tabular-nums">
                <span>偏涼</span>
                <span className="text-[#f0d79a]">最佳溫區</span>
                <span>過沸</span>
              </div>

              <button
                type="button"
                onClick={handleLockTemp}
                className={`w-full py-3 rounded-lg text-base font-semibold active:scale-[0.98] transition-all cursor-pointer ${
                  inTempTarget
                    ? 'bg-[#f0d79a] text-[#11181c] shadow-[0_0_18px_rgba(240,215,154,0.35)]'
                    : 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                }`}
              >
                定格水溫
              </button>
            </div>
          )}

          {/* STAGE B: 3x Pour Ring Alignment */}
          {stage === 'POUR' && (
            <div className="space-y-4 text-center">
              <div className="flex items-center justify-center gap-3 text-xs tabular-nums">
                <span className="text-[#a6e3c9]">控溫得分：{tempScore ?? 0}/50</span>
                <span aria-hidden="true" className="text-[#4a6169]">·</span>
                <span className="text-[#f0d79a]">已注水：{pourScores.length}/{cfg.pourCount}</span>
              </div>

              {/* Top-down ceramic tea bowl with animated water ring */}
              <div className="relative h-52 w-52 mx-auto flex items-center justify-center">
                {/* Outer ceramic dish */}
                <div
                  className={`h-48 w-48 rounded-full border-2 shadow-inner relative flex items-center justify-center transition-colors ${
                    isPourAligned ? 'border-[#f0d79a]' : 'border-[#3c5963]'
                  }`}
                  style={{
                    background: `radial-gradient(circle at 42% 38%, ${liquorGlow}44 0%, ${liquorColor}88 45%, #16262d 90%)`,
                  }}
                >
                  {/* Ripple flash on pour */}
                  {rippleKey > 0 && (
                    <div
                      key={rippleKey}
                      className="absolute inset-6 rounded-full border-2 border-[#fff3d2] animate-ripple pointer-events-none"
                    />
                  )}

                  {/* Subtle tolerance halo in assist mode */}
                  {assistMode && (
                    <div
                      className="rounded-full border border-[#a6e3c9]/35 bg-[#a6e3c9]/10 absolute pointer-events-none"
                      style={{
                        width: `${Math.min(98, (cfg.pourTargetRatio + effPourPerfectTol) * 100)}%`,
                        height: `${Math.min(98, (cfg.pourTargetRatio + effPourPerfectTol) * 100)}%`,
                      }}
                    />
                  )}

                  {/* Fixed golden target ring */}
                  <div
                    className={`rounded-full border-2 border-dashed absolute pointer-events-none transition-colors ${
                      isPourAligned ? 'border-[#fff2c2]' : 'border-[#f0d79a]'
                    }`}
                    style={{
                      width: `${cfg.pourTargetRatio * 100}%`,
                      height: `${cfg.pourTargetRatio * 100}%`,
                    }}
                  />

                  {/* Moving pour ring */}
                  <div
                    className={`rounded-full border-[3px] absolute pointer-events-none transition-shadow ${
                      isPourAligned
                        ? 'border-[#fff6d6] shadow-[0_0_20px_rgba(255,240,188,0.95)]'
                        : 'border-[#eefaf6] shadow-[0_0_12px_rgba(238,250,246,0.55)]'
                    }`}
                    style={{
                      width: `${pourScale * 100}%`,
                      height: `${pourScale * 100}%`,
                    }}
                  />

                  <span className="relative text-xs font-display text-[#f6f0e2]/90 tracking-widest">
                    {isPourAligned ? '趁現在' : '注水'}
                  </span>
                </div>
              </div>

              <div className="h-5 text-xs text-[#f0d79a] tabular-nums">
                {isPourAligned
                  ? '光圈已對齊，立即注水！'
                  : (lastFeedback ?? '待白光圈貼合金色虛線時點擊注水')}
              </div>

              <button
                type="button"
                onClick={handlePour}
                className={`w-full py-3 rounded-lg text-base font-semibold active:scale-[0.98] transition-all cursor-pointer ${
                  isPourAligned
                    ? 'bg-[#a6e3c9] text-[#0c1618] shadow-[0_0_18px_rgba(166,227,201,0.35)]'
                    : 'bg-[#6fb5a6] text-[#0c1618] hover:bg-[#93d4c6]'
                }`}
              >
                注水（第 {Math.min(pourIndex + 1, cfg.pourCount)} / {cfg.pourCount} 次）
              </button>
            </div>
          )}

          {/* STAGE C: Completion Summary */}
          {stage === 'RESULT' && (
            <div className="space-y-5 text-center animate-soft-in">
              <div className="py-2">
                <div className="text-xs text-[#9cb0b5] mb-1">沏茶完成度</div>
                <div className="font-display text-5xl font-semibold text-[#f6f0e2] tabular-nums">
                  {finalTotalScore}%
                </div>
                <div className="mt-2 inline-flex items-center gap-2 text-sm">
                  <span className="text-[#f0d79a] font-semibold">{matchedTier.label}</span>
                  <span aria-hidden="true" className="text-[#4a6169]">·</span>
                  <span className="text-[#a6e3c9] tabular-nums">
                    茶資 {Math.round(matchedTier.multiplier * 100)}%
                  </span>
                  {matchedTier.bonusStardust > 0 && (
                    <>
                      <span aria-hidden="true" className="text-[#4a6169]">·</span>
                      <span className="text-[#f0d79a] tabular-nums">
                        額外星塵 +{matchedTier.bonusStardust}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#23363f] text-xs tabular-nums">
                <div>
                  <div className="text-[#83979e]">控溫分數</div>
                  <div className="text-base font-semibold text-[#efe9dc] mt-0.5">{tempScore ?? 0} / 50</div>
                </div>
                <div>
                  <div className="text-[#83979e]">注水總分</div>
                  <div className="text-base font-semibold text-[#efe9dc] mt-0.5">{totalPourScore} / 50</div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleFinish}
                className="w-full py-3 rounded-lg bg-[#d9b46a] text-[#11181c] text-base font-semibold hover:bg-[#f0d79a] active:scale-[0.98] transition-all cursor-pointer"
              >
                奉茶結算
              </button>
            </div>
          )}

          {/* Assist mode toggle & skip link while playing */}
          {stage !== 'RESULT' && (
            <div className="pt-2.5 border-t border-[#1e2f37] flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={onToggleAssist}
                aria-pressed={assistMode}
                className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                  assistMode
                    ? 'bg-[#1c3631] border-[#6fb5a6] text-[#a6e3c9]'
                    : 'bg-[#152229] border-[#293d46] text-[#90a5ac] hover:text-[#dce4e5]'
                }`}
              >
                {assistMode ? '慢速 / 輔助：開啟' : '慢速 / 輔助：關閉'}
              </button>
              <button
                type="button"
                onClick={handleSkip}
                className="text-[#a5babf] hover:text-[#f0d79a] underline underline-offset-4 cursor-pointer"
              >
                快速沖泡（{cfg.quickBrewScore}%）
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
