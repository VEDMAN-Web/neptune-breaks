'use client';
import { useEffect, useRef, useState } from 'react';
import type { DailyCall, DailyEventObjectTrack } from '@daily-co/daily-js';

type Pass = { ok: boolean; enabled?: boolean; waiting?: boolean; url?: string; token?: string; host?: boolean; message?: string };

async function getPass(showId: string): Promise<Pass> {
  return fetch(`/api/video/${showId}`).then((r) => r.json()).catch(() => ({ ok: false }));
}

/** Viewer video: joins the show's Daily room to watch and listen. Calls onPlaying(true) once the host's picture arrives. */
export function WatchVideo({ showId, live, onPlaying, onSetUp }: { showId: string; live: boolean; onPlaying: (on: boolean) => void; onSetUp: (on: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [muted, setMuted] = useState(true);
  const [hasSound, setHasSound] = useState(false);
  useEffect(() => {
    if (!live) return;
    let call: DailyCall | null = null;
    let gone = false;
    (async () => {
      const pass = await getPass(showId);
      if (!gone) onSetUp(!!pass.ok && !!pass.enabled);
      if (gone || !pass.ok || !pass.enabled || pass.waiting || !pass.url) return;
      const Daily = (await import('@daily-co/daily-js')).default;
      call = Daily.createCallObject({ subscribeToTracksAutomatically: true });
      call.on('track-started', (e: DailyEventObjectTrack) => {
        if (e.participant?.local || !e.track) return;
        if (e.track.kind === 'video' && video.current) { video.current.srcObject = new MediaStream([e.track]); onPlaying(true); }
        if (e.track.kind === 'audio' && audio.current) { audio.current.srcObject = new MediaStream([e.track]); setHasSound(true); }
      });
      call.on('track-stopped', (e: DailyEventObjectTrack) => { if (!e.participant?.local && e.track?.kind === 'video') onPlaying(false); });
      await call.join({ url: pass.url, token: pass.token });
    })().catch((e) => console.warn('video', e));
    return () => { gone = true; onPlaying(false); setHasSound(false); void call?.leave().then(() => call?.destroy()); };
  }, [showId, live, onPlaying, onSetUp]);
  return (
    <>
      <video ref={video} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />
      <audio ref={audio} autoPlay muted={muted} />
      <button onClick={() => { setMuted(false); void audio.current?.play(); }} className={`absolute bottom-3 right-3 z-10 rounded-full bg-card/90 px-3 py-1.5 text-xs font-bold ${muted && hasSound ? '' : 'hidden'}`}>🔊 Tap for sound</button>
    </>
  );
}

/** Host camera: joins as the owner and sends camera and mic to everyone watching. */
export function HostCamera({ showId }: { showId: string }) {
  const preview = useRef<HTMLVideoElement>(null);
  const callRef = useRef<DailyCall | null>(null);
  const [state, setState] = useState<'off' | 'starting' | 'on' | 'unavailable' | 'error'>('off');
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  useEffect(() => () => { void callRef.current?.leave().then(() => callRef.current?.destroy()); }, []);

  async function start() {
    setState('starting');
    const pass = await getPass(showId);
    if (!pass.ok || !pass.enabled) return setState(pass.enabled === false ? 'unavailable' : 'error');
    const Daily = (await import('@daily-co/daily-js')).default;
    const call = Daily.createCallObject({ subscribeToTracksAutomatically: false });
    callRef.current = call;
    call.on('track-started', (e: DailyEventObjectTrack) => { if (e.participant?.local && e.track?.kind === 'video' && preview.current) preview.current.srcObject = new MediaStream([e.track]); });
    try {
      await call.join({ url: pass.url!, token: pass.token!, startVideoOff: false, startAudioOff: false });
      setState('on');
    } catch { setState('error'); }
  }
  async function stop() { await callRef.current?.leave(); callRef.current?.destroy(); callRef.current = null; setState('off'); }

  return (
    <section className="glass flex flex-col gap-3 rounded-[22px] p-4">
      <h2 className="text-lg font-bold">Camera</h2>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#060A18]">
        <video ref={preview} autoPlay playsInline muted className="h-full w-full object-cover" />
        {state !== 'on' && <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-white/80">{{ off: 'Camera is off', starting: 'Starting…', unavailable: 'Video is not set up yet. Add the Daily.co key to turn it on.', error: 'Could not start the camera. Check browser permissions and try again.', on: '' }[state]}</p>}
        {state === 'on' && <span className="pulse-dot absolute left-3 top-3 rounded-full bg-live px-2.5 py-0.5 text-xs font-bold text-white">ON AIR</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {state === 'on' ? (
          <>
            <button className="btn btn-ghost h-10 px-4 text-sm" onClick={() => { void callRef.current?.setLocalVideo(!cam); setCam(!cam); }}>{cam ? 'Camera off' : 'Camera on'}</button>
            <button className="btn btn-ghost h-10 px-4 text-sm" onClick={() => { void callRef.current?.setLocalAudio(!mic); setMic(!mic); }}>{mic ? 'Mute mic' : 'Unmute mic'}</button>
            <button className="btn h-10 bg-lose px-4 text-sm text-white" onClick={() => void stop()}>Stop camera</button>
          </>
        ) : <button className="btn btn-dark h-10 px-4 text-sm" disabled={state === 'starting'} onClick={() => void start()}>Start camera</button>}
      </div>
    </section>
  );
}
