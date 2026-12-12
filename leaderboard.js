/* MCWordle daily leaderboard — Firebase Firestore.
   Only today's daily game is recorded. Archive/practice games never reach
   this file. Scores carry an expireAt timestamp for the next day, and old
   days are deleted on load, so the database wipes itself daily and storage
   stays near zero. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore, collection, doc, setDoc, getDocs, query, where,
  serverTimestamp, writeBatch, Timestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBTPQodVLHeSydvJpaNcII_laqGuyWNK4",
  authDomain: "mcwordlee.firebaseapp.com",
  projectId: "mcwordlee",
  storageBucket: "mcwordlee.firebasestorage.app",
  messagingSenderId: "1079369325632",
  appId: "1:1079369325632:web:d3eb1bbaae68511ccc53a5"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const scoresRef = collection(db, "scores");

/* Same daily schedule as the game: Daily #1 = Dec 8, 2026. */
function todayNum() {
  const now = new Date();
  const ms = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 8);
  return Math.floor(ms / 86400000) + 1;
}
function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return Timestamp.fromDate(d);
}
function playerName() {
  return (localStorage.getItem("mcwordle-name") || "").trim();
}
function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "player";
}

/* ---------- Panel UI ---------- */
const style = document.createElement("style");
style.textContent = `
  .lb-panel{margin-top:1rem}
  .lb-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin:.5rem 0}
  .lb-row input{flex:1;min-width:140px;padding:.55rem .7rem;border-radius:.5rem;
    border:1px solid var(--border,#444);background:transparent;color:inherit;font:inherit}
  .lb-list{list-style:none;margin:.5rem 0 0;padding:0}
  .lb-list li{display:flex;justify-content:space-between;gap:1rem;
    padding:.45rem .2rem;border-bottom:1px solid var(--border,#333)}
  .lb-rank{opacity:.65;min-width:2ch}
  .lb-name{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lb-empty{opacity:.7}`;
document.head.appendChild(style);

const panel = document.createElement("section");
panel.className = "panel lb-panel";
panel.innerHTML = `
  <h2>Today's Leaderboard</h2>
  <p class="sub">Daily #${todayNum()} only — resets every day, yesterday's scores are erased.
  Archive games are never recorded.</p>
  <div class="lb-row">
    <input id="lb-name" maxlength="24" placeholder="Your name for the leaderboard"
      value="${playerName().replace(/"/g, "&quot;")}" aria-label="Leaderboard name">
    <button class="btn" id="lb-save" type="button">Save name</button>
  </div>
  <p class="sub" id="lb-status">Loading…</p>
  <ol class="lb-list" id="lb-list"></ol>`;
(document.querySelector("main") || document.body).appendChild(panel);

const listEl = panel.querySelector("#lb-list");
const statusEl = panel.querySelector("#lb-status");
panel.querySelector("#lb-save").addEventListener("click", () => {
  const name = panel.querySelector("#lb-name").value.trim().slice(0, 24);
  if (name) localStorage.setItem("mcwordle-name", name);
  statusEl.textContent = name ? `Saved — you'll appear as ${name}.` : "Type a name first.";
});

async function cleanupOldDays() {
  /* Erase every score that isn't today's, so storage never grows. */
  try {
    const snap = await getDocs(query(scoresRef, where("day", "<", todayNum())));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (e) { /* cleanup is best-effort; TTL on expireAt is the backstop */ }
}

async function refresh() {
  try {
    const snap = await getDocs(query(scoresRef, where("day", "==", todayNum())));
    const rows = [];
    snap.forEach((d) => rows.push(d.data()));
    rows.sort((a, b) =>
      (b.won - a.won) || (a.guesses - b.guesses) ||
      ((a.ts && a.ts.seconds) || 0) - ((b.ts && b.ts.seconds) || 0));
    listEl.innerHTML = rows.length ? "" :
      `<li class="lb-empty">No scores yet today — be the first.</li>`;
    rows.slice(0, 50).forEach((r, i) => {
      const li = document.createElement("li");
      const result = r.won ? `${r.guesses}/5` : "X/5";
      li.innerHTML = `<span class="lb-rank">${i + 1}</span>
        <span class="lb-name"></span><span>${result} · ${r.mode}</span>`;
      li.querySelector(".lb-name").textContent = r.name;
      listEl.appendChild(li);
    });
    statusEl.textContent = rows.length ? `${rows.length} player(s) today.` : "";
  } catch (e) {
    statusEl.textContent = "Leaderboard unavailable right now.";
  }
}

window.MCWordleLeaderboard = {
  async submit({ day, mode, won, guesses }) {
    if (day !== todayNum()) return; /* archive games are never recorded */
    let name = playerName();
    if (!name) {
      name = (prompt("You finished today's daily! Name for the leaderboard:") || "").trim().slice(0, 24);
      if (!name) return;
      localStorage.setItem("mcwordle-name", name);
      panel.querySelector("#lb-name").value = name;
    }
    try {
      await setDoc(doc(db, "scores", `${day}-${mode}-${slug(name)}`), {
        name, day, mode, won: !!won, guesses,
        ts: serverTimestamp(), expireAt: tomorrow()
      });
      statusEl.textContent = "Score posted to today's leaderboard.";
      refresh();
    } catch (e) {
      statusEl.textContent = "Couldn't post your score — check Firestore rules.";
    }
  }
};

cleanupOldDays().then(refresh);
