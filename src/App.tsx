import { useEffect, useState } from 'react';
import {
  ARTIFACT_SHARD_REQUIREMENT,
  ARTIFACTS,
  BEAST_SHARD_REQUIREMENT,
  BEASTS,
  RESOURCE_LABELS,
  SECTS
} from './game/constants';
import {
  applyBattleAction,
  canBreakthrough,
  createBattleContext,
  getAccessibleZones,
  getArtifactTemplate,
  getBattleSummaryReward,
  getBeastTemplate,
  getEquippedArtifactLabel,
  getPlayerFinalStats,
  getRealmProgressLabel,
  getSectConfig,
  getZoneById,
  getZoneEnemies,
  startBattle
} from './game/engine';
import { useGame } from './game/GameContext';
import type { ArtifactId, BattleActionType, BattleContext, BattleState, BeastId, GameState, SectId, ZoneId } from './game/types';

type TabId = 'home' | 'cultivation' | 'battle' | 'beast' | 'artifact';

interface BattleSession {
  context: BattleContext;
  state: BattleState;
}

const tabs: Array<{ id: TabId; label: string }> = [
  { id: 'home', label: '首页/存档' },
  { id: 'cultivation', label: '修炼' },
  { id: 'battle', label: '历练战斗' },
  { id: 'beast', label: '神兽' },
  { id: 'artifact', label: '神器' }
];

