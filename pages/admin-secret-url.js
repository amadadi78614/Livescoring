import { useEffect, useState } from "react";
import Head from "next/head";
import { supabase } from "../lib/supabaseClient";

const POINTS_CYCLE = ["0", "15", "30", "40", "Adv"];
const VENUES = ["Play 360", "Padel 24"];

export default function Admin() {
  const [matches, setMatches] = useState([]);
  const [activeVenue, setActiveVenue] = useState(VENUES[0]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    let mounted = true;

    const fetchMatches = async () => {
      const { data, error } = await supabase
        .from("matches")
        .select("*")
        .order("start_time", { ascending: true })
        .order("court", { ascending: true });
      if (!error && mounted) {
        setMatches(data || []);
        setLoading(false);
      }
    };

    fetchMatches();

    const channel = supabase
      .channel("admin-matches")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "matches" },
        (payload) => {
          setMatches((prev) =>
            prev.map((m) => (m.id === payload.new.id ? payload.new : m))
          );
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const updateMatch = async (id, fields) => {
    setSavingId(id);
    // Optimistic local update for snappy UI
    setMatches((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...fields } : m))
    );
    const { error } = await supabase
      .from("matches")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) alert(`Update failed: ${error.message}`);
    setSavingId(null);
  };

  const cyclePoints = (match, teamNum) => {
    const key = `points${teamNum}`;
    const current = match[key];
    const idx = POINTS_CYCLE.indexOf(current);
    const next = POINTS_CYCLE[(idx + 1) % POINTS_CYCLE.length];
    updateMatch(match.id, { [key]: next });
  };

  const incrementGame = (match, teamNum) => {
    const key = `games${teamNum}`;
    updateMatch(match.id, { [key]: match[key] + 1 });
  };

  const incrementSet = (match, teamNum) => {
    const key = `sets${teamNum}`;
    updateMatch(match.id, { [key]: match[key] + 1 });
  };

  const resetPoints = (match) => {
    updateMatch(match.id, { points1: "0", points2: "0" });
  };

  const resetGames = (match) => {
    updateMatch(match.id, {
      games1: 0,
      games2: 0,
      points1: "0",
      points2: "0",
    });
  };

  const venueMatches = matches.filter((m) => m.venue === activeVenue);

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-12">
      <Head>
        <title>Admin — Live Scoring</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <header className="bg-black border-b border-gray-800 px-4 py-3 text-center sticky top-0 z-10">
        <h1 className="text-lg font-extrabold uppercase tracking-wide">
          Score <span className="text-lime-400">Admin</span>
        </h1>
        <div className="flex mt-3 -mb-3 -mx-4 border-t border-gray-800">
          {VENUES.map((venue) => (
            <button
              key={venue}
              onClick={() => setActiveVenue(venue)}
              className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${
                activeVenue === venue
                  ? "text-lime-400 border-b-2 border-lime-400 bg-gray-800"
                  : "text-gray-500"
              }`}
            >
              {venue}
            </button>
          ))}
        </div>
      </header>

      <main className="px-3 py-4 max-w-md mx-auto space-y-5">
        {loading ? (
          <p className="text-center text-gray-500 py-10">Loading…</p>
        ) : (
          venueMatches.map((m) => (
            <div
              key={m.id}
              className={`bg-gray-800 rounded-2xl border ${
                savingId === m.id ? "border-lime-400" : "border-gray-700"
              } overflow-hidden`}
            >
              {/* Match header */}
              <div className="bg-black/40 px-4 py-2 flex items-center justify-between">
                <span className="text-xs font-bold text-lime-400 uppercase">
                  {m.start_time} · Court {m.court}
                </span>
                <span className="text-xs font-semibold text-gray-300">
                  Div {m.division}
                </span>
              </div>

              {/* Team 1 controls */}
              <TeamControls
                name={m.team1}
                sets={m.sets1}
                games={m.games1}
                points={m.points1}
                onPts={() => cyclePoints(m, 1)}
                onGm={() => incrementGame(m, 1)}
                onSet={() => incrementSet(m, 1)}
              />

              <div className="border-t border-gray-700" />

              {/* Team 2 controls */}
              <TeamControls
                name={m.team2}
                sets={m.sets2}
                games={m.games2}
                points={m.points2}
                onPts={() => cyclePoints(m, 2)}
                onGm={() => incrementGame(m, 2)}
                onSet={() => incrementSet(m, 2)}
              />

              {/* Reset actions */}
              <div className="px-3 pb-3 pt-1 grid grid-cols-2 gap-2">
                <button
                  onClick={() => resetPoints(m)}
                  className="py-3 rounded-xl bg-red-600/20 border border-red-500 text-red-400 text-xs font-bold uppercase tracking-wider active:bg-red-600/40"
                >
                  Reset Points
                </button>
                <button
                  onClick={() => resetGames(m)}
                  className="py-3 rounded-xl bg-orange-600/20 border border-orange-500 text-orange-400 text-xs font-bold uppercase tracking-wider active:bg-orange-600/40"
                >
                  Reset Games + Pts
                </button>
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}

function TeamControls({ name, sets, games, points, onPts, onGm, onSet }) {
  return (
    <div className="px-3 py-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-white truncate pr-2">
          {name}
        </span>
        <span className="text-base font-extrabold whitespace-nowrap">
          <span className="text-white">{sets}</span>
          <span className="text-gray-500 mx-1">·</span>
          <span className="text-gray-300">{games}</span>
          <span className="text-gray-500 mx-1">·</span>
          <span className="text-lime-400">{points}</span>
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={onPts}
          className="py-4 rounded-xl bg-lime-500 text-black text-base font-extrabold active:bg-lime-400"
        >
          Pts +
        </button>
        <button
          onClick={onGm}
          className="py-4 rounded-xl bg-gray-600 text-white text-base font-extrabold active:bg-gray-500"
        >
          Gm +1
        </button>
        <button
          onClick={onSet}
          className="py-4 rounded-xl bg-gray-700 text-white text-base font-extrabold active:bg-gray-600 border border-gray-600"
        >
          Set +1
        </button>
      </div>
    </div>
  );
}
