"use client";

import { useEffect, useMemo, useState } from "react";

const TIMES = ["11:20 AM", "3:15 PM", "7:00 PM"];
const DAY_MS = 24 * 60 * 60 * 1000;

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function prettyDate(key) {
  return new Date(`${key}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export default function Home() {
  const days = useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    return Array.from({ length: 14 }, (_, i) => new Date(today.getTime() + i * DAY_MS));
  }, []);
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date(Date.now() + DAY_MS)));
  const [name, setName] = useState("");
  const [choices, setChoices] = useState([]);
  const [votes, setVotes] = useState([]);
  const [persistent, setPersistent] = useState(true);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(localStorage.getItem("poll-name") || "");
    try { setChoices(JSON.parse(localStorage.getItem("poll-choices") || "[]")); } catch {}
    fetch("/api/results", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setVotes(data.votes || []);
        setPersistent(data.persistent !== false);
      })
      .catch(() => setStatus("Could not load results yet."));
  }, []);

  const ranking = useMemo(() => {
    const map = new Map();
    for (const vote of votes) {
      for (const choice of vote.choices || []) {
        const key = `${choice.date}|${choice.time}`;
        if (!map.has(key)) map.set(key, { ...choice, count: 0, names: [] });
        const item = map.get(key);
        item.count += 1;
        item.names.push(vote.name);
      }
    }
    return [...map.values()].sort((a, b) =>
      b.count - a.count || `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
    );
  }, [votes]);

  function toggleChoice(time) {
    const choice = { date: selectedDate, time };
    setChoices((current) => {
      const exists = current.some((c) => c.date === choice.date && c.time === choice.time);
      if (exists) return current.filter((c) => !(c.date === choice.date && c.time === choice.time));
      const daysPicked = new Set(current.map((c) => c.date));
      const timesThatDay = current.filter((c) => c.date === choice.date).length;
      if (timesThatDay >= 2) {
        setStatus("You can pick at most 2 times per day.");
        return current;
      }
      if (!daysPicked.has(choice.date) && daysPicked.size >= 3) {
        setStatus("You already picked 3 days. Remove a day first.");
        return current;
      }
      setStatus("");
      return [...current, choice];
    });
  }

  async function submitVote() {
    if (!name.trim()) return setStatus("Enter your name first.");
    const daysPicked = new Set(choices.map((c) => c.date)).size;
    if (daysPicked < 2) return setStatus("Pick options on at least 2 different days.");
    setSaving(true);
    setStatus("");
    let voterId = localStorage.getItem("poll-voter-id");
    if (!voterId) {
      voterId = crypto.randomUUID();
      localStorage.setItem("poll-voter-id", voterId);
    }
    try {
      const response = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), voterId, choices }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Vote failed.");
      localStorage.setItem("poll-name", name.trim());
      localStorage.setItem("poll-choices", JSON.stringify(choices));
      setVotes(data.votes || []);
      setPersistent(data.persistent !== false);
      setStatus("Vote saved. You can change it and vote again from this browser.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setSaving(false);
    }
  }

  const maxVotes = ranking[0]?.count || 1;

  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Star Cineplex · Bashundhara City · Hall 1 Premium</p>
        <h1>Dune: Part Three</h1>
        <p>Pick <strong>2 or 3 days</strong>. For each day, choose up to <strong>2 showtimes</strong>. The ranking updates for everyone with this link.</p>
        {!persistent && <p className="warning">Demo storage is on. Add Upstash Redis in Vercel so votes survive restarts.</p>}
      </section>

      <section className="card">
        <label className="nameLabel">
          Your name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Merlin" maxLength={40} />
        </label>

        <h2>1. Choose a date</h2>
        <div className="calendar">
          {days.map((day) => {
            const key = dateKey(day);
            const picked = choices.filter((c) => c.date === key).length;
            return (
              <button key={key} className={selectedDate === key ? "day active" : "day"} onClick={() => setSelectedDate(key)}>
                <span>{day.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                <strong>{day.getDate()}</strong>
                <small>{day.toLocaleDateString("en-GB", { month: "short" })}{picked ? ` · ${picked} picked` : ""}</small>
              </button>
            );
          })}
        </div>

        <h2>2. Choose times for {prettyDate(selectedDate)}</h2>
        <div className="times">
          {TIMES.map((time) => {
            const active = choices.some((c) => c.date === selectedDate && c.time === time);
            return (
              <button key={time} className={active ? "time active" : "time"} onClick={() => toggleChoice(time)}>
                {time}{active ? " ✓" : ""}
              </button>
            );
          })}
        </div>

        <div className="selected">
          <strong>Your picks ({new Set(choices.map((c) => c.date)).size}/3 days, {choices.length} times)</strong>
          {choices.length === 0 ? <span>Nothing picked yet.</span> : choices.map((choice) => (
            <button key={`${choice.date}-${choice.time}`} onClick={() => {
              setSelectedDate(choice.date);
              setChoices(choices.filter((c) => c !== choice));
            }}>
              {prettyDate(choice.date)} · {choice.time} ×
            </button>
          ))}
        </div>

        <button className="vote" onClick={submitVote} disabled={saving}>
          {saving ? "Saving..." : "Vote"}
        </button>
        {status && <p className="status">{status}</p>}
      </section>

      <section className="card">
        <div className="rankingHead">
          <h2>Ranking</h2>
          <span>{votes.length} {votes.length === 1 ? "person" : "people"} voted</span>
        </div>
        {ranking.length === 0 ? <p>No votes yet. Be the first.</p> : ranking.map((item, index) => (
          <div className="rank" key={`${item.date}-${item.time}`}>
            <div className="rankTop">
              <strong>#{index + 1} {prettyDate(item.date)} · {item.time}</strong>
              <span>{item.count} {item.count === 1 ? "vote" : "votes"}</span>
            </div>
            <div className="bar"><i style={{ width: `${(item.count / maxVotes) * 100}%` }} /></div>
            <small>{item.names.join(", ")}</small>
          </div>
        ))}
      </section>

      <p className="note">Showtimes are the usual Bashundhara pattern. Confirm the final date on Star Cineplex before buying tickets.</p>
    </main>
  );
}