export default function App() {
  const { game, dispatch } = useGame();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>('yunze');
  const [battleSession, setBattleSession] = useState<BattleSession | null>(null);
  const [notice, setNotice] = useState('踏入尘寰，今日便从一介凡人开始修道。');

  useEffect(() => {
    if (!game) {
      setBattleSession(null);
      setActiveTab('home');
      return;
    }

    const accessible = getAccessibleZones(game.progress);
    if (!accessible.some((zone) => zone.id === selectedZoneId)) {
      setSelectedZoneId(accessible[0].id);
    }
  }, [game, selectedZoneId]);

  if (!game) {
    return (
      <div className="app-shell">
        <div className="mist mist-left" />
        <div className="mist mist-right" />
        <CreateGameScreen
          onCreate={(name, sectId) => {
            dispatch({ type: 'create', name, sectId });
            setNotice(`灵根已定，你以${getSectConfig(sectId).name}弟子的身份踏上修仙路。`);
          }}
        />
      </div>
    );
  }

  const derivedStats = getPlayerFinalStats(game);
  const sect = getSectConfig(game.player.sectId);
  const activeBeastTemplate = game.activeBeastId ? getBeastTemplate(game.activeBeastId) : null;
  const battleLocked = Boolean(battleSession && !battleSession.state.finished);

  const handleReset = () => {
    if (!window.confirm('确定重开存档吗？当前修仙进度会全部清空。')) {
      return;
    }

    dispatch({ type: 'reset' });
    setBattleSession(null);
    setNotice('尘缘已了，新的轮回已开启。');
  };

  const handleStartBattle = (enemyId: string) => {
    const context = createBattleContext(game);
    const state = startBattle(game, enemyId);
    setBattleSession({ context, state });
    setActiveTab('battle');
    setNotice(`你踏入${getZoneById(state.enemy.zoneId).name}，前方妖气翻涌。`);
  };

  const handleBattleAction = (action: BattleActionType) => {
    if (!battleSession) {
      return;
    }

    setBattleSession({
      ...battleSession,
      state: applyBattleAction(battleSession.state, battleSession.context, action)
    });
  };

  const handleBattleSettle = () => {
    if (!battleSession?.state.finished) {
      return;
    }

    dispatch({ type: 'resolve-battle', battle: battleSession.state });
    if (battleSession.state.winner === 'player') {
      const rewardSummary = getBattleSummaryReward(battleSession.state.reward).slice(0, 3).join('，');
      setNotice(rewardSummary ? `历练告捷，收获 ${rewardSummary}。` : '历练告捷，道行更进一步。');
    } else {
      setNotice('此战失利，但也从险境中带回了一点修行资粮。');
    }
    setBattleSession(null);
  };

  return (
    <div className="app-shell">
      <div className="mist mist-left" />
      <div className="mist mist-right" />
      <header className="hero-card">
        <div>
          <p className="eyebrow">问道尘寰录</p>
          <h1>{game.player.name}</h1>
          <p className="hero-subtitle">
            {sect.name} · {getRealmProgressLabel(game.player)}
          </p>
        </div>
        <div className="hero-meta">
          <Metric label="战力" value={derivedStats.battlePower} />
          <Metric label="当前神兽" value={activeBeastTemplate?.name ?? '未上阵'} />
          <Metric label="本命法器" value={getEquippedArtifactLabel(game, 'weapon')} />
          <Metric label="护身灵宝" value={getEquippedArtifactLabel(game, 'relic')} />
        </div>
      </header>

      <section className="notice-bar">{notice}</section>

      <nav className="tab-bar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            disabled={battleLocked && tab.id !== 'battle'}
          >
            {tab.label}
          </button>
        ))}
        <button className="tab-button danger" onClick={handleReset}>
          重开存档
        </button>
      </nav>

      {activeTab === 'home' && <HomePanel game={game} derivedStats={derivedStats} />}
      {activeTab === 'cultivation' && (
        <CultivationPanel
          game={game}
          onCultivate={() => {
            dispatch({ type: 'cultivate' });
            setNotice('闭关一轮，灵气汇入经脉，修为又增了一截。');
          }}
          onBreakthrough={() => {
            if (!canBreakthrough(game.player)) {
              setNotice('突破条件尚未圆满，还需继续积蓄修为。');
              return;
            }
            dispatch({ type: 'breakthrough' });
            setNotice('丹田震鸣，灵光贯顶，你已成功突破新境。');
          }}
        />
      )}
      {activeTab === 'battle' && (
        <BattlePanel
          game={game}
          selectedZoneId={selectedZoneId}
          onSelectZone={setSelectedZoneId}
          battleSession={battleSession}
          onStartBattle={handleStartBattle}
          onBattleAction={handleBattleAction}
          onSettleBattle={handleBattleSettle}
        />
      )}
      {activeTab === 'beast' && (
        <BeastPanel
          game={game}
          onSummon={(beastId) => {
            dispatch({ type: 'summon-beast', beastId });
            setNotice(`${getBeastTemplate(beastId).name}与你缔结灵契。`);
          }}
          onSetActive={(beastId) => {
            dispatch({ type: 'set-active-beast', beastId });
            setNotice(`${getBeastTemplate(beastId).name}已随你一同出战。`);
          }}
          onFeed={(beastId) => {
            dispatch({ type: 'feed-beast', beastId });
            setNotice(`${getBeastTemplate(beastId).name}吞食灵材，气息愈发凝练。`);
          }}
          onRankUp={(beastId) => {
            dispatch({ type: 'rank-up-beast', beastId });
            setNotice(`${getBeastTemplate(beastId).name}星阶提升，灵威更盛。`);
          }}
        />
      )}
      {activeTab === 'artifact' && (
        <ArtifactPanel
          game={game}
          onCraft={(artifactId) => {
            dispatch({ type: 'craft-artifact', artifactId });
            setNotice(`${getArtifactTemplate(artifactId).name}已成功炼成。`);
          }}
          onRefine={(artifactId) => {
            dispatch({ type: 'refine-artifact', artifactId });
            setNotice(`${getArtifactTemplate(artifactId).name}经由炼化，灵性更进一步。`);
          }}
          onEquip={(artifactId) => {
            dispatch({ type: 'equip-artifact', artifactId });
            setNotice(`${getArtifactTemplate(artifactId).name}已与你气机相合。`);
          }}
        />
      )}
    </div>
  );
}

