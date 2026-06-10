import { useEffect, useState } from "react";
import Head from "next/head";
import { supabase } from "../lib/supabaseClient";

const VENUES = ["Play 360", "Padel 24"];
const TIME_SLOTS = ["18:00", "19:15", "20:30"];

export default function Home() {
  const [matches, setMatches] = useState([]);
  const [activeVenue, setActiveVenue] = useState(VENUES[0]);
  const [loading, setLoading] = useState(true);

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
      .channel("public-matches")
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

  const venueMatches = matches.filter((m) => m.venue === activeVenue);
  const matchupTitle = venueMatches.length > 0 ? venueMatches[0].matchup : "";

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <Head>
        <title>Lowveld Padel — Live Scores</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <header className="bg-black border-b border-gray-800 px-4 py-4 text-center">
        <h1 className="text-xl font-extrabold tracking-wide uppercase">
          Lowveld Padel <span className="text-lime-400">Live</span>
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Franchise League &middot; Match Day 2
        </p>
      </header>

      {/* Venue Tabs */}
      <div className="flex sticky top-0 z-10 bg-gray-900 border-b border-gray-800">
        {VENUES.map((venue) => (
          <button
            key={venue}
            onClick={() => setActiveVenue(venue)}
            className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${
              activeVenue === venue
                ? "text-lime-400 border-b-2 border-lime-400 bg-gray-800"
                : "text-gray-500"
            }`}
          >
            {venue}
          </button>
        ))}
      </div>

      <main className="px-4 py-5 max-w-md mx-auto">
        {loading ? (
          <p className="text-center text-gray-500 py-10">Loading scores…</p>
        ) : (
          <>
            {matchupTitle && (
              <div className="text-center mb-5">
                <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-1">
                  Club Matchup
                </p>
                <h2 className="text-lg font-extrabold text-white leading-tight">
                  {matchupTitle}
                </h2>
              </div>
            )}

            {TIME_SLOTS.map((slot) => {
              const slotMatches = venueMatches
                .filter((m) => m.start_time === slot)
                .sort((a, b) => a.court - b.court);
              if (slotMatches.length === 0) return null;
              return (
                <section key={slot} className="mb-7">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-base font-extrabold text-lime-400">
                      {slot}
                    </span>
                    <div className="flex-1 border-t border-gray-700" />
                  </div>
                  <div className="space-y-4">
                    {slotMatches.map((m) => (
                      <MatchCard key={m.id} match={m} />
                    ))}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </main>

      <footer className="text-center text-[10px] text-gray-600 py-6">
        Scores update live — no refresh needed
      </footer>
    </div>
  );
}

function MatchCard({ match }) {
  const isFinal = match.status === "completed";
  const isMatchTiebreak =
    !isFinal && match.sets1 === 1 && match.sets2 === 1;
  const isSetTiebreak =
    !isFinal &&
    !isMatchTiebreak &&
    match.games1 === 6 &&
    match.games2 === 6;
  return (
    <div
      className={`bg-gray-800 rounded-2xl border overflow-hidden shadow-lg ${
        isFinal ? "border-yellow-500/60" : "border-gray-700"
      }`}
    >
      <div className="flex items-center justify-between bg-black/40 px-4 py-2">
        <span className="text-xs font-bold text-lime-400 uppercase">
          Court {match.court}
        </span>
        <span className="flex items-center gap-2">
          {isFinal && (
            <span className="text-[10px] font-extrabold text-black bg-yellow-400 rounded-full px-2 py-0.5 uppercase">
              Final
            </span>
          )}
          {(isMatchTiebreak || isSetTiebreak) && (
            <span className="text-[10px] font-extrabold text-black bg-lime-400 rounded-full px-2 py-0.5 uppercase">
              {isMatchTiebreak ? "Match TB" : "Set TB"}
            </span>
          )}
          <span className="text-xs font-semibold text-gray-300 bg-gray-700 rounded-full px-3 py-0.5">
            Division {match.division}
          </span>
        </span>
      </div>

      <div className="px-4 py-3">
        <ScoreRow
          team={match.team1}
          sets={match.sets1}
          games={match.games1}
          points={match.points1}
          isWinner={isFinal && match.winner === "team1"}
          leaguePoints={isFinal ? match.league_points1 : null}
        />
        <div className="border-t border-gray-700 my-2" />
        <ScoreRow
          team={match.team2}
          sets={match.sets2}
          games={match.games2}
          points={match.points2}
          isWinner={isFinal && match.winner === "team2"}
          leaguePoints={isFinal ? match.league_points2 : null}
        />
      </div>

      <div className="flex text-[9px] uppercase tracking-widest text-gray-500 px-4 pb-2 justify-end gap-0">
        <span className="w-10 text-center">Sets</span>
        <span className="w-10 text-center">Gms</span>
        <span className="w-12 text-center">Pts</span>
      </div>
    </div>
  );
}

function ScoreRow({ team, sets, games, points, isWinner, leaguePoints }) {
  return (
    <div className="flex items-center">
      <span
        className={`flex-1 text-sm font-semibold truncate pr-2 ${
          isWinner ? "text-yellow-400" : "text-white"
        }`}
      >
        {isWinner && "🏆 "}
        {team}
        {leaguePoints !== null && leaguePoints !== undefined && (
          <span className="ml-2 text-[10px] font-extrabold text-black bg-yellow-400 rounded-full px-2 py-0.5 align-middle">
            +{leaguePoints} PTS
          </span>
        )}
      </span>
      <span className="w-10 text-center text-lg font-extrabold text-white">
        {sets}
      </span>
      <span className="w-10 text-center text-lg font-extrabold text-gray-300">
        {games}
      </span>
      <span className="w-12 text-center text-lg font-extrabold text-lime-400">
        {points}
      </span>
    </div>
  );
}
