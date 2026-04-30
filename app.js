import { useState, useEffect, useRef, useCallback } from "react";

// ============================================================
// CONSTANTS & DATA
// ============================================================
const ICONS = ["⚔️","📚","🧮","💰","🎯","🏃","🍳","☕","🎮","💪","🧘","✍️","🎵","🌙","⭐","🔥","💎","🧠","📖","🌅"];
const TEMPLATE_LIBRARY = [
  {
    id: "morning", name: "晨功修煉", icon: "🌅", color: "#f59e0b",
    tasks: [
      { name: "起床唔撳 snooze", dur: 1, icon: "⏰", notes: "" },
      { name: "刷牙洗面", dur: 5, icon: "🦷", notes: "" },
      { name: "飲水 500ml", dur: 2, icon: "💧", notes: "" },
      { name: "食早餐", dur: 15, icon: "🍳", notes: "" },
      { name: "今日計劃 5 分鐘", dur: 5, icon: "📋", notes: "寫低今日 3 個目標" },
    ]
  },
  {
    id: "study", name: "溫書副本", icon: "📚", color: "#6366f1",
    tasks: [
      { name: "清理書桌", dur: 3, icon: "🗂️", notes: "" },
      { name: "Deep Work Block", dur: 25, icon: "🧠", notes: "開 pomodoro timer，關所有通知" },
      { name: "休息", dur: 5, icon: "🌿", notes: "離開書桌行一圈" },
      { name: "Deep Work Block 2", dur: 25, icon: "🧠", notes: "" },
      { name: "休息", dur: 5, icon: "☕", notes: "" },
      { name: "複習筆記", dur: 10, icon: "✍️", notes: "" },
    ]
  },
  {
    id: "night", name: "睡前收工", icon: "🌙", color: "#8b5cf6",
    tasks: [
      { name: "今日覆盤", dur: 5, icon: "📊", notes: "寫 3 件今日做到嘅嘢" },
      { name: "明日計劃", dur: 5, icon: "📋", notes: "" },
      { name: "收機", dur: 2, icon: "📵", notes: "放入另一個房間" },
      { name: "洗澡", dur: 15, icon: "🚿", notes: "" },
      { name: "睇書 20 分鐘", dur: 20, icon: "📖", notes: "" },
      { name: "熄燈", dur: 1, icon: "🌙", notes: "" },
    ]
  },
  {
    id: "exercise", name: "體能訓練", icon: "💪", color: "#ef4444",
    tasks: [
      { name: "熱身", dur: 5, icon: "🏃", notes: "" },
      { name: "運動主體", dur: 30, icon: "💪", notes: "" },
      { name: "拉筋", dur: 10, icon: "🧘", notes: "" },
      { name: "飲水補充", dur: 2, icon: "💧", notes: "" },
    ]
  },
  {
    id: "dse", name: "DSE 衝刺", icon: "🎯", color: "#10b981",
    tasks: [
      { name: "Warm up: 舊題 MC", dur: 15, icon: "📝", notes: "唔好核答案先，做完先睇" },
      { name: "重點章節", dur: 30, icon: "📚", notes: "一次專注一個 topic" },
      { name: "休息", dur: 5, icon: "🌿", notes: "" },
      { name: "Past Paper 練習", dur: 30, icon: "📄", notes: "" },
      { name: "核答案 + 分析錯誤", dur: 15, icon: "🔍", notes: "睇解題思路，唔係淨係改正確答案" },
    ]
  },
];

const ACHIEVEMENTS_DEF = [
  { id: "first_blood", name: "First Blood", desc: "完成第一個 routine", icon: "🗡️", req: (s) => s.totalCompleted >= 1 },
  { id: "streak3", name: "三連殺", desc: "連續 3 日有 routine", icon: "🔥", req: (s) => s.streak >= 3 },
  { id: "streak7", name: "一週無敵", desc: "連續 7 日有 routine", icon: "👑", req: (s) => s.streak >= 7 },
  { id: "star100", name: "百星俠", desc: "累積 100 星", icon: "⭐", req: (s) => s.totalStars >= 100 },
  { id: "star500", name: "星辰大海", desc: "累積 500 星", icon: "💫", req: (s) => s.totalStars >= 500 },
  { id: "minutes60", name: "一小時鬥士", desc: "完成 60 分鐘任務", icon: "⏱️", req: (s) => s.totalMinutes >= 60 },
  { id: "minutes300", name: "五小時傳說", desc: "完成 300 分鐘任務", icon: "🏆", req: (s) => s.totalMinutes >= 300 },
  { id: "routines5", name: "五副本通關", desc: "完成 5 個 routine", icon: "🎮", req: (s) => s.totalCompleted >= 5 },
];

const DAYS_OF_WEEK = ["日", "一", "二", "三", "四", "五", "六"];
const COLORS = ["#f59e0b","#6366f1","#ef4444","#10b981","#8b5cf6","#ec4899","#06b6d4","#f97316"];

function genId() { return Math.random().toString(36).slice(2, 9); }

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function getStreak(history) {
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    if (history[key] && history[key].length > 0) streak++;
    else if (i > 0) break;
  }
  return streak;
}

// ============================================================
// STORAGE
// ============================================================
const STORAGE_KEY = "adhd_quest_v1";
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