function CreateGameScreen({ onCreate }: { onCreate: (name: string, sectId: SectId) => void }) {
  const [name, setName] = useState('');
  const [selectedSect, setSelectedSect] = useState<SectId>('qingyun');

  return (
    <div className="create-layout">
      <section className="create-hero ink-panel">
        <p className="eyebrow">国风修仙 H5 原型</p>
        <h1>问道尘寰录</h1>
        <p className="intro-copy">
          从一介凡人开始，在几息之间选择门派、炼体修心、降妖历练，收服神兽，锻造神器，向更高境界一步步迈进。
        </p>
        <div className="feature-ribbon">
          <span>门派初选</span>
          <span>回合战斗</span>
          <span>神兽养成</span>
          <span>神器合成</span>
        </div>
      </section>

      <section className="create-form ink-panel">
        <label className="field-label" htmlFor="hero-name">
          道号
        </label>
        <input
          id="hero-name"
          className="name-input"
          placeholder="例如：清河、扶摇、霁雪"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={12}
        />

        <div className="sect-grid">
          {SECTS.map((sect) => (
            <button
              key={sect.id}
              className={`sect-card ${selectedSect === sect.id ? 'selected' : ''}`}
              onClick={() => setSelectedSect(sect.id)}
            >
              <div className="sect-card-header">
                <h3>{sect.name}</h3>
                <span>{sect.skill.name}</span>
              </div>
              <p>{sect.theme}</p>
              <ul className="plain-list compact">
                <li>气血 {sect.baseStats.maxHp}</li>
                <li>攻击 {sect.baseStats.atk}</li>
                <li>防御 {sect.baseStats.def}</li>
                <li>速度 {sect.baseStats.spd}</li>
              </ul>
            </button>
          ))}
        </div>

        <button className="primary-button wide" onClick={() => onCreate(name, selectedSect)}>
          结缘入道
        </button>
      </section>
    </div>
  );
}

