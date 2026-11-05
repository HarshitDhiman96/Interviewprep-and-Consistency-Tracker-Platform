import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Activity, X, Flame, Target, AlertTriangle, BrainCircuit, CalendarCheck, RotateCcw, Minimize2, Maximize2, Volume1, Volume2 } from 'lucide-react';
import ParticleField from './ParticleField';
import { useNavigate } from 'react-router-dom';
import apexDemoVideo from '../../../apex video.mp4';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: 'easeOut', delay },
});

export default function Hero() {
  const navigate = useNavigate();
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isDemoMinimized, setIsDemoMinimized] = useState(false);
  const [demoVolume, setDemoVolume] = useState(1);
  const demoVideoRef = useRef(null);

  useEffect(() => {
    if (!isDemoOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDemoOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDemoOpen]);

  const adjustDemoVolume = (change) => {
    const video = demoVideoRef.current;

    if (!video) {
      return;
    }

    const nextVolume = Math.min(1, Math.max(0, Number((video.volume + change).toFixed(1))));
    video.volume = nextVolume;

    if (nextVolume > 0) {
      video.muted = false;
    }

    setDemoVolume(nextVolume);
  };

  const handleNavigate = (path) => {
    setTimeout(() => {
      navigate(path);
    }, 300);
  };

  return (
    <>
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-zinc-50 dark:bg-[#0e0e0e] transition-colors duration-300">
        <div className="absolute inset-0 overflow-hidden">
          <ParticleField />
          <div
            className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none dark:hidden"
            style={{
              width: '600px',
              height: '600px',
              background: 'radial-gradient(ellipse at center, rgba(37, 99, 235, 0.08) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 rounded-full pointer-events-none"
            style={{
              width: '800px',
              height: '800px',
              background: 'radial-gradient(ellipse at center, rgba(37, 99, 235, 0.04) 0%, transparent 60%)',
              filter: 'blur(40px)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-16 pt-28 sm:px-8 sm:pt-32 xl:grid-cols-[minmax(540px,0.95fr)_minmax(0,1.05fr)] xl:gap-16 xl:px-10 xl:pt-36">
          <div className="flex flex-col items-center text-center xl:items-start xl:text-left">
          <motion.div {...fadeUp(0.1)}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8 bg-emerald-50 border border-emerald-200 dark:border-[rgba(132,173,255,0.12)] dark:bg-[var(--surface-low)]">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse bg-emerald-500 dark:bg-[var(--primary)]" />
              <span className="label-precision text-emerald-700 dark:text-[rgba(255,255,255,0.5)]">
                System Status: Operational
              </span>
            </div>
          </motion.div>

          <motion.h1
            {...fadeUp(0.2)}
            className="font-black leading-none mb-6 text-zinc-950 dark:text-white"
            style={{
              fontFamily: 'Manrope, sans-serif',
              fontSize: 'clamp(2.65rem, 4.9vw, 4rem)',
              letterSpacing: '-0.04em',
            }}
          >
            <span aria-hidden="true" className="inline-flex items-baseline tracking-[-0.04em]">
              <span className="relative inline-block text-zinc-400 dark:text-white/35">
                IN
                <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-zinc-500 dark:bg-white/60" />
              </span>
              <span className="text-[#1D4ED8] dark:text-[var(--primary)]">CONSISTENT</span>
            </span>
            <span className="sr-only">Inconsistent</span>
          </motion.h1>

          <motion.p
            {...fadeUp(0.3)}
            className="max-w-xl mb-9 leading-relaxed"
            style={{
              color: '#4B5563',
              fontFamily: 'Inter, sans-serif',
              fontSize: '1.0625rem',
            }}
          >
            Inconsistent today? APEX turns your preparation into a routine you can trust.
            <br />
            <span style={{ color: '#6B7280' }}>Show up, build momentum, and become consistent.</span>
          </motion.p>

          <motion.div {...fadeUp(0.4)} className="relative z-20 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row xl:justify-start">
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: '0px 0px 25px rgba(37,99,235,0.3)' }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleNavigate('/signup')}
              className="flex justify-center items-center gap-2 px-8 py-4 text-base w-full sm:w-auto rounded-xl font-bold bg-[#3B82F6] text-white transition-all duration-300 hover:bg-[#2563EB]"
            >
              <Activity size={16} />
              Start Your Streak
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsDemoMinimized(false);
                setIsDemoOpen(true);
              }}
              className="flex justify-center items-center gap-2 px-8 py-4 text-base w-full sm:w-auto rounded-xl font-bold transition-all duration-300 bg-zinc-100 text-zinc-900 border border-zinc-300 hover:bg-zinc-200 hover:border-zinc-400 dark:bg-white/5 dark:text-white dark:border-white/10 dark:hover:bg-white/12 dark:hover:text-white"
            >
              <Play size={15} />
              View Demo
            </motion.button>
          </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1, ease: 'easeOut', delay: 0.6 }}
            className="relative mx-auto w-full max-w-2xl xl:max-w-none"
          >
            <motion.div
              animate={{ y: [0, -12, 0], rotate: [0, 0.5, 0, -0.35, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-5 left-6 flex items-center gap-2 px-3 py-1.5 rounded-full z-10 bg-white border border-zinc-300 shadow-sm dark:shadow-none dark:bg-[var(--surface-highest)] dark:border-[rgba(132,173,255,0.15)]"
            >
              <span className="label-precision">TIME INVESTED</span>
              <span className="font-bold text-sm" style={{ color: '#2563EB', fontFamily: 'Manrope, sans-serif' }}>
                42.5 hrs
              </span>
            </motion.div>

            <motion.div
              animate={{ y: [0, -6, 0], rotate: [0, -0.35, 0, 0.25, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
              className="rounded-2xl overflow-hidden bg-white shadow-xl shadow-zinc-200/50 border border-zinc-300 dark:bg-[var(--surface-container)] dark:border-[rgba(255,255,255,0.06)]"
            >
              <div className="flex items-center justify-between px-5 py-3 bg-zinc-50 border-b border-zinc-200 dark:bg-[var(--surface-high)] dark:border-[rgba(255,255,255,0.05)]">
                <div className="flex gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: '#EF4444' }} />
                  <span className="w-3 h-3 rounded-full" style={{ background: '#F59E0B' }} />
                  <span className="w-3 h-3 rounded-full" style={{ background: '#10B981' }} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="label-precision text-zinc-700 dark:text-zinc-300">Adaptive Prep System</span>
                  <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#2563EB' }} />
                </div>
                <span className="label-precision text-emerald-600 dark:text-emerald-300">LIVE</span>
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 sm:p-6 md:grid-cols-3 md:gap-4">
                <div className="rounded-xl p-4 md:col-span-2 bg-white border border-zinc-300 shadow-sm dark:border-transparent dark:bg-[var(--surface-low)]">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/10"><BrainCircuit size={17} color="#2563EB" /></div>
                      <div><p className="text-sm font-bold text-zinc-900 dark:text-white">APEX AI Coach</p><p className="label-precision text-zinc-500">MEMORY-AWARE GUIDANCE</p></div>
                    </div>
                    <span className="label-precision rounded-full bg-emerald-50 px-2 py-1 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">ONLINE</span>
                  </div>
                  <div className="ml-auto mb-2 w-[82%] rounded-xl rounded-tr-sm bg-zinc-100 px-3 py-2 text-xs text-zinc-600 dark:bg-white/8 dark:text-zinc-300">I keep missing my revision sessions.</div>
                  <div className="w-[90%] rounded-xl rounded-tl-sm border border-blue-100 bg-blue-50 px-3 py-2 text-xs leading-relaxed text-zinc-700 dark:border-blue-400/15 dark:bg-blue-500/10 dark:text-zinc-200">You solved Arrays twice this week. Schedule a 20-minute revision tomorrow to keep your momentum.</div>
                </div>

                <div className="rounded-xl p-4 bg-white border border-zinc-300 shadow-sm dark:border-transparent dark:bg-[var(--surface-low)]">
                  <p className="label-precision mb-1 text-zinc-600 dark:text-zinc-400">CURRENT STREAK</p>
                  <p className="font-black leading-none text-orange-600" style={{ fontSize: '2.25rem', fontFamily: 'Manrope, sans-serif' }}>14</p>
                  <p className="label-precision mt-1 text-orange-600">DAYS ACTIVE</p>
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10"><div className="h-full w-[86%] rounded-full bg-blue-600" /></div>
                  <p className="mt-1 text-[10px] text-zinc-500">86% consistency</p>
                </div>

                <div className="rounded-xl p-4 md:col-span-3 bg-white border border-zinc-300 shadow-sm dark:border-transparent dark:bg-[var(--surface-low)]">
                  <div className="mb-3 flex items-center justify-between"><p className="label-precision text-zinc-700 dark:text-zinc-300">YOUR NEXT BEST MOVE</p><span className="label-precision text-blue-600">PERSONALIZED PLAN</span></div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div className="rounded-lg border border-rose-100 bg-rose-50/70 p-2.5 dark:border-rose-400/10 dark:bg-rose-500/8"><div className="mb-1 flex items-center gap-1.5"><AlertTriangle size={13} className="text-rose-500" /><span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">Weak area</span></div><p className="text-[11px] text-zinc-600 dark:text-zinc-400">Dynamic programming needs practice.</p></div>
                    <div className="rounded-lg border border-amber-100 bg-amber-50/70 p-2.5 dark:border-amber-400/10 dark:bg-amber-500/8"><div className="mb-1 flex items-center gap-1.5"><RotateCcw size={13} className="text-amber-600" /><span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">Revision queue</span></div><p className="text-[11px] text-zinc-600 dark:text-zinc-400">Revise binary search tomorrow.</p></div>
                    <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-2.5 dark:border-emerald-400/10 dark:bg-emerald-500/8"><div className="mb-1 flex items-center gap-1.5"><CalendarCheck size={13} className="text-emerald-600" /><span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">Daily log</span></div><p className="text-[11px] text-zinc-600 dark:text-zinc-400">Capture time, mood, and reflection.</p></div>
                  </div>
                </div>
              </div>
            </motion.div>

          </motion.div>
        </div>
      </section>

      <AnimatePresence>
        {isDemoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-[80] ${isDemoMinimized ? 'pointer-events-none' : 'bg-black/95 backdrop-blur-sm'}`}
          >
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: 'easeOut', layout: { duration: 0.45, ease: 'easeInOut' } }}
              className={`pointer-events-auto fixed overflow-hidden border border-white/10 bg-black shadow-2xl transition-[border-radius] duration-500 ${
                isDemoMinimized
                  ? 'bottom-4 right-4 z-[81] h-[min(70vh,300px)] w-[min(92vw,420px)] rounded-2xl'
                  : 'inset-0 z-[81] h-[100dvh] w-screen rounded-none'
              }`}
            >
              <video
                ref={demoVideoRef}
                src={apexDemoVideo}
                autoPlay
                controls
                playsInline
                onVolumeChange={(event) => {
                  const video = event.currentTarget;
                  setDemoVolume(video.muted ? 0 : video.volume);
                }}
                className="absolute inset-0 h-full w-full object-contain"
              />
              <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-b from-black/80 to-transparent px-4 py-4 text-white sm:px-7">
                <div>
                  <h3 className="text-lg font-bold sm:text-xl" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {isDemoMinimized ? 'APEX Demo' : 'APEX Product Demo'}
                  </h3>
                  {!isDemoMinimized && (
                    <p className="text-sm text-white/70">A quick walkthrough of the platform.</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={isDemoMinimized ? 'Expand video' : 'Float video'}
                    onClick={() => setIsDemoMinimized((minimized) => !minimized)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                  >
                    {isDemoMinimized ? <Maximize2 size={18} /> : <Minimize2 size={18} />}
                  </button>
                  <button
                    type="button"
                    aria-label="Close demo video"
                    onClick={() => setIsDemoOpen(false)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-red-500/80"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-8 z-10 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-8 text-white sm:px-7">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Turn volume down"
                    onClick={() => adjustDemoVolume(-0.1)}
                    disabled={demoVolume <= 0}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20 disabled:opacity-40"
                  >
                    <Volume1 size={16} />
                    <span className="sr-only">Volume down</span>
                  </button>
                  <span className="min-w-10 text-xs tabular-nums text-white/80">
                    {Math.round(demoVolume * 100)}%
                  </span>
                  <button
                    type="button"
                    aria-label="Turn volume up"
                    onClick={() => adjustDemoVolume(0.1)}
                    disabled={demoVolume >= 1}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20 disabled:opacity-40"
                  >
                    <Volume2 size={20} />
                    <span className="sr-only">Volume up</span>
                  </button>
                </div>
                <span className="text-xs text-white/60">
                  {isDemoMinimized ? 'Floating video' : 'Press Esc to close'}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