function defaultState() {
  return {
    profiles: [
      { id: "acry", name: "Acry", avatar: "🦋", stars: 0, totalStars: 0, totalMinutes: 0, totalCompleted: 0, streak: 0 }
    ],
    activeProfile: "acry",
    routines: [],
    history: {},
    rewards: [
      { id: genId(), name: "煲一集劇", cost: 50, icon: "📺" },
      { id: genId(), name: "手搖飲品", cost: 80, icon: "🧋" },
      { id: genId(), name: "打機 1 小時", cost: 100, icon: "🎮" },
    ],
  };
}

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [data, setDataRaw] = useState(() => loadData() || defaultState());
  const [tab, setTab] = useState("today"); // today | routines | achievements | rewards | stats
  const [activeSession, setActiveSession] = useState(null); // { routineId, taskIndex, startTime, skipped[], postponed[] }
  const [showRoutineEditor, setShowRoutineEditor] = useState(null); // null | "new" | routineId
  const [showTemplates, setShowTemplates] = useState(false);
  const [showRewardEditor, setShowRewardEditor] = useState(false);
  const [notification, setNotification] = useState(null);
  const [completedBurst, setCompletedBurst] = useState(false);
  const [showProfileEditor, setShowProfileEditor] = useState(false);

  const setData = useCallback((updater) => {
    setDataRaw(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveData(next);
      return next;
    });
  }, []);

  const profile = data.profiles.find(p => p.id === data.activeProfile) || data.profiles[0];

  function notify(msg, type = "success") {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 2500);
  }

  const todayRoutines = data.routines.filter(r => {
    const today = new Date().getDay(); // 0=Sun
    return r.days.includes(today);
  });

  // ── Session Logic ────────────────────────────────────────
  function startSession(routineId) {
    setActiveSession({ routineId, taskIndex: 0, startTime: Date.now(), skipped: [], postponed: [], completedTasks: [] });
    setTab("session");
  }

  function completeTask(session, routine) {
    const task = routine.tasks[session.taskIndex];
    const stars = task.stars || Math.max(1, Math.floor(task.dur / 5));
    const mins = task.dur;

    setData(prev => {
      const profiles = prev.profiles.map(p => {
        if (p.id !== prev.activeProfile) return p;
        return { ...p, stars: p.stars + stars, totalStars: p.totalStars + stars, totalMinutes: p.totalMinutes + mins };
      });
      return { ...prev, profiles };
    });

    setCompletedBurst(true);
    setTimeout(() => setCompletedBurst(false), 600);
    notify(`+${stars}⭐ ${task.name} 完成！`, "success");

    const nextIndex = session.taskIndex + 1;
    if (nextIndex >= routine.tasks.length) {
      finishRoutine(session, routine);
    } else {
      setActiveSession({ ...session, taskIndex: nextIndex, completedTasks: [...session.completedTasks, task.id || session.taskIndex] });
    }
  }

  function skipTask(session, routine) {
    notify("跳過咗，希望你良心冇事 👀", "warn");
    const nextIndex = session.taskIndex + 1;
    if (nextIndex >= routine.tasks.length) {
      finishRoutine(session, routine);
    } else {
      setActiveSession({ ...session, taskIndex: nextIndex, skipped: [...session.skipped, session.taskIndex] });
    }
  }

  function postponeTask(session) {
    notify("Postpone… 你記住係 postpone 唔係 cancel 啊 👁️", "warn");
    const task = session.routines?.tasks?.[session.taskIndex];
    // Move current task to end
    setActiveSession(prev => ({ ...prev, taskIndex: prev.taskIndex + 1, postponed: [...prev.postponed, prev.taskIndex] }));
  }

  function finishRoutine(session, routine) {
    const today = todayStr();
    setData(prev => {
      const profiles = prev.profiles.map(p => {
        if (p.id !== prev.activeProfile) return p;
        return { ...p, totalCompleted: p.totalCompleted + 1 };
      });
      const history = { ...prev.history };
      if (!history[today]) history[today] = [];
      history[today] = [...history[today], { routineId: routine.id, completedAt: Date.now() }];
      // Recalculate streak
      const streak = getStreak(history);
      const updatedProfiles = profiles.map(p => p.id === prev.activeProfile ? { ...p, streak } : p);
      return { ...prev, profiles: updatedProfiles, history };
    });
    notify("🎉 Routine 完成！你今日唔係廢物！", "success");
    setActiveSession(null);
    setTab("today");
  }

  // ── Routine CRUD ─────────────────────────────────────────
  function saveRoutine(routine) {
    setData(prev => {
      const existing = prev.routines.find(r => r.id === routine.id);
      if (existing) {
        return { ...prev, routines: prev.routines.map(r => r.id === routine.id ? routine : r) };
      }
      return { ...prev, routines: [...prev.routines, routine] };
    });
    setShowRoutineEditor(null);
    notify("Routine 已儲存 ✅");
  }

  function deleteRoutine(id) {
    setData(prev => ({ ...prev, routines: prev.routines.filter(r => r.id !== id) }));
    notify("Routine 已刪除", "warn");
  }

  function addFromTemplate(tpl) {
    const routine = {
      id: genId(),
      name: tpl.name,
      icon: tpl.icon,
      color: tpl.color,
      days: [0,1,2,3,4,5,6],
      startTime: "",
      tasks: tpl.tasks.map(t => ({ ...t, id: genId(), stars: Math.max(1, Math.floor(t.dur / 5)) })),
    };
    setData(prev => ({ ...prev, routines: [...prev.routines, routine] }));
    setShowTemplates(false);
    notify(`「${tpl.name}」已加入你嘅副本清單 🎮`);
  }

  // ── Rewards ───────────────────────────────────────────────
  function redeemReward(reward) {
    if (profile.stars < reward.cost) {
      notify("星星唔夠！去做嘢先！ 💀", "error");
      return;
    }
    setData(prev => ({
      ...prev,
      profiles: prev.profiles.map(p =>
        p.id === prev.activeProfile ? { ...p, stars: p.stars - reward.cost } : p
      )
    }));
    notify(`${reward.icon} ${reward.name} 已兌換！去享受啦廢物 🎉`, "success");
  }

  // ── Achievements ──────────────────────────────────────────
  const unlockedAch = ACHIEVEMENTS_DEF.filter(a => a.req(profile));

  // ============================================================
  // RENDER
  // ============================================================
  if (tab === "session" && activeSession) {
    const routine = data.routines.find(r => r.id === activeSession.routineId);
    if (!routine) { setTab("today"); return null; }
    return (
      <SessionView
        session={activeSession}
        routine={routine}
        onComplete={() => completeTask(activeSession, routine)}
        onSkip={() => skipTask(activeSession, routine)}
        onPostpone={() => postponeTask(activeSession)}
        onExit={() => { setActiveSession(null); setTab("today"); }}
        burst={completedBurst}
      />
    );
  }

  return (
    <div style={styles.app}>
      {/* Background effects */}
      <div style={styles.bgGrid} />
      <div style={styles.bgGlow} />

      {/* Notification */}
      {notification && (
        <div style={{ ...styles.notification, ...(notification.type === "error" ? styles.notifError : notification.type === "warn" ? styles.notifWarn : styles.notifSuccess) }}>
          {notification.msg}
        </div>
      )}

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.logo}>⚔️ ADHD Quest</span>
          <span style={styles.subtitle}>打怪升級版時間管理</span>
        </div>
        <div style={styles.headerRight} onClick={() => setShowProfileEditor(true)}>
          <span style={styles.avatar}>{profile.avatar}</span>
          <div>
            <div style={styles.profileName}>{profile.name}</div>
            <div style={styles.starCount}>⭐ {profile.stars} 星</div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav style={styles.nav}>
        {[["today","🗓️ 今日"],["routines","⚔️ 副本"],["achievements","🏆 成就"],["rewards","🎁 獎勵"],["stats","📊 數據"]].map(([id, label]) => (
          <button key={id} style={{ ...styles.navBtn, ...(tab === id ? styles.navBtnActive : {}) }} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main style={styles.main}>
        {tab === "today" && (
          <TodayView
            routines={todayRoutines}
            allRoutines={data.routines}
            history={data.history[todayStr()] || []}
            onStart={startSession}
            onShowTemplates={() => setShowTemplates(true)}
            onNewRoutine={() => setShowRoutineEditor("new")}
            profile={profile}
          />
        )}
        {tab === "routines" && (
          <RoutinesView
            routines={data.routines}
            onEdit={(id) => setShowRoutineEditor(id)}
            onDelete={deleteRoutine}
            onNew={() => setShowRoutineEditor("new")}
            onShowTemplates={() => setShowTemplates(true)}
          />
        )}
        {tab === "achievements" && (
          <AchievementsView unlocked={unlockedAch} all={ACHIEVEMENTS_DEF} profile={profile} />
        )}
        {tab === "rewards" && (
          <RewardsView rewards={data.rewards} profile={profile} onRedeem={redeemReward}
            onAdd={() => setShowRewardEditor(true)}
            onDelete={(id) => setData(prev => ({ ...prev, rewards: prev.rewards.filter(r => r.id !== id) }))}
          />
        )}
        {tab === "stats" && (
          <StatsView history={data.history} routines={data.routines} profile={profile} />
        )}
      </main>

      {/* Modals */}
      {showRoutineEditor && (
        <RoutineEditor
          routine={showRoutineEditor === "new" ? null : data.routines.find(r => r.id === showRoutineEditor)}
          onSave={saveRoutine}
          onClose={() => setShowRoutineEditor(null)}
        />
      )}
      {showTemplates && (
        <TemplateLibrary templates={TEMPLATE_LIBRARY} onAdd={addFromTemplate} onClose={() => setShowTemplates(false)} />
      )}
      {showRewardEditor && (
        <RewardEditor
          onSave={(r) => { setData(prev => ({ ...prev, rewards: [...prev.rewards, { ...r, id: genId() }] })); setShowRewardEditor(false); notify("獎勵已加入 🎁"); }}
          onClose={() => setShowRewardEditor(false)}
        />
      )}
      {showProfileEditor && (
        <ProfileEditor
          profiles={data.profiles}
          activeId={data.activeProfile}
          onSwitch={(id) => { setData(prev => ({ ...prev, activeProfile: id })); setShowProfileEditor(false); }}
          onAdd={(p) => { setData(prev => ({ ...prev, profiles: [...prev.profiles, { ...p, id: genId(), stars: 0, totalStars: 0, totalMinutes: 0, totalCompleted: 0, streak: 0 }] })); }}
          onClose={() => setShowProfileEditor(false)}
        />
      )}
    </div>
  );
}

// ============================================================
// SESSION VIEW
// ============================================================
function SessionView({ session, routine, onComplete, onSkip, onPostpone, onExit, burst }) {
  const task = routine.tasks[session.taskIndex];
  const [elapsed, setElapsed] = useState(0);
  const [taskStart] = useState(Date.now());
  const progress = session.taskIndex / routine.tasks.length;

  useEffect(() => {
    const interval = setInterval(() => setElapsed(Math.floor((Date.now() - taskStart) / 1000)), 1000);
    return () => clearInterval(interval);
  }, [taskStart]);

  const totalDurSec = task.dur * 60;
  const taskProgress = Math.min(elapsed / totalDurSec, 1);
  const remaining = Math.max(0, totalDurSec - elapsed);
  const remMin = Math.floor(remaining / 60);
  const remSec = remaining % 60;
  const stars = task.stars || Math.max(1, Math.floor(task.dur / 5));

  return (
    <div style={styles.app}>
      <div style={styles.bgGrid} />
      <div style={{ ...styles.bgGlow, background: `radial-gradient(ellipse at 50% 30%, ${routine.color}33 0%, transparent 65%)` }} />

      <div style={styles.sessionWrap}>
        <button style={styles.exitBtn} onClick={onExit}>✕ 放棄</button>

        {/* Routine progress */}
        <div style={styles.sessionHeader}>
          <span style={{ fontSize: 28 }}>{routine.icon}</span>
          <span style={styles.sessionRoutineName}>{routine.name}</span>
        </div>
        <div style={styles.routineProgressBar}>
          <div style={{ ...styles.routineProgressFill, width: `${progress * 100}%`, background: routine.color }} />
        </div>
        <div style={styles.sessionStep}>{session.taskIndex + 1} / {routine.tasks.length}</div>

        {/* Task Card */}
        <div style={{ ...styles.taskCard, borderColor: routine.color, boxShadow: burst ? `0 0 40px ${routine.color}88` : `0 0 20px ${routine.color}33`, transform: burst ? "scale(1.03)" : "scale(1)", transition: "all 0.3s" }}>
          <div style={styles.taskIcon}>{task.icon || "⚡"}</div>
          <div style={styles.taskName}>{task.name}</div>
          {task.notes && <div style={styles.taskNotes}>📌 {task.notes}</div>}
          <div style={styles.taskDur}>{task.dur} 分鐘</div>
          <div style={styles.starReward}>完成可攞 ⭐ {stars}</div>
        </div>

        {/* Timer */}
        <div style={styles.timerWrap}>
          <svg width="160" height="160" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="80" cy="80" r="70" fill="none" stroke="#1f2937" strokeWidth="8" />
            <circle cx="80" cy="80" r="70" fill="none" stroke={routine.color} strokeWidth="8"
              strokeDasharray={`${2 * Math.PI * 70}`}
              strokeDashoffset={`${2 * Math.PI * 70 * (1 - taskProgress)}`}
              strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s linear" }}
            />
          </svg>
          <div style={styles.timerText}>
            {remMin}:{String(remSec).padStart(2, "0")}
            <div style={styles.timerLabel}>剩餘</div>
          </div>
        </div>

        {/* Actions */}
        <div style={styles.sessionActions}>
          <button style={styles.skipBtn} onClick={onSkip}>👆 跳過</button>
          <button style={{ ...styles.completeBtn, background: routine.color }} onClick={onComplete}>
            ✅ 完成 +{stars}⭐
          </button>
          <button style={styles.skipBtn} onClick={onPostpone}>🔁 延後</button>
        </div>

        {/* Upcoming tasks */}
        <div style={styles.upcomingWrap}>
          <div style={styles.upcomingTitle}>接下來</div>
          {routine.tasks.slice(session.taskIndex + 1, session.taskIndex + 3).map((t, i) => (
            <div key={i} style={styles.upcomingItem}>
              <span>{t.icon || "⚡"}</span>
              <span style={{ flex: 1 }}>{t.name}</span>
              <span style={{ color: "#6b7280" }}>{t.dur}分</span>
            </div>
          ))}
          {session.taskIndex + 1 >= routine.tasks.length && (
            <div style={styles.upcomingItem}>🏁 完成後即刻收工！</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TODAY VIEW
// ============================================================
function TodayView({ routines, allRoutines, history, onStart, onShowTemplates, onNewRoutine, profile }) {
  const today = new Date();
  const dayName = ["星期日","星期一","星期二","星期三","星期四","星期五","星期六"][today.getDay()];
  const completedIds = history.map(h => h.routineId);
  const streak = profile.streak;

  return (
    <div style={styles.section}>
      <div style={styles.todayHeader}>
        <div>
          <div style={styles.todayDate}>{today.getMonth() + 1}月{today.getDate()}日 {dayName}</div>
          <div style={styles.todayGreet}>{streak > 0 ? `🔥 連續 ${streak} 日！繼續撐住` : "今日開始打怪先"}</div>
        </div>
        <div style={styles.streakBadge}>🔥 {streak}</div>
      </div>

      {/* Star bar */}
      <div style={styles.starBar}>
        <span style={styles.starBarText}>⭐ {profile.stars} 星可用</span>
        <span style={{ color: "#6b7280", fontSize: 12 }}>累積 {profile.totalStars} 星</span>
      </div>

      {routines.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={{ fontSize: 48 }}>😴</div>
          <div style={styles.emptyText}>今日無副本？你係等死嗎？</div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
            <button style={styles.primaryBtn} onClick={onShowTemplates}>📚 加模板</button>
            <button style={styles.secondaryBtn} onClick={onNewRoutine}>➕ 自訂</button>
          </div>
        </div>
      ) : (
        <div style={styles.routineList}>
          {routines.map(r => {
            const done = completedIds.includes(r.id);
            return (
              <div key={r.id} style={{ ...styles.routineCard, borderColor: r.color, opacity: done ? 0.6 : 1 }}>
                <div style={{ ...styles.routineCardLeft, background: `${r.color}22` }}>
                  <span style={{ fontSize: 28 }}>{r.icon}</span>
                </div>
                <div style={styles.routineCardBody}>
                  <div style={styles.routineCardName}>{r.name}</div>
                  <div style={styles.routineCardMeta}>
                    {r.startTime && <span>⏰ {r.startTime}</span>}
                    <span>📋 {r.tasks.length} 任務</span>
                    <span>⏱️ {r.tasks.reduce((a, t) => a + t.dur, 0)} 分鐘</span>
                  </div>
                </div>
                <button
                  style={{ ...styles.startBtn, background: done ? "#374151" : r.color }}
                  onClick={() => !done && onStart(r.id)}
                  disabled={done}
                >
                  {done ? "✅" : "▶"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {routines.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button style={styles.secondaryBtn} onClick={onShowTemplates}>📚 加模板</button>
          <button style={styles.secondaryBtn} onClick={onNewRoutine}>➕ 新增</button>
        </div>
      )}
    </div>
  );
}

// ============================================================
// ROUTINES VIEW
// ============================================================
function RoutinesView({ routines, onEdit, onDelete, onNew, onShowTemplates }) {
  return (
    <div style={styles.section}>
      <div style={styles.sectionHeader}>
        <span style={styles.sectionTitle}>⚔️ 我嘅副本</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={styles.secondaryBtn} onClick={onShowTemplates}>📚 模板</button>
          <button style={styles.primaryBtn} onClick={onNew}>➕ 新增</button>
        </div>
      </div>

      {routines.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={{ fontSize: 48 }}>🗺️</div>
          <div style={styles.emptyText}>無副本等於無進度等於廢<br />快啲加一個</div>
        </div>
      ) : (
        routines.map(r => (
          <div key={r.id} style={{ ...styles.routineCard, borderColor: r.color }}>
            <div style={{ ...styles.routineCardLeft, background: `${r.color}22` }}>
              <span style={{ fontSize: 28 }}>{r.icon}</span>
            </div>
            <div style={styles.routineCardBody}>
              <div style={styles.routineCardName}>{r.name}</div>
              <div style={styles.routineCardMeta}>
                <span>{DAYS_OF_WEEK.filter((_, i) => r.days.includes(i)).map(d => `週${d}`).join(" ")}</span>
                <span>📋 {r.tasks.length} 任務</span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button style={styles.editBtn} onClick={() => onEdit(r.id)}>✏️</button>
              <button style={styles.deleteBtn} onClick={() => onDelete(r.id)}>🗑️</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ============================================================
// ROUTINE EDITOR
// ============================================================
function RoutineEditor({ routine, onSave, onClose }) {
  const [form, setForm] = useState(routine || {
    id: genId(), name: "", icon: "⚔️", color: COLORS[0], days: [1,2,3,4,5], startTime: "", tasks: []
  });
  const [newTask, setNewTask] = useState({ name: "", dur: 10, icon: "⚡", notes: "" });

  function addTask() {
    if (!newTask.name) return;
    setForm(f => ({ ...f, tasks: [...f.tasks, { ...newTask, id: genId(), stars: Math.max(1, Math.floor(newTask.dur / 5)) }] }));
    setNewTask({ name: "", dur: 10, icon: "⚡", notes: "" });
  }

  function removeTask(id) {
    setForm(f => ({ ...f, tasks: f.tasks.filter(t => t.id !== id) }));
  }

  function toggleDay(d) {
    setForm(f => ({
      ...f, days: f.days.includes(d) ? f.days.filter(x => x !== d) : [...f.days, d]
    }));
  }

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <span>{routine ? "✏️ 編輯副本" : "➕ 新增副本"}</span>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div style={styles.formRow}>
          <label style={styles.label}>名稱</label>
          <input style={styles.input} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="副本名稱" />
        </div>

        <div style={styles.formRow}>
          <label style={styles.label}>Icon</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {ICONS.map(ic => (
              <button key={ic} style={{ ...styles.iconBtn, ...(form.icon === ic ? styles.iconBtnActive : {}) }} onClick={() => setForm(f => ({ ...f, icon: ic }))}>{ic}</button>
            ))}
          </div>
        </div>

        <div style={styles.formRow}>
          <label style={styles.label}>顏色</label>
          <div style={{ display: "flex", gap: 8 }}>
            {COLORS.map(c => (
              <div key={c} style={{ width: 28, height: 28, borderRadius: "50%", background: c, cursor: "pointer", border: form.color === c ? "3px solid #fff" : "3px solid transparent" }} onClick={() => setForm(f => ({ ...f, color: c }))} />
            ))}
          </div>
        </div>

        <div style={styles.formRow}>
          <label style={styles.label}>開始時間（可選）</label>
          <input style={styles.input} type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} />
        </div>

        <div style={styles.formRow}>
          <label style={styles.label}>重複日</label>
          <div style={{ display: "flex", gap: 6 }}>
            {DAYS_OF_WEEK.map((d, i) => (
              <button key={i} style={{ ...styles.dayBtn, ...(form.days.includes(i) ? { background: form.color, color: "#fff" } : {}) }} onClick={() => toggleDay(i)}>
                {d}
              </button>
            ))}
          </div>
        </div>

        <div style={styles.formRow}>
          <label style={styles.label}>任務清單</label>
          {form.tasks.map((t, i) => (
            <div key={t.id} style={styles.taskRow}>
              <span>{t.icon}</span>
              <span style={{ flex: 1 }}>{t.name}</span>
              <span style={{ color: "#9ca3af" }}>{t.dur}分</span>
              <button style={styles.deleteBtn} onClick={() => removeTask(t.id)}>✕</button>
            </div>
          ))}
          <div style={styles.taskInputRow}>
            <select style={{ ...styles.input, width: 48, padding: "4px" }} value={newTask.icon} onChange={e => setNewTask(t => ({ ...t, icon: e.target.value }))}>
              {ICONS.map(ic => <option key={ic} value={ic}>{ic}</option>)}
            </select>
            <input style={{ ...styles.input, flex: 1 }} placeholder="任務名稱" value={newTask.name} onChange={e => setNewTask(t => ({ ...t, name: e.target.value }))} />
            <input style={{ ...styles.input, width: 52 }} type="number" min={1} max={120} value={newTask.dur} onChange={e => setNewTask(t => ({ ...t, dur: Number(e.target.value) }))} />
            <span style={{ color: "#9ca3af", fontSize: 12 }}>分</span>
            <button style={styles.primaryBtn} onClick={addTask}>加</button>
          </div>
          <input style={{ ...styles.input, marginTop: 6 }} placeholder="備註（可選）" value={newTask.notes} onChange={e => setNewTask(t => ({ ...t, notes: e.target.value }))} />
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button style={styles.secondaryBtn} onClick={onClose}>取消</button>
          <button style={{ ...styles.primaryBtn, flex: 1, background: form.color }} onClick={() => form.name && form.tasks.length > 0 && onSave(form)}>
            💾 儲存副本
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TEMPLATE LIBRARY
// ============================================================
function TemplateLibrary({ templates, onAdd, onClose }) {
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <span>📚 模板庫</span>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        {templates.map(t => (
          <div key={t.id} style={{ ...styles.routineCard, borderColor: t.color, marginBottom: 10 }}>
            <div style={{ ...styles.routineCardLeft, background: `${t.color}22` }}>
              <span style={{ fontSize: 28 }}>{t.icon}</span>
            </div>
            <div style={styles.routineCardBody}>
              <div style={styles.routineCardName}>{t.name}</div>
              <div style={styles.routineCardMeta}>
                <span>📋 {t.tasks.length} 任務</span>
                <span>⏱️ {t.tasks.reduce((a, t) => a + t.dur, 0)} 分鐘</span>
              </div>
              <div style={{ fontSize: 11, color: "#6b7280", marginTop: 4 }}>
                {t.tasks.slice(0, 3).map(tt => tt.name).join(" → ")}{t.tasks.length > 3 ? " ..." : ""}
              </div>
            </div>
            <button style={{ ...styles.startBtn, background: t.color }} onClick={() => onAdd(t)}>加</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// ACHIEVEMENTS VIEW
// ============================================================
function AchievementsView({ unlocked, all, profile }) {
  const unlockedIds = new Set(unlocked.map(a => a.id));
  return (
    <div style={styles.section}>
      <div style={styles.sectionTitle}>🏆 成就系統</div>
      <div style={styles.statsRow}>
        <div style={styles.statBox}><div style={styles.statNum}>{profile.totalCompleted}</div><div style={styles.statLabel}>副本完成</div></div>
        <div style={styles.statBox}><div style={styles.statNum}>{profile.totalMinutes}</div><div style={styles.statLabel}>分鐘</div></div>
        <div style={styles.statBox}><div style={styles.statNum}>{profile.streak}</div><div style={styles.statLabel}>連續日</div></div>
      </div>
      <div style={styles.achGrid}>
        {all.map(a => {
          const got = unlockedIds.has(a.id);
          return (
            <div key={a.id} style={{ ...styles.achCard, opacity: got ? 1 : 0.4, border: got ? "1px solid #f59e0b44" : "1px solid #1f2937" }}>
              <div style={{ fontSize: 32 }}>{a.icon}</div>
              <div style={styles.achName}>{a.name}</div>
              <div style={styles.achDesc}>{a.desc}</div>
              {got && <div style={styles.achUnlocked}>✅ 已解鎖</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// REWARDS VIEW
// ============================================================
function RewardsView({ rewards, profile, onRedeem, onAdd, onDelete }) {
  return (
    <div style={styles.section}>
      <div style={styles.sectionHeader}>
        <span style={styles.sectionTitle}>🎁 獎勵商店</span>
        <button style={styles.primaryBtn} onClick={onAdd}>➕ 自訂</button>
      </div>
      <div style={styles.starBar}>
        <span>你有 <strong style={{ color: "#f59e0b" }}>{profile.stars} ⭐</strong> 可用</span>
      </div>
      <div style={styles.rewardGrid}>
        {rewards.map(r => (
          <div key={r.id} style={{ ...styles.rewardCard, opacity: profile.stars >= r.cost ? 1 : 0.5 }}>
            <div style={{ fontSize: 36 }}>{r.icon}</div>
            <div style={styles.rewardName}>{r.name}</div>
            <div style={styles.rewardCost}>⭐ {r.cost}</div>
            <div style={{ display: "flex", gap: 6 }}>
              <button style={{ ...styles.primaryBtn, flex: 1, fontSize: 12 }} onClick={() => onRedeem(r)}>兌換</button>
              <button style={styles.deleteBtn} onClick={() => onDelete(r.id)}>🗑️</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// REWARD EDITOR
// ============================================================
function RewardEditor({ onSave, onClose }) {
  const [form, setForm] = useState({ name: "", icon: "🎁", cost: 50 });
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={{ ...styles.modal, maxWidth: 320 }} onClick={e => e.stopPropagation()}>
        <div style={styles.modalHeader}><span>➕ 新增獎勵</span><button style={styles.closeBtn} onClick={onClose}>✕</button></div>
        <div style={styles.formRow}>
          <label style={styles.label}>Icon</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {["🎮","📺","🧋","🍕","🎵","💤","🛁","🏖️","🎬","🛍️"].map(ic => (
              <button key={ic} style={{ ...styles.iconBtn, ...(form.icon === ic ? styles.iconBtnActive : {}) }} onClick={() => setForm(f => ({ ...f, icon: ic }))}>{ic}</button>
            ))}
          </div>
        </div>
        <div style={styles.formRow}>
          <label style={styles.label}>名稱</label>
          <input style={styles.input} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="獎勵名稱" />
        </div>
        <div style={styles.formRow}>
          <label style={styles.label}>星星成本</label>
          <input style={styles.input} type="number" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: Number(e.target.value) }))} />
        </div>
        <button style={{ ...styles.primaryBtn, width: "100%", marginTop: 8 }} onClick={() => form.name && onSave(form)}>儲存</button>
      </div>
    </div>
  );
}

// ============================================================
// STATS VIEW
// ============================================================
function StatsView({ history, routines, profile }) {
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const key = d.toISOString().slice(0, 10);
    return { key, day: `${d.getMonth() + 1}/${d.getDate()}`, count: (history[key] || []).length };
  });

  return (
    <div style={styles.section}>
      <div style={styles.sectionTitle}>📊 你嘅數據</div>
      <div style={styles.statsRow}>
        <div style={styles.statBox}><div style={styles.statNum}>{profile.totalCompleted}</div><div style={styles.statLabel}>完成副本</div></div>
        <div style={styles.statBox}><div style={styles.statNum}>{profile.totalMinutes}</div><div style={styles.statLabel}>奮鬥分鐘</div></div>
        <div style={styles.statBox}><div style={styles.statNum}>{profile.totalStars}</div><div style={styles.statLabel}>總星星</div></div>
        <div style={styles.statBox}><div style={styles.statNum}>{profile.streak}🔥</div><div style={styles.statLabel}>連續日</div></div>
      </div>

      <div style={styles.calLabel}>過去 14 日完成情況</div>
      <div style={styles.calGrid}>
        {last14.map(d => (
          <div key={d.key} style={styles.calCell}>
            <div style={{ ...styles.calDot, background: d.count > 0 ? "#10b981" : "#1f2937", opacity: d.count > 0 ? Math.min(0.4 + d.count * 0.3, 1) : 0.3 }} />
            <div style={styles.calDayLabel}>{d.day}</div>
          </div>
        ))}
      </div>

      <div style={styles.calLabel}>Routine 完成分佈</div>
      {routines.map(r => {
        const total = Object.values(history).flat().filter(h => h.routineId === r.id).length;
        return (
          <div key={r.id} style={styles.distRow}>
            <span style={{ width: 28 }}>{r.icon}</span>
            <span style={{ flex: 1, fontSize: 13 }}>{r.name}</span>
            <div style={styles.distBar}>
              <div style={{ ...styles.distFill, width: `${Math.min(total * 10, 100)}%`, background: r.color }} />
            </div>
            <span style={{ width: 28, textAlign: "right", fontSize: 12, color: "#9ca3af" }}>{total}</span>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================
// PROFILE EDITOR
// ============================================================
function ProfileEditor({ profiles, activeId, onSwitch, onAdd, onClose }) {
  const [newName, setNewName] = useState("");
  const AVATARS = ["🦋","🐉","🦊","🐺","🦁","🐸","🦅","🐙","🦄","🐼"];
  const [newAvatar, setNewAvatar] = useState("🦋");
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={{ ...styles.modal, maxWidth: 320 }} onClick={e => e.stopPropagation()}>
        <div style={styles.modalHeader}><span>👤 用戶切換</span><button style={styles.closeBtn} onClick={onClose}>✕</button></div>
        {profiles.map(p => (
          <div key={p.id} style={{ ...styles.routineCard, borderColor: activeId === p.id ? "#f59e0b" : "#1f2937", marginBottom: 8 }} onClick={() => onSwitch(p.id)}>
            <span style={{ fontSize: 28 }}>{p.avatar}</span>
            <div style={{ flex: 1, marginLeft: 12 }}>
              <div style={{ fontWeight: 600 }}>{p.name}</div>
              <div style={{ fontSize: 12, color: "#9ca3af" }}>⭐{p.stars} · 🔥{p.streak}日</div>
            </div>
            {activeId === p.id && <span style={{ color: "#f59e0b" }}>✓</span>}
          </div>
        ))}
        <div style={{ marginTop: 12 }}>
          <div style={styles.label}>新增用戶</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {AVATARS.map(a => <button key={a} style={{ ...styles.iconBtn, ...(newAvatar === a ? styles.iconBtnActive : {}) }} onClick={() => setNewAvatar(a)}>{a}</button>)}
          </div>
          <input style={styles.input} placeholder="用戶名" value={newName} onChange={e => setNewName(e.target.value)} />
          <button style={{ ...styles.primaryBtn, width: "100%", marginTop: 8 }} onClick={() => { if (newName) { onAdd({ name: newName, avatar: newAvatar }); setNewName(""); } }}>加用戶</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================
const styles = {
  app: { minHeight: "100vh", background: "#0a0d14", color: "#e2e8f0", fontFamily: "'Noto Sans HK', 'PingFang HK', sans-serif", position: "relative", overflow: "hidden" },
  bgGrid: { position: "fixed", inset: 0, backgroundImage: "linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)", backgroundSize: "32px 32px", pointerEvents: "none" },
  bgGlow: { position: "fixed", inset: 0, background: "radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.12) 0%, transparent 60%)", pointerEvents: "none" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px 10px", borderBottom: "1px solid #1f2937", position: "relative", zIndex: 10 },
  headerLeft: { display: "flex", flexDirection: "column" },
  logo: { fontSize: 18, fontWeight: 800, letterSpacing: "-0.5px" },
  subtitle: { fontSize: 11, color: "#6b7280", marginTop: 1 },
  headerRight: { display: "flex", alignItems: "center", gap: 8, cursor: "pointer", background: "#111827", padding: "6px 10px", borderRadius: 10, border: "1px solid #1f2937" },
  avatar: { fontSize: 22 },
  profileName: { fontSize: 12, fontWeight: 700 },
  starCount: { fontSize: 11, color: "#f59e0b" },
  nav: { display: "flex", padding: "8px 12px", gap: 4, borderBottom: "1px solid #1f2937", overflowX: "auto", position: "relative", zIndex: 10 },
  navBtn: { padding: "6px 10px", background: "transparent", border: "none", color: "#6b7280", fontSize: 12, fontWeight: 600, cursor: "pointer", borderRadius: 8, whiteSpace: "nowrap" },
  navBtnActive: { background: "#1f2937", color: "#e2e8f0" },
  main: { position: "relative", zIndex: 10, paddingBottom: 40 },
  section: { padding: "16px" },
  sectionHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: 800, marginBottom: 14 },
  todayHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  todayDate: { fontSize: 18, fontWeight: 800 },
  todayGreet: { fontSize: 12, color: "#9ca3af", marginTop: 3 },
  streakBadge: { background: "#7c3aed22", border: "1px solid #7c3aed44", color: "#a78bfa", padding: "6px 12px", borderRadius: 12, fontSize: 20, fontWeight: 800 },
  starBar: { background: "#111827", border: "1px solid #1f2937", borderRadius: 10, padding: "8px 12px", marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 },
  starBarText: { color: "#e2e8f0" },
  emptyState: { textAlign: "center", padding: "48px 16px", color: "#6b7280" },
  emptyText: { margin: "12px 0 20px", fontSize: 14, lineHeight: 1.6 },
  routineList: { display: "flex", flexDirection: "column", gap: 10 },
  routineCard: { display: "flex", alignItems: "center", background: "#111827", border: "1px solid", borderRadius: 12, overflow: "hidden" },
  routineCardLeft: { width: 56, height: 56, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  routineCardBody: { flex: 1, padding: "8px 10px" },
  routineCardName: { fontWeight: 700, fontSize: 14 },
  routineCardMeta: { display: "flex", gap: 8, fontSize: 11, color: "#6b7280", marginTop: 3, flexWrap: "wrap" },
  startBtn: { width: 44, height: "100%", minHeight: 56, border: "none", cursor: "pointer", fontSize: 18, color: "#fff", fontWeight: 700, flexShrink: 0 },
  editBtn: { padding: "6px 8px", background: "#1f2937", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 14 },
  deleteBtn: { padding: "6px 8px", background: "#1f2937", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, color: "#ef4444" },
  primaryBtn: { padding: "8px 14px", background: "#6366f1", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 },
  secondaryBtn: { padding: "8px 14px", background: "#1f2937", color: "#e2e8f0", border: "1px solid #374151", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 600 },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, marginBottom: 20 },
  statBox: { background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: "14px 12px", textAlign: "center" },
  statNum: { fontSize: 26, fontWeight: 800, color: "#f59e0b" },
  statLabel: { fontSize: 11, color: "#6b7280", marginTop: 3 },
  achGrid: { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 },
  achCard: { background: "#111827", borderRadius: 12, padding: "14px", textAlign: "center" },
  achName: { fontWeight: 700, fontSize: 13, marginTop: 6 },
  achDesc: { fontSize: 11, color: "#6b7280", marginTop: 3, lineHeight: 1.4 },
  achUnlocked: { fontSize: 11, color: "#10b981", marginTop: 6 },
  rewardGrid: { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 },
  rewardCard: { background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: "16px 12px", textAlign: "center", display: "flex", flexDirection: "column", gap: 8 },
  rewardName: { fontWeight: 700, fontSize: 14 },
  rewardCost: { color: "#f59e0b", fontSize: 16, fontWeight: 800 },
  calLabel: { fontSize: 13, color: "#9ca3af", marginBottom: 10, marginTop: 4 },
  calGrid: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 },
  calCell: { display: "flex", flexDirection: "column", alignItems: "center", gap: 3 },
  calDot: { width: 20, height: 20, borderRadius: 5 },
  calDayLabel: { fontSize: 9, color: "#4b5563" },
  distRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 },
  distBar: { flex: 1, height: 6, background: "#1f2937", borderRadius: 3, overflow: "hidden" },
  distFill: { height: "100%", borderRadius: 3, transition: "width 0.5s" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" },
  modal: { background: "#0f1623", border: "1px solid #1f2937", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 480, maxHeight: "85vh", overflowY: "auto", padding: "20px 16px 40px" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, fontSize: 16, fontWeight: 700 },
  closeBtn: { background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 18 },
  formRow: { marginBottom: 14 },
  label: { fontSize: 12, color: "#9ca3af", marginBottom: 6, display: "block" },
  input: { width: "100%", background: "#1f2937", border: "1px solid #374151", borderRadius: 8, padding: "8px 10px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" },
  iconBtn: { width: 34, height: 34, background: "#1f2937", border: "1px solid #374151", borderRadius: 6, cursor: "pointer", fontSize: 16 },
  iconBtnActive: { background: "#374151", border: "1px solid #6366f1" },
  dayBtn: { width: 32, height: 32, background: "#1f2937", border: "1px solid #374151", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#e2e8f0" },
  taskRow: { display: "flex", alignItems: "center", gap: 8, background: "#1f2937", borderRadius: 8, padding: "8px 10px", marginBottom: 6 },
  taskInputRow: { display: "flex", alignItems: "center", gap: 6, marginTop: 8 },
  notification: { position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", padding: "10px 20px", borderRadius: 10, fontSize: 13, fontWeight: 700, zIndex: 200, whiteSpace: "nowrap" },
  notifSuccess: { background: "#064e3b", color: "#6ee7b7", border: "1px solid #065f46" },
  notifWarn: { background: "#78350f", color: "#fcd34d", border: "1px solid #92400e" },
  notifError: { background: "#7f1d1d", color: "#fca5a5", border: "1px solid #991b1b" },
  sessionWrap: { padding: "16px", display: "flex", flexDirection: "column", alignItems: "center", minHeight: "100vh", paddingTop: 20 },
  exitBtn: { alignSelf: "flex-start", background: "none", border: "1px solid #374151", color: "#6b7280", padding: "6px 12px", borderRadius: 8, cursor: "pointer", fontSize: 13 },
  sessionHeader: { display: "flex", alignItems: "center", gap: 10, marginTop: 12, marginBottom: 10 },
  sessionRoutineName: { fontSize: 18, fontWeight: 800 },
  routineProgressBar: { width: "100%", height: 6, background: "#1f2937", borderRadius: 3, overflow: "hidden", marginBottom: 6 },
  routineProgressFill: { height: "100%", borderRadius: 3, transition: "width 0.4s" },
  sessionStep: { fontSize: 12, color: "#6b7280", marginBottom: 16 },
  taskCard: { width: "100%", background: "#111827", borderRadius: 16, border: "1px solid", padding: "24px 20px", textAlign: "center", marginBottom: 16 },
  taskIcon: { fontSize: 40, marginBottom: 8 },
  taskName: { fontSize: 20, fontWeight: 800, marginBottom: 6 },
  taskNotes: { fontSize: 13, color: "#9ca3af", marginBottom: 8, lineHeight: 1.5 },
  taskDur: { fontSize: 14, color: "#6b7280", marginBottom: 4 },
  starReward: { fontSize: 13, color: "#f59e0b", fontWeight: 700 },
  timerWrap: { position: "relative", width: 160, height: 160, marginBottom: 20 },
  timerText: { position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800 },
  timerLabel: { fontSize: 11, color: "#6b7280", fontWeight: 400 },
  sessionActions: { display: "flex", gap: 10, width: "100%", marginBottom: 16 },
  skipBtn: { flex: 1, padding: "12px 8px", background: "#1f2937", border: "1px solid #374151", borderRadius: 10, color: "#e2e8f0", cursor: "pointer", fontSize: 13, fontWeight: 700 },
  completeBtn: { flex: 2, padding: "12px 8px", border: "none", borderRadius: 10, color: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 800 },
  upcomingWrap: { width: "100%", background: "#111827", borderRadius: 12, padding: "12px" },
  upcomingTitle: { fontSize: 12, color: "#6b7280", marginBottom: 8 },
  upcomingItem: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, padding: "6px 0", borderBottom: "1px solid #1f2937" },
};