function HomePanel({ game, derivedStats }: { game: GameState; derivedStats: ReturnType<typeof getPlayerFinalStats> }) {
  const sect = getSectConfig(game.player.sectId);
  const accessibleZones = getAccessibleZones(game.progress);

  return (
    <section className="panel-grid">
      <article className="ink-panel tall">
        <PanelTitle title="当前洞府" subtitle={sect.skill.description} />
        <div className="two-col">
          <div>
            <p className="section-tag">门派</p>
            <h3>{sect.name}</h3>
            <p className="muted">{sect.theme}</p>
          </div>
          <div>
            <p className="section-tag">境界</p>
            <h3>{getRealmProgressLabel(game.player)}</h3>
            <p className="muted">突破后将进入更高上限的修炼阶段。</p>
          </div>
        </div>
        <div className="stats-grid">
          <StatCard label="气血" value={derivedStats.maxHp} />
          <StatCard label="攻击" value={derivedStats.atk} />
          <StatCard label="防御" value={derivedStats.def} />
          <StatCard label="速度" value={derivedStats.spd} />
          <StatCard label="暴击" value={`${Math.round(derivedStats.critRate * 100)}%`} />
          <StatCard label="协战率" value={`${Math.round(derivedStats.beastAssistChance * 100)}%`} />
        </div>
      </article>

      <article className="ink-panel">
        <PanelTitle title="资源库" subtitle="历练、修炼与养成所需的一切都汇于此处。" />
        <div className="resource-grid">
          {Object.entries(RESOURCE_LABELS).map(([key, label]) => (
            <ResourceChip key={key} label={label} value={game.player.resources[key as keyof typeof game.player.resources]} />
          ))}
        </div>
      </article>

      <article className="ink-panel">
        <PanelTitle title="历练进度" subtitle="已解锁的区域会在历练页中开放。" />
        <ul className="plain-list spaced">
          {accessibleZones.map((zone) => (
            <li key={zone.id}>
              <strong>{zone.name}</strong>
              <span className="muted">{zone.description}</span>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
}

function CultivationPanel({
  game,
  onCultivate,
  onBreakthrough
}: {
  game: GameState;
  onCultivate: () => void;
  onBreakthrough: () => void;
}) {
  const breakthroughReady = canBreakthrough(game.player);

  return (
    <section className="panel-grid cultivation-layout">
      <article className="ink-panel tall">
        <PanelTitle title="闭关修炼" subtitle="闭关会提升修为，达到瓶颈后即可尝试突破。" />
        <div className="realm-ladder">
          {['练气', '筑基', '金丹', '元婴'].map((realm, index) => (
            <div key={realm} className={`realm-node ${index <= ['qi', 'foundation', 'golden', 'nascent'].indexOf(game.player.realm) ? 'active' : ''}`}>
              {realm}
            </div>
          ))}
        </div>
        <div className="highlight-box">
          <strong>{getRealmProgressLabel(game.player)}</strong>
          <p>每次闭关都会提升修为，并在达到门槛时自动提升层数与基础属性。</p>
        </div>
        <div className="button-row">
          <button className="primary-button" onClick={onCultivate}>
            闭关一轮
          </button>
          <button className={`secondary-button ${breakthroughReady ? 'glow' : ''}`} onClick={onBreakthrough}>
            尝试突破
          </button>
        </div>
      </article>

      <article className="ink-panel">
        <PanelTitle title="修炼心得" subtitle="首版建议玩法节奏" />
        <ul className="plain-list spaced">
          <li>先在云泽林积攒灵石、碎片与基础神器。</li>
          <li>召唤第一只神兽后，战斗稳定性会明显提升。</li>
          <li>装备一件本命法器和一件护身灵宝，再挑战首领更稳妥。</li>
          <li>层数圆满后再突破，收益最高。</li>
        </ul>
      </article>
    </section>
  );
}

function BattlePanel({
  game,
  selectedZoneId,
  onSelectZone,
  battleSession,
  onStartBattle,
  onBattleAction,
  onSettleBattle
}: {
  game: GameState;
  selectedZoneId: ZoneId;
  onSelectZone: (zoneId: ZoneId) => void;
  battleSession: BattleSession | null;
  onStartBattle: (enemyId: string) => void;
  onBattleAction: (action: BattleActionType) => void;
  onSettleBattle: () => void;
}) {
  const zones = getAccessibleZones(game.progress);
  const enemies = getZoneEnemies(selectedZoneId);
  const inBattle = battleSession !== null;

  return (
    <section className="panel-grid battle-layout">
      <article className="ink-panel">
        <PanelTitle title="历练区域" subtitle="首领战胜利可解锁下一区域。" />
        <div className="zone-grid">
          {zones.map((zone) => (
            <button
              key={zone.id}
              className={`zone-card ${selectedZoneId === zone.id ? 'selected' : ''}`}
              onClick={() => onSelectZone(zone.id)}
              disabled={inBattle && !battleSession?.state.finished}
            >
              <h3>{zone.name}</h3>
              <p>{zone.description}</p>
            </button>
          ))}
        </div>

        {!battleSession && (
          <div className="enemy-list">
            {enemies.map((enemy) => (
              <div key={enemy.id} className={`enemy-card ${enemy.tier === 'boss' ? 'boss' : ''}`}>
                <div className="enemy-card-top">
                  <div>
                    <p className="section-tag">{enemy.tier === 'boss' ? '首领' : '寻常妖物'}</p>
                    <h3>{enemy.name}</h3>
                    <p className="muted">{enemy.title}</p>
                  </div>
                  <button className="secondary-button" onClick={() => onStartBattle(enemy.id)}>
                    发起战斗
                  </button>
                </div>
                <div className="mini-stats">
                  <span>气血 {enemy.stats.maxHp}</span>
                  <span>攻击 {enemy.stats.atk}</span>
                  <span>防御 {enemy.stats.def}</span>
                  <span>速度 {enemy.stats.spd}</span>
                </div>
                <p className="muted">
                  掉落倾向：{getBeastTemplate(enemy.reward.beastShard.id).name}碎片、{getArtifactTemplate(enemy.reward.artifactShard.id).name}碎片
                </p>
              </div>
            ))}
          </div>
        )}
      </article>

      <article className="ink-panel tall battle-panel">
        <PanelTitle
          title={battleSession ? `对战 ${battleSession.state.enemy.name}` : '回合战斗'}
          subtitle={battleSession ? '每回合选择一个行动，战局会立即推进。' : '选定敌人后开始战斗。'}
        />

        {!battleSession && <div className="empty-state">尚未开启战斗，先在左侧选择一个对手。</div>}

        {battleSession && (
          <>
            <div className="combatants">
              <CombatantCard
                title={game.player.name}
                subtitle={`${getSectConfig(game.player.sectId).name}弟子`}
                hp={battleSession.state.playerHp}
                maxHp={battleSession.context.player.maxHp}
                shield={battleSession.state.playerStatus.shield}
              />
              <CombatantCard
                title={battleSession.state.enemy.name}
                subtitle={battleSession.state.enemy.title}
                hp={battleSession.state.enemyHp}
                maxHp={battleSession.state.enemy.stats.maxHp}
                shield={battleSession.state.enemyStatus.shield}
              />
            </div>

            {!battleSession.state.finished && (
              <div className="button-grid battle-actions">
                <button className="primary-button" onClick={() => onBattleAction('attack')}>
                  普通攻击
                </button>
                <button className="primary-button" onClick={() => onBattleAction('skill')}>
                  门派技能
                </button>
                <button className="secondary-button" onClick={() => onBattleAction('guard')}>
                  防御
                </button>
                <button className="secondary-button" onClick={() => onBattleAction('pill')}>
                  使用丹药
                </button>
              </div>
            )}

            {battleSession.state.finished && (
              <div className={`highlight-box ${battleSession.state.winner === 'player' ? 'victory' : 'defeat'}`}>
                <strong>{battleSession.state.winner === 'player' ? '历练大捷' : '暂避锋芒'}</strong>
                <p>
                  {battleSession.state.winner === 'player'
                    ? getBattleSummaryReward(battleSession.state.reward).join('，') || '获得了新的修行资粮。'
                    : '本次失败不会失去存档，你会带回少量安慰资源。'}
                </p>
                <button className="primary-button" onClick={onSettleBattle}>
                  {battleSession.state.winner === 'player' ? '收下战利' : '返回洞府'}
                </button>
              </div>
            )}

            <div className="log-box">
              {battleSession.state.logs.slice(-12).map((log, index) => (
                <p key={`${log.actor}-${index}`} className={`log-line ${log.actor}`}>
                  <span>{log.actor === 'player' ? '你' : log.actor === 'enemy' ? '敌' : log.actor === 'beast' ? '兽' : '势'}</span>
                  {log.text}
                </p>
              ))}
            </div>
          </>
        )}
      </article>
    </section>
  );
}

function BeastPanel({
  game,
  onSummon,
  onSetActive,
  onFeed,
  onRankUp
}: {
  game: GameState;
  onSummon: (beastId: BeastId) => void;
  onSetActive: (beastId: BeastId) => void;
  onFeed: (beastId: BeastId) => void;
  onRankUp: (beastId: BeastId) => void;
}) {
  return (
    <section className="panel-grid">
      {BEASTS.map((template) => {
        const owned = game.ownedBeasts.find((beast) => beast.id === template.id);
        const shards = game.beastShards[template.id] ?? 0;
        const summonReady = !owned && shards >= BEAST_SHARD_REQUIREMENT[template.id];
        const feedCost = owned ? 2 + (owned.star - 1) : 0;
        const rankShardCost = owned ? 4 + owned.star : 0;
        const rankCrystalCost = owned ? 1 + owned.star : 0;
        const rankReady = Boolean(
          owned && owned.star < 5 && shards >= rankShardCost && game.player.resources.soulCrystal >= rankCrystalCost
        );

        return (
          <article key={template.id} className="ink-panel beast-card">
            <PanelTitle title={template.name} subtitle={template.assistSkill.name} />
            <p className="muted">{template.passiveText}</p>
            <div className="mini-stats">
              <span>{template.rarity === 'epic' ? '上品神兽' : '灵兽'}</span>
              <span>碎片 {shards}/{BEAST_SHARD_REQUIREMENT[template.id]}</span>
              {owned && <span>等级 {owned.level}</span>}
              {owned && <span>星阶 {owned.star}</span>}
            </div>
            <div className="button-grid">
              {!owned && (
                <button className="primary-button" disabled={!summonReady} onClick={() => onSummon(template.id)}>
                  召唤
                </button>
              )}
              {owned && (
                <>
                  <button
                    className={`secondary-button ${game.activeBeastId === template.id ? 'active-button' : ''}`}
                    onClick={() => onSetActive(template.id)}
                  >
                    {game.activeBeastId === template.id ? '当前出战' : '设为出战'}
                  </button>
                  <button className="primary-button" disabled={game.player.resources.beastFood < feedCost} onClick={() => onFeed(template.id)}>
                    喂养
                  </button>
                  <button className="secondary-button" disabled={!rankReady} onClick={() => onRankUp(template.id)}>
                    升星
                  </button>
                </>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}

function ArtifactPanel({
  game,
  onCraft,
  onRefine,
  onEquip
}: {
  game: GameState;
  onCraft: (artifactId: ArtifactId) => void;
  onRefine: (artifactId: ArtifactId) => void;
  onEquip: (artifactId: ArtifactId) => void;
}) {
  return (
    <section className="panel-grid">
      {ARTIFACTS.map((template) => {
        const owned = game.artifacts.find((artifact) => artifact.id === template.id);
        const shards = game.artifactShards[template.id] ?? 0;
        const craftCost = template.tier === 'common' ? { mysticIron: 2, soulCrystal: 0 } : template.tier === 'spirit' ? { mysticIron: 4, soulCrystal: 1 } : { mysticIron: 6, soulCrystal: 2 };
        const refineCost = owned
          ? {
              mysticIron: (template.tier === 'common' ? 1 : template.tier === 'spirit' ? 2 : 3) + owned.level,
              soulCrystal: template.tier === 'common' ? 0 : Math.max(1, (template.tier === 'spirit' ? 2 : 3) + owned.level - 1)
            }
          : { mysticIron: 0, soulCrystal: 0 };
        const equipped = game.equippedArtifacts[template.slot] === template.id;
        const craftReady =
          Boolean(owned && !owned.owned) &&
          shards >= ARTIFACT_SHARD_REQUIREMENT[template.id] &&
          game.player.resources.mysticIron >= craftCost.mysticIron &&
          game.player.resources.soulCrystal >= craftCost.soulCrystal;
        const refineReady =
          owned !== undefined &&
          owned.owned &&
          owned.level < 5 &&
          game.player.resources.mysticIron >= refineCost.mysticIron &&
          game.player.resources.soulCrystal >= refineCost.soulCrystal;

        return (
          <article key={template.id} className="ink-panel artifact-card">
            <PanelTitle title={template.name} subtitle={`${template.slot === 'weapon' ? '本命法器' : '护身灵宝'} · ${tierLabel(template.tier)}`} />
            <p className="muted">{template.passiveName}：{template.passiveText}</p>
            <div className="mini-stats">
              <span>碎片 {shards}/{ARTIFACT_SHARD_REQUIREMENT[template.id]}</span>
              <span>{owned?.owned ? `等级 ${owned.level}` : '尚未炼成'}</span>
              <span>{equipped ? '已装备' : '未装备'}</span>
            </div>
            <div className="button-grid">
              {!owned?.owned && (
                <button className="primary-button" disabled={!craftReady} onClick={() => onCraft(template.id)}>
                  合成
                </button>
              )}
              {owned?.owned && (
                <>
                  <button className="primary-button" disabled={!refineReady} onClick={() => onRefine(template.id)}>
                    炼化
                  </button>
                  <button className={`secondary-button ${equipped ? 'active-button' : ''}`} onClick={() => onEquip(template.id)}>
                    {equipped ? '已装备' : '装备'}
                  </button>
                </>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function PanelTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="panel-title">
      <div>
        <p className="section-tag">{title}</p>
        <h2>{title}</h2>
      </div>
      <p className="muted panel-subtitle">{subtitle}</p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ResourceChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="resource-chip">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CombatantCard({
  title,
  subtitle,
  hp,
  maxHp,
  shield
}: {
  title: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  shield: number;
}) {
  const width = `${Math.max(0, (hp / maxHp) * 100)}%`;
  return (
    <div className="combatant-card">
      <div>
        <h3>{title}</h3>
        <p className="muted">{subtitle}</p>
      </div>
      <div className="hp-bar">
        <div className="hp-fill" style={{ width }} />
      </div>
      <div className="mini-stats">
        <span>气血 {Math.max(0, Math.round(hp))}/{maxHp}</span>
        <span>护盾 {Math.round(shield)}</span>
      </div>
    </div>
  );
}

function tierLabel(tier: 'common' | 'spirit' | 'immortal') {
  if (tier === 'common') {
    return '凡品';
  }
  if (tier === 'spirit') {
    return '灵品';
  }
  return '仙品';
}
