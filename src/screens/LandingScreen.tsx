import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FestivalCharacter } from '../components/FestivalCharacters';
import { LandingIntroCanvas } from '../components/LandingIntroCanvas';
import { LandingNightCanvas } from '../components/LandingNightCanvas';
import type { CharacterId } from '../engine/characters';
import type { WorldId } from '../styles/theme';

interface LandingScreenProps {
  reducedMotion: boolean;
  onPlay: () => void;
  onPlayWorld: (worldId: WorldId) => void;
}

const INTRO_STORAGE_KEY = 'utsav_landing_intro_seen';

interface WorldSectionConfig {
  worldId: WorldId;
  characterId: CharacterId;
  title: string;
  line1: string;
  line2: string;
  meta: string;
  ctaLabel: string;
  panelBg: string;
  sectionGlow: string;
  reversed?: boolean;
}

const WORLD_SECTIONS: readonly WorldSectionConfig[] = [
  {
    worldId: 'diwali',
    characterId: 'mira',
    title: 'Diwali',
    line1: 'Turn brass mirrors to light every diya across the rooftops.',
    line2: 'Each flame brightens the town as night warms around you.',
    meta: '18 stages, guided by Meera',
    ctaLabel: 'Play Diwali',
    panelBg: 'rgba(110, 36, 56, 0.42)',
    sectionGlow: 'rgba(110, 36, 56, 0.34)',
  },
  {
    worldId: 'durga-puja',
    characterId: 'dhaki-dada',
    title: 'Durga Puja',
    line1: 'Pass through pandal gates that open only on the dhak beat.',
    line2: 'Conclude the chapter by lighting all 108 Sandhi Puja lamps.',
    meta: '18 stages, guided by Arjun',
    ctaLabel: 'Play Durga Puja',
    panelBg: 'rgba(104, 42, 30, 0.44)',
    sectionGlow: 'rgba(104, 42, 30, 0.32)',
    reversed: true,
  },
  {
    worldId: 'christmas',
    characterId: 'pip',
    title: 'Christmas',
    line1: 'Tint beams through red and green glass to blend yellow light.',
    line2: 'Match every glowing bauble and crown the village tree star.',
    meta: '18 stages, guided by Clara',
    ctaLabel: 'Play Christmas',
    panelBg: 'rgba(31, 77, 69, 0.46)',
    sectionGlow: 'rgba(31, 77, 69, 0.34)',
  },
];

function shouldPlayIntro(reducedMotion: boolean): boolean {
  if (reducedMotion || typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
  } catch {
    // Ignore storage access errors in private browsing
  }
}

function ParallaxPortrait({
  rootRef,
  reducedMotion,
  characterId,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
  characterId: CharacterId;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setOffsetY(0);
      return;
    }
    const container = rootRef.current;
    const node = wrapperRef.current;
    if (!container || !node) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const rect = node.getBoundingClientRect();
      const viewportH = window.innerHeight || 1;
      const centerDelta = (rect.top + rect.height * 0.5 - viewportH * 0.5) / viewportH;
      const clamped = Math.max(-1, Math.min(1, centerDelta));
      setOffsetY(Math.round(clamped * -22));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    container.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      container.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [rootRef, reducedMotion]);

  return (
    <div ref={wrapperRef} className="flex w-full justify-center lg:w-[46%]">
      <div
        style={{
          transform: reducedMotion ? 'none' : `translate3d(0, ${offsetY}px, 0)`,
          willChange: reducedMotion ? 'auto' : 'transform',
        }}
      >
        <FestivalCharacter
          characterId={characterId}
          mood="idle"
          variant="portrait"
          reducedMotion={reducedMotion}
          className="aspect-[3/4] h-[340px] w-[255px] sm:h-[400px] sm:w-[300px] lg:h-[448px] lg:w-[336px]"
        />
      </div>
    </div>
  );
}

function ScrollReveal({
  rootRef,
  reducedMotion,
  children,
  className = '',
}: {
  rootRef: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () => reducedMotion || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (reducedMotion || visible || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        root: rootRef.current ?? null,
        threshold: 0.14,
      },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootRef, reducedMotion, visible]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0px)' : 'translateY(24px)',
        transition: reducedMotion
          ? 'none'
          : 'opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1), transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {children}
    </div>
  );
}

