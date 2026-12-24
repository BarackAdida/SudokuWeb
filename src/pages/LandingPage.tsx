import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import SudokuMock from '../components/landing/SudokuMock';
import { PLAY_STORE_URL } from '../constants';

const FEATURES = [
  {
    icon: '🧩',
    title: 'Classic Sudoku',
    text: 'Four difficulties from Easy to Expert, with hints, undo, replay and a daily challenge.',
  },
  {
    icon: '🧠',
    title: 'Killer Sudoku',
    text: 'Cages, sums and pure logic — the deepest variant of the game. Four free games every day.',
  },
  {
    icon: '📅',
    title: 'Daily Challenge',
    text: 'One puzzle every day for everyone. Same grid, same difficulty, global leaderboard.',
  },
  {
    icon: '🏆',
    title: 'Rankings',
    text: 'Global and country leaderboards for Classic, Daily and Killer. See where you stand.',
  },
  {
    icon: '🎖️',
    title: 'Achievements & Ranks',
    text: 'Hundreds of achievements across 15 series and 9 rank tiers, from Initiate to Grid Sovereign.',
  },
  {
    icon: '🔥',
    title: 'Streaks & Freezes',
    text: 'Build a daily streak, protect it with freezes and recover it with tickets.',
  },
  {
    icon: '📊',
    title: 'Deep Stats',
    text: 'Score trends, difficulty breakdowns, pace analysis and think-time heatmaps for every personal best.',
  },
  {
    icon: '🤝',
    title: 'Friends & Gifts',
    text: 'Add friends, compare ranks and send coins or tickets to help them out.',
  },
];

const CLASSIC_POINTS = [
  'Easy · Medium · Hard · Expert',
  'Daily challenge with a global board',
  'Hints, undo and ghost replay',
];

const KILLER_POINTS = [
  'Cages, sums and logic grading',
  '4 free games every day',
  'Unlimited play with Pro',
];

export default function LandingPage() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [location.key, location.hash]);

  return (
    <div className="landing">
      {/* Hero */}
      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <a
              className="landing-badge"
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="landing-badge-dot" />
              Now on Google Play
            </a>

            <h1>
              Solve. <em>Compete.</em> Repeat.
            </h1>

            <p className="landing-hero-sub">
              Sudoku Stack is the modern way to play sudoku — Classic and Killer
              puzzles, a daily challenge, global leaderboards, achievements,
              streaks and deep personal statistics. Free on Android, or play
              right here in your browser.
            </p>

            <div className="landing-hero-ctas">
              <a
                className="landing-btn landing-btn--primary"
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                ▶ Get it on Google Play
              </a>
              {/* <Link className="landing-btn landing-btn--secondary" to="/signup">
                Play in your browser
              </Link> */}
            </div>

            <p className="landing-meta">
              Free to play · Classic &amp; Killer Sudoku · New daily puzzle every day
            </p>
          </div>

          <div className="landing-hero-visual">
            <div className="landing-chip landing-chip--1">
              🔥 <strong>12</strong>&nbsp;day streak
            </div>
            <div className="landing-chip landing-chip--2">
              🏆 <strong>Master II</strong>
            </div>
            <div className="landing-chip landing-chip--3">
              📅 Daily challenge live
            </div>
            <div className="landing-chip landing-chip--4">
              ⚡ <strong>2:41</strong>&nbsp;personal best
            </div>
            <SudokuMock />
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="landing-section">
        <div className="landing-section-head">
          <span className="landing-eyebrow">Features</span>
          <h2>Everything a solver could want</h2>
          <p>
            Built for daily players and puzzle obsessives alike — every game you
            finish makes the app smarter about how you play.
          </p>
        </div>

        <div className="landing-features">
          {FEATURES.map((f) => (
            <article key={f.title} className="landing-feature">
              <span className="landing-feature-icon" aria-hidden="true">
                {f.icon}
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Modes */}
      <section id="modes" className="landing-section">
        <div className="landing-section-head">
          <span className="landing-eyebrow">Game modes</span>
          <h2>Two ways to play</h2>
          <p>
            Start with a classic grid, or dive into Killer Sudoku with cages and
            sums. Both are scored, ranked and tracked the same way.
          </p>
        </div>

        <div className="landing-modes">
          <article className="landing-mode landing-mode--classic">
            <span className="landing-mode-tag">Classic</span>
            <h3>Classic Sudoku</h3>
            <p>
              The timeless 9×9 grid in four difficulties. Hints, undo, replay
              and a personal-best ghost that races your fastest solve.
            </p>
            <ul>
              {CLASSIC_POINTS.map((p) => (
                <li key={p}>
                  <span className="landing-check">✓</span>
                  {p}
                </li>
              ))}
            </ul>
          </article>

          <article className="landing-mode landing-mode--killer">
            <span className="landing-mode-tag">Killer</span>
            <h3>Killer Sudoku</h3>
            <p>
              Cages with target sums add a layer of pure logic. Four free games
              every day — Pro removes the limit.
            </p>
            <ul>
              {KILLER_POINTS.map((p) => (
                <li key={p}>
                  <span className="landing-check">✓</span>
                  {p}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      {/* Download CTA */}
      <section id="download" className="landing-section">
        <div className="landing-cta">
          <div className="landing-cta-copy">
            <img
              src="/sudokustack-icon.png"
              alt="Sudoku Stack icon"
              className="landing-cta-icon"
            />
            <div>
              <h2>Take Sudoku Stack with you</h2>
              <p>
                Download the app on Google Play and keep your streaks, rankings
                and stats in sync everywhere. Or sign in and play right here.
              </p>
            </div>
          </div>

          <div className="landing-cta-actions">
            <a
              className="landing-cta-btn"
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              ▶ Get it on Google Play
            </a>
            <Link className="landing-cta-link" to="/signup">
              or play in your browser →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}