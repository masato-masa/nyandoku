import { motion } from 'motion/react';
import { Cat } from './Cat';
import { GearIcon, HelpIcon } from './icons';

interface HomeProps {
  /** 到達している最新レベル。「続きから」の行き先。 */
  maxLevel: number;
  onResume: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
  /** 遊び方（プレイ画面の ? と同じシート）。 */
  onOpenHelp: () => void;
  /** 右下の小さな「テスト用」ボタン。本番の導線には出さない。 */
  onOpenDev: () => void;
}

export function Home({
  maxLevel,
  onResume,
  onOpenLevels,
  onOpenSettings,
  onOpenHelp,
  onOpenDev,
}: HomeProps) {
  const started = maxLevel > 1;

  return (
    <>
      <div className="home-top">
        <button type="button" className="icon-btn" data-sfx="open" onClick={onOpenHelp} aria-label="遊び方">
          <HelpIcon />
        </button>
        <button type="button" className="icon-btn" data-sfx="open" onClick={onOpenSettings} aria-label="設定">
          <GearIcon />
        </button>
      </div>

      <div className="home">
        <motion.div
          className="home-art"
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Cat mood="idle" className="home-cat-img" />
        </motion.div>

        <h1 className="home-title">にゃんどく</h1>

        <div className="home-buttons">
          <button className="home-btn primary" type="button" data-sfx="select" onClick={onResume}>
            {started ? (
              <>
                続きから
                <span className="home-btn-sub">ステージ {maxLevel}</span>
              </>
            ) : (
              '始める'
            )}
          </button>
          <button className="home-btn" type="button" data-sfx="open" onClick={onOpenLevels}>
            ステージを選ぶ
          </button>
        </div>
      </div>

      {/* アプリ版（vite build --mode app）には出さない。Web 版だけの開発者メニュー。 */}
      {import.meta.env.MODE !== 'app' && (
        <button type="button" className="dev-pill" data-sfx="open" onClick={onOpenDev}>
          テスト用
        </button>
      )}
    </>
  );
}