export function LandingScreen({
  reducedMotion,
  onPlay,
  onPlayWorld,
}: LandingScreenProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [showIntro, setShowIntro] = useState(() => shouldPlayIntro(reducedMotion));
  const [heroReady, setHeroReady] = useState(() => !shouldPlayIntro(reducedMotion));
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      setScrolledPastHero(el.scrollTop > (window.innerHeight || 700) * 0.62);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const handleIntroComplete = () => {
    markIntroSeen();
    setShowIntro(false);
    setHeroReady(true);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <div
      ref={scrollRef}
      data-testid="landing-page"
      className="relative z-20 h-full w-full overflow-x-hidden overflow-y-auto"
      style={{
        backgroundColor: '#14122B',
        color: '#F6EEDC',
      }}
    >
      {/* Once-per-visit skippable ~3s animated spark & diya intro */}
      {showIntro ? <LandingIntroCanvas onComplete={handleIntroComplete} /> : null}

      {/* Minimal sticky header that fades in quietly after scrolling past the title screen */}
      <header
        aria-hidden={!scrolledPastHero}
        className="fixed top-0 right-0 left-0 z-30 flex h-14 items-center justify-between border-b px-5 transition-opacity duration-300 sm:px-8"
        style={{
          backgroundColor: 'rgba(20, 18, 43, 0.92)',
          borderColor: 'rgba(227, 178, 91, 0.25)',
          opacity: scrolledPastHero ? 1 : 0,
          pointerEvents: scrolledPastHero ? 'auto' : 'none',
        }}
      >
        <button
          type="button"
          onClick={() =>
            scrollRef.current?.scrollTo({
              top: 0,
              behavior: reducedMotion ? 'auto' : 'smooth',
            })
          }
          className="font-display text-lg font-bold tracking-[0.14em] whitespace-nowrap"
          style={{ color: '#F6EEDC' }}
        >
          Utsav
        </button>

        <nav className="hidden items-center gap-7 text-sm font-medium sm:flex">
          {WORLD_SECTIONS.map((w) => (
            <button
              key={w.worldId}
              type="button"
              onClick={() => scrollToSection(`world-${w.worldId}`)}
              className="whitespace-nowrap border-b border-transparent py-0.5 transition-colors hover:border-[#E3B25B]"
              style={{ color: '#E8D9BC' }}
            >
              {w.title}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onPlay}
          className="h-9 rounded-xl px-4 text-xs font-bold tracking-wider whitespace-nowrap transition-transform active:scale-95"
          style={{
            backgroundColor: '#E3B25B',
            color: '#14122B',
          }}
        >
          Play
        </button>
      </header>

      {/* Full-screen Title Screen Hero with layered night scene canvas */}
      <section
        aria-label="Utsav title screen"
        className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-6 py-16 text-center"
      >
        <div className="absolute inset-0">
          <LandingNightCanvas reducedMotion={reducedMotion} paused={showIntro} />
        </div>

        {/* Soft center legibility scrim so ivory/gold title reads sharply over sky lanterns */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 54% at 50% 46%, rgba(16, 14, 34, 0.72) 0%, rgba(20, 18, 43, 0.25) 60%, rgba(20, 18, 43, 0) 100%)',
          }}
        />

        <div
          className="relative z-10 mx-auto flex max-w-xl flex-col items-center"
          style={{
            opacity: heroReady ? 1 : 0,
            transform: heroReady ? 'translateY(0px)' : 'translateY(14px)',
            transition: reducedMotion
              ? 'none'
              : 'opacity 0.75s cubic-bezier(0.16, 1, 0.3, 1), transform 0.75s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <h1
            className="font-display font-bold tracking-[0.09em]"
            style={{
              fontSize: 'clamp(3.35rem, 9vw, 6rem)',
              lineHeight: 1,
              color: '#F6EEDC',
              textShadow: '0 8px 34px rgba(10, 8, 22, 0.65)',
            }}
          >
            Utsav
          </h1>

          <p
            className="font-display mt-3 text-base font-semibold tracking-[0.26em] uppercase sm:text-lg"
            style={{ color: '#E3B25B' }}
          >
            Path of Light
          </p>

          <p
            className="mt-5 max-w-md text-base leading-relaxed sm:text-lg"
            style={{ color: '#F6EEDC', opacity: 0.9, textWrap: 'balance' }}
          >
            Guide beams of light across three timeless festivals.
          </p>

          <button
            type="button"
            data-landing-play="hero"
            onClick={onPlay}
            className={`${reducedMotion ? '' : 'utsav-btn-shine'} mt-9 flex h-14 min-w-[208px] items-center justify-center rounded-2xl px-10 text-base font-bold tracking-[0.1em] whitespace-nowrap transition-transform hover:scale-[1.02] active:scale-95`}
            style={{
              backgroundColor: '#E3B25B',
              color: '#14122B',
              boxShadow: '0 10px 30px rgba(227, 178, 91, 0.28)',
            }}
          >
            Play
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('world-diwali')}
            className="mt-5 text-sm font-medium tracking-wide whitespace-nowrap transition-opacity hover:opacity-100"
            style={{ color: '#F6EEDC', opacity: 0.72 }}
          >
            Explore worlds
          </button>
        </div>
      </section>

      {/* World & Character Showcase Sections */}
      {WORLD_SECTIONS.map((world) => (
        <section
          key={world.worldId}
          id={`world-${world.worldId}`}
          data-landing-section={world.worldId}
          aria-labelledby={`heading-${world.worldId}`}
          className="relative w-full border-t px-6 py-24 sm:px-8 sm:py-28 lg:py-32"
          style={{
            borderColor: 'rgba(227, 178, 91, 0.16)',
            background: `radial-gradient(ellipse 65% 58% at ${
              world.reversed ? '72%' : '28%'
            } 50%, ${world.sectionGlow} 0%, rgba(20, 18, 43, 0) 74%)`,
          }}
        >
          <div
            className={`mx-auto flex w-full max-w-5xl flex-col items-center gap-12 lg:gap-16 ${
              world.reversed ? 'lg:flex-row-reverse' : 'lg:flex-row'
            }`}
          >
            <ParallaxPortrait
              rootRef={scrollRef}
              reducedMotion={reducedMotion}
              characterId={world.characterId}
            />

            <ScrollReveal
              rootRef={scrollRef}
              reducedMotion={reducedMotion}
              className="flex w-full max-w-lg flex-col items-center text-center lg:w-[54%] lg:items-start lg:text-left"
            >
              <h2
                id={`heading-${world.worldId}`}
                className="font-display font-bold tracking-[0.06em]"
                style={{
                  fontSize: 'clamp(2.2rem, 4.2vw, 3.25rem)',
                  lineHeight: 1.08,
                  color: '#F6EEDC',
                }}
              >
                {world.title}
              </h2>

              <div
                className="mt-6 w-full rounded-2xl border px-6 py-5"
                style={{
                  backgroundColor: world.panelBg,
                  borderColor: 'rgba(227, 178, 91, 0.42)',
                }}
              >
                <p
                  className="text-base leading-relaxed"
                  style={{ color: '#F6EEDC' }}
                >
                  {world.line1}
                </p>
                <p
                  className="mt-2 text-base leading-relaxed"
                  style={{ color: '#F6EEDC', opacity: 0.9 }}
                >
                  {world.line2}
                </p>
              </div>

              <p
                className="mt-4 text-xs font-medium tracking-wide"
                style={{ color: '#E3B25B', opacity: 0.9 }}
              >
                {world.meta}
              </p>

              <button
                type="button"
                onClick={() => onPlayWorld(world.worldId)}
                className="mt-7 flex h-12 min-w-[172px] items-center justify-center rounded-xl border px-7 text-sm font-bold tracking-wide whitespace-nowrap transition-transform active:scale-95"
                style={{
                  backgroundColor: '#E3B25B',
                  borderColor: '#E3B25B',
                  color: '#14122B',
                }}
              >
                {world.ctaLabel}
              </button>
            </ScrollReveal>
          </div>
        </section>
      ))}

      {/* Final calm Play CTA */}
      <section
        aria-label="Start playing"
        className="w-full border-t px-6 py-24 text-center sm:px-8"
        style={{
          borderColor: 'rgba(227, 178, 91, 0.16)',
          background:
            'radial-gradient(ellipse 60% 68% at 50% 50%, rgba(227, 178, 91, 0.12) 0%, rgba(20, 18, 43, 0) 72%)',
        }}
      >
        <ScrollReveal
          rootRef={scrollRef}
          reducedMotion={reducedMotion}
          className="mx-auto flex max-w-md flex-col items-center"
        >
          <h2
            className="font-display font-bold tracking-[0.06em]"
            style={{
              fontSize: 'clamp(1.9rem, 3.8vw, 2.75rem)',
              lineHeight: 1.12,
              color: '#F6EEDC',
            }}
          >
            Begin the journey
          </h2>
          <button
            type="button"
            data-landing-play="footer"
            onClick={onPlay}
            className={`${reducedMotion ? '' : 'utsav-btn-shine'} mt-8 flex h-14 min-w-[208px] items-center justify-center rounded-2xl px-10 text-base font-bold tracking-[0.1em] whitespace-nowrap transition-transform hover:scale-[1.02] active:scale-95`}
            style={{
              backgroundColor: '#E3B25B',
              color: '#14122B',
              boxShadow: '0 10px 30px rgba(227, 178, 91, 0.24)',
            }}
          >
            Play
          </button>
        </ScrollReveal>
      </section>

      {/* Quiet minimal footer */}
      <footer
        className="w-full border-t px-6 py-8 sm:px-8"
        style={{
          borderColor: 'rgba(227, 178, 91, 0.14)',
          backgroundColor: '#0F0D20',
        }}
      >
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-4 text-xs sm:flex-row">
          <span
            className="font-display font-semibold tracking-[0.14em]"
            style={{ color: '#F6EEDC' }}
          >
            Utsav
          </span>

          <div className="flex items-center gap-6" style={{ color: '#E8D9BC' }}>
            {WORLD_SECTIONS.map((w) => (
              <button
                key={w.worldId}
                type="button"
                onClick={() => scrollToSection(`world-${w.worldId}`)}
                className="whitespace-nowrap hover:underline"
              >
                {w.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                scrollRef.current?.scrollTo({
                  top: 0,
                  behavior: reducedMotion ? 'auto' : 'smooth',
                })
              }
              className="whitespace-nowrap hover:underline"
            >
              Top
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
