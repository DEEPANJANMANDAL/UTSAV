import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FestivalCharacter } from '../components/FestivalCharacters';
import { LandingIntroCanvas } from '../components/LandingIntroCanvas';
import { LandingNightCanvas } from '../components/LandingNightCanvas';
import type { CharacterId } from '../engine/characters';
import { computeCardTilt, type CardTilt } from '../engine/visualEffects';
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
  panelGradient: string;
  sectionGlow: string;
  frameAccent: string;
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
    panelGradient:
      'linear-gradient(155deg, rgba(126, 26, 56, 0.72) 0%, rgba(58, 16, 40, 0.78) 100%)',
    sectionGlow: 'rgba(136, 30, 62, 0.38)',
    frameAccent: 'rgba(243, 196, 104, 0.45)',
  },
  {
    worldId: 'durga-puja',
    characterId: 'dhaki-dada',
    title: 'Durga Puja',
    line1: 'Pass through pandal gates that open only on the dhak beat.',
    line2: 'Conclude the chapter by lighting all 108 Sandhi Puja lamps.',
    meta: '18 stages, guided by Arjun',
    ctaLabel: 'Play Durga Puja',
    panelGradient:
      'linear-gradient(155deg, rgba(124, 42, 26, 0.74) 0%, rgba(58, 20, 18, 0.8) 100%)',
    sectionGlow: 'rgba(132, 46, 28, 0.36)',
    frameAccent: 'rgba(245, 190, 92, 0.45)',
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
    panelGradient:
      'linear-gradient(155deg, rgba(20, 78, 66, 0.74) 0%, rgba(12, 44, 42, 0.82) 100%)',
    sectionGlow: 'rgba(24, 88, 74, 0.38)',
    frameAccent: 'rgba(166, 232, 212, 0.36)',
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

function Tilt3DCard({
  reducedMotion,
  className = '',
  style,
  children,
}: {
  reducedMotion: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  const [tilt, setTilt] = useState<CardTilt>(() => computeCardTilt(0, 0, 7, true));

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt(computeCardTilt(nx, ny, 6.5, false));
  };

  const reset = () => {
    if (!reducedMotion) {
      setTilt(computeCardTilt(0, 0, 6.5, true));
    }
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={reset}
      className={`relative overflow-hidden ${className}`}
      style={{
        ...style,
        transform: reducedMotion
          ? 'none'
          : `perspective(960px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
        transition: reducedMotion
          ? 'none'
          : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {!reducedMotion ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle 220px at ${tilt.glintX}% ${tilt.glintY}%, rgba(255, 244, 206, 0.16) 0%, rgba(255, 244, 206, 0) 70%)`,
          }}
        />
      ) : null}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function ParallaxPortrait({
  rootRef,
  reducedMotion,
  characterId,
  frameAccent,
  glowColor,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
  characterId: CharacterId;
  frameAccent: string;
  glowColor: string;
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
      setOffsetY(Math.round(clamped * -20));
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
        <Tilt3DCard
          reducedMotion={reducedMotion}
          className="rounded-[28px] border p-3 sm:p-4"
          style={{
            background:
              'linear-gradient(165deg, rgba(28, 22, 58, 0.72) 0%, rgba(12, 10, 28, 0.88) 100%)',
            borderColor: frameAccent,
            boxShadow: `0 28px 60px rgba(4, 3, 14, 0.65), 0 0 42px ${glowColor}, inset 0 1px 0 rgba(255, 244, 212, 0.25)`,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-2xl"
            style={{
              border: '1px solid rgba(243, 196, 104, 0.16)',
            }}
          />
          <FestivalCharacter
            characterId={characterId}
            mood="idle"
            variant="portrait"
            reducedMotion={reducedMotion}
            className="aspect-[3/4] h-[310px] w-[232px] sm:h-[372px] sm:w-[279px] lg:h-[420px] lg:w-[315px]"
          />
        </Tilt3DCard>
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
        backgroundColor: '#0A081A',
        color: '#FFF6E3',
      }}
    >
      {/* Once-per-visit skippable ~3s animated spark & diya intro */}
      {showIntro ? <LandingIntroCanvas onComplete={handleIntroComplete} /> : null}

      {/* Minimal sticky header that fades in quietly after scrolling past the title screen */}
      <header
        aria-hidden={!scrolledPastHero}
        className="fixed top-0 right-0 left-0 z-30 flex h-14 items-center justify-between border-b px-5 backdrop-blur-md transition-opacity duration-300 sm:px-8"
        style={{
          backgroundColor: 'rgba(10, 8, 26, 0.88)',
          borderColor: 'rgba(243, 196, 104, 0.28)',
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
          className="font-display text-lg font-bold tracking-[0.16em] whitespace-nowrap"
          style={{ color: '#FFF6E3' }}
        >
          Utsav
        </button>

        <nav className="hidden items-center gap-7 text-sm font-medium sm:flex">
          {WORLD_SECTIONS.map((w) => (
            <button
              key={w.worldId}
              type="button"
              onClick={() => scrollToSection(`world-${w.worldId}`)}
              className="whitespace-nowrap border-b border-transparent py-0.5 transition-colors hover:border-[#F3C468]"
              style={{ color: '#EBDCC0' }}
            >
              {w.title}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onPlay}
          className="utsav-btn-3d h-10 rounded-xl px-5 text-xs font-bold tracking-wider uppercase whitespace-nowrap"
          style={{ color: '#141028' }}
        >
          Play
        </button>
      </header>

      {/* Full-screen Title Screen Hero with layered royal night scene canvas */}
      <section
        aria-label="Utsav title screen"
        className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-6 py-16 text-center"
      >
        <div className="absolute inset-0">
          <LandingNightCanvas reducedMotion={reducedMotion} paused={showIntro} />
        </div>

        {/* Soft center legibility vignette so champagne gold & ivory title reads sharply */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 54% at 50% 46%, rgba(10, 8, 26, 0.78) 0%, rgba(14, 11, 32, 0.34) 60%, rgba(10, 8, 26, 0) 100%)',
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
          {/* Delicate filigree emblem above hero headline */}
          <div
            aria-hidden="true"
            className="mb-4 flex items-center gap-3"
            style={{ color: '#F3C468', opacity: 0.85 }}
          >
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#F3C468]" />
            <span className="text-xs tracking-[0.3em]">◆</span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#F3C468]" />
          </div>

          <h1
            className="font-display utsav-gold-foil font-bold tracking-[0.1em]"
            style={{
              fontSize: 'clamp(3.6rem, 9.5vw, 6.4rem)',
              lineHeight: 0.98,
            }}
          >
            Utsav
          </h1>

          <p
            className="font-display mt-3.5 text-sm font-semibold tracking-[0.3em] uppercase sm:text-base"
            style={{ color: '#F3C468' }}
          >
            Path of Light
          </p>

          <p
            className="mt-5 max-w-md text-base leading-relaxed sm:text-lg"
            style={{ color: '#FBF1DB', opacity: 0.92, textWrap: 'balance' }}
          >
            Guide beams of light across three timeless festivals.
          </p>

          <button
            type="button"
            data-landing-play="hero"
            onClick={onPlay}
            className={`${reducedMotion ? '' : 'utsav-btn-shine'} utsav-btn-3d mt-9 flex h-14 min-w-[216px] items-center justify-center rounded-2xl px-10 text-base font-bold tracking-[0.14em] uppercase whitespace-nowrap hover:scale-[1.02]`}
            style={{ color: '#141028' }}
          >
            Play
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('world-diwali')}
            className="mt-5 min-h-10 px-4 text-sm font-medium tracking-wider whitespace-nowrap transition-opacity hover:opacity-100"
            style={{ color: '#FBF1DB', opacity: 0.78 }}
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
            borderColor: 'rgba(243, 196, 104, 0.2)',
            background: `radial-gradient(ellipse 68% 60% at ${
              world.reversed ? '72%' : '28%'
            } 50%, ${world.sectionGlow} 0%, rgba(10, 8, 26, 0) 74%)`,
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
              frameAccent={world.frameAccent}
              glowColor={world.sectionGlow}
            />

            <ScrollReveal
              rootRef={scrollRef}
              reducedMotion={reducedMotion}
              className="flex w-full max-w-lg flex-col items-center text-center lg:w-[54%] lg:items-start lg:text-left"
            >
              <h2
                id={`heading-${world.worldId}`}
                className="font-display utsav-gold-foil font-bold tracking-[0.06em]"
                style={{
                  fontSize: 'clamp(2.25rem, 4.4vw, 3.35rem)',
                  lineHeight: 1.08,
                }}
              >
                {world.title}
              </h2>

              <Tilt3DCard
                reducedMotion={reducedMotion}
                className="mt-6 w-full rounded-2xl border px-6 py-5"
                style={{
                  background: world.panelGradient,
                  borderColor: world.frameAccent,
                  boxShadow:
                    '0 20px 44px rgba(4, 3, 14, 0.52), inset 0 1px 0 rgba(255, 245, 214, 0.22)',
                }}
              >
                <p className="text-base leading-relaxed" style={{ color: '#FFF8EB' }}>
                  {world.line1}
                </p>
                <p
                  className="mt-2.5 text-base leading-relaxed"
                  style={{ color: '#F5E8CE', opacity: 0.92 }}
                >
                  {world.line2}
                </p>
              </Tilt3DCard>

              <p
                className="mt-4 text-xs font-semibold tracking-wider uppercase"
                style={{ color: '#F3C468', opacity: 0.92 }}
              >
                {world.meta}
              </p>

              <button
                type="button"
                onClick={() => onPlayWorld(world.worldId)}
                className="utsav-btn-3d mt-7 flex h-12 min-w-[184px] items-center justify-center rounded-xl border border-[#FFE5A3]/40 px-7 text-sm font-bold tracking-wider uppercase whitespace-nowrap"
                style={{ color: '#141028' }}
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
          borderColor: 'rgba(243, 196, 104, 0.2)',
          background:
            'radial-gradient(ellipse 60% 68% at 50% 50%, rgba(243, 196, 104, 0.14) 0%, rgba(10, 8, 26, 0) 72%)',
        }}
      >
        <ScrollReveal
          rootRef={scrollRef}
          reducedMotion={reducedMotion}
          className="mx-auto flex max-w-md flex-col items-center"
        >
          <h2
            className="font-display utsav-gold-foil font-bold tracking-[0.06em]"
            style={{
              fontSize: 'clamp(1.95rem, 4vw, 2.85rem)',
              lineHeight: 1.12,
            }}
          >
            Begin the journey
          </h2>
          <button
            type="button"
            data-landing-play="footer"
            onClick={onPlay}
            className={`${reducedMotion ? '' : 'utsav-btn-shine'} utsav-btn-3d mt-8 flex h-14 min-w-[216px] items-center justify-center rounded-2xl px-10 text-base font-bold tracking-[0.14em] uppercase whitespace-nowrap hover:scale-[1.02]`}
            style={{ color: '#141028' }}
          >
            Play
          </button>
        </ScrollReveal>
      </section>

      {/* Quiet minimal footer */}
      <footer
        className="w-full border-t px-6 py-8 sm:px-8"
        style={{
          borderColor: 'rgba(243, 196, 104, 0.16)',
          backgroundColor: '#070514',
        }}
      >
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-4 text-xs sm:flex-row">
          <span
            className="font-display font-semibold tracking-[0.16em]"
            style={{ color: '#FFF6E3' }}
          >
            Utsav
          </span>

          <div className="flex items-center gap-6" style={{ color: '#EBDCC0' }}>
            {WORLD_SECTIONS.map((w) => (
              <button
                key={w.worldId}
                type="button"
                onClick={() => scrollToSection(`world-${w.worldId}`)}
                className="min-h-10 whitespace-nowrap hover:underline"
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
              className="min-h-10 whitespace-nowrap hover:underline"
            >
              Top
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
