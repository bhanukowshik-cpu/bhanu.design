/**
 * Standalone embed entry — mounts the voice orb into a host element.
 *
 * Two modes:
 *   mount(el, {ui:true})   — self-contained: orb is the tap-to-talk button with caption (legacy).
 *   mount(el, {ui:false, onState, controls}) — headless: renders ONLY the orb visual wired to the
 *     ElevenLabs conversation; reports state via onState('idle'|'connecting'|'listening'|
 *     'user-speaking'|'thinking'|'assistant-speaking'|'mic-denied'|'error') and hands the host
 *     {start, end} through the controls callback. The host renders its own CTA / tags / end-call.
 *   mountVisual(el, opts)  — decorative orb only, no conversation.
 *   mountLab(el, opts)     — standalone tuning page: one orb with the debug
 *     panel open plus a state/palette/simulate strip. The orb never remounts
 *     on a switch, so slider tweaks survive while you flip states.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { VoiceOrb, PALETTES } from './components/voice-orb';
import type { OrbParams, PaletteName, VoiceOrbState } from './components/voice-orb';
// Type-only: the conversation layer (@elevenlabs/react + LiveKit) is fetched
// on the first start() via dynamic import, never at page load.
import type { ConvoApi, ConvoSnapshot, UiState } from './conversation';

type ConvoModule = typeof import('./conversation');
let convoPromise: Promise<ConvoModule> | null = null;
function loadConversation(): Promise<ConvoModule> {
  if (!convoPromise) {
    convoPromise = import('./conversation').catch((e) => {
      convoPromise = null; // let a later start() retry the fetch
      throw e;
    });
  }
  return convoPromise;
}

interface LiveOrbProps {
  palette?: PaletteName;
  size?: number;
  ui?: boolean;
  /** false: no orb drawn, conversation only (the homepage's pixel head is the visual) */
  visual?: boolean;
  debug?: boolean;
  onState?: (state: UiState) => void;
  controls?: (api: {
    start: () => void;
    end: () => void;
    sendContext?: (text: string) => void;
    setMuted?: (muted: boolean) => void;
    /** the agent's voice spectrum while it speaks (null otherwise): drives the pixel head's mouth */
    getFrequencyData?: () => Uint8Array | null;
    /** the visitor's mic level 0..1 */
    getInputLevel?: () => number;
  }) => void;
}

const IDLE_SNAPSHOT: ConvoSnapshot = { uiState: 'idle', status: 'disconnected', micDenied: false, errorMsg: null };

/**
 * Shell: renders the orb visual right away and owns the public controls. The
 * conversation layer mounts beside it (rendering nothing) once start() has
 * loaded it, and reports its state back through onSnapshot.
 */
function LiveOrb({ palette = 'ember', size = 188, ui = true, visual = true, debug = false, onState, controls }: LiveOrbProps) {
  const [Host, setHost] = useState<ConvoModule['default'] | null>(null);
  const [snap, setSnap] = useState<ConvoSnapshot>(IDLE_SNAPSHOT);
  // start() requested; reads 'connecting' until the conversation layer
  // reports a real (non-idle) state — covers the chunk fetch + mic probe.
  const [pending, setPending] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const apiRef = useRef<ConvoApi | null>(null);
  const mutedRef = useRef(false);
  const startQueuedRef = useRef(false);
  const aliveRef = useRef(true);
  useEffect(() => { aliveRef.current = true; return () => { aliveRef.current = false; }; }, []);

  const onSnapshot = useCallback((s: ConvoSnapshot) => {
    setSnap(s);
    if (s.uiState !== 'idle') setPending(false);
  }, []);

  const register = useCallback((api: ConvoApi) => {
    apiRef.current = api;
    api.setMuted(mutedRef.current); // a setMuted() made before load
    if (startQueuedRef.current) {
      startQueuedRef.current = false;
      api.start();
    }
  }, []);

  const start = useCallback(() => {
    setLoadFailed(false);
    if (apiRef.current) { apiRef.current.start(); return; }
    startQueuedRef.current = true;
    setPending(true);
    loadConversation().then(
      (m) => { if (aliveRef.current) setHost(() => m.default); },
      () => {
        if (!aliveRef.current) return;
        startQueuedRef.current = false;
        setPending(false);
        setLoadFailed(true);
      },
    );
  }, []);

  const end = useCallback(() => {
    startQueuedRef.current = false;
    setPending(false);
    const a = apiRef.current;
    if (a) a.end();
  }, []);

  const getFrequencyData = useCallback(
    (): Uint8Array | null => apiRef.current?.getFrequencyData() ?? null,
    [],
  );

  const uiState: UiState =
    loadFailed ? 'error'
    : pending && snap.uiState === 'idle' ? 'connecting'
    : snap.uiState;

  const onStateRef = useRef(onState);
  onStateRef.current = onState;
  useEffect(() => { onStateRef.current?.(uiState); }, [uiState]);

  const controlsRef = useRef(controls);
  controlsRef.current = controls;
  useEffect(() => {
    controlsRef.current?.({
      start,
      end,
      // Lets the host whisper facts to the agent mid-call without taking a
      // turn — e.g. "the visitor just submitted their email", so the agent
      // acknowledges instead of asking again.
      sendContext: (text: string) => { apiRef.current?.sendContext(text); },
      // Host mute toggle: the mic stays open but sends silence while muted.
      // Remembered before the call so it applies once connected.
      setMuted: (m: boolean) => { mutedRef.current = !!m; apiRef.current?.setMuted(!!m); },
      getFrequencyData: () => apiRef.current?.getFrequencyData() ?? null,
      getInputLevel: () => apiRef.current?.getInputLevel() ?? 0,
    });
  }, [start, end]);

  // Orb visual: "thinking" borrows the connecting preset's faster autonomous
  // drift so processing reads as motion; everything else maps 1:1.
  const orbState: VoiceOrbState =
    uiState === 'connecting' ? 'connecting'
    : uiState === 'error' || uiState === 'mic-denied' ? 'error'
    : uiState === 'assistant-speaking' ? 'assistant-speaking'
    // the visitor's voice no longer stirs the visual — while they speak
    // the orb simply keeps its calm listening pose
    : uiState === 'user-speaking' ? 'listening'
    : uiState === 'thinking' ? 'connecting'
    : uiState === 'listening' ? 'listening'
    : 'idle';

  const orb = (
    <VoiceOrb
      state={orbState}
      getFrequencyData={getFrequencyData}
      palette={PALETTES[palette]}
      size={size}
      debug={debug}
      audioParams={{ gain: 2.6, noiseFloor: 0.02, attack: 0.05, release: 0.28 }}
    />
  );

  const convo = Host
    ? <Host initialMuted={mutedRef.current} onSnapshot={onSnapshot} register={register} />
    : null;

  if (!ui) return <>{visual ? orb : null}{convo}</>;

  /* legacy self-contained chrome (orb-as-button + caption) */
  const connected = snap.status === 'connected';
  const connecting = uiState === 'connecting';
  const micDenied = snap.micDenied;
  const errorMsg = loadFailed ? 'Connection error' : snap.errorMsg;
  const onActivate = () => {
    if (connecting) return;
    if (connected) end();
    else start();
  };
  let caption: React.ReactNode;
  if (micDenied) caption = 'Enable microphone access, then tap again';
  else if (errorMsg && !connected) caption = errorMsg + ' — tap to retry';
  else if (connecting) caption = 'Connecting…';
  else if (uiState === 'assistant-speaking') caption = 'Speaking… (tap to end)';
  else if (connected) caption = 'Listening — go ahead (tap to end)';
  else caption = 'Tap to talk';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <div
        role="button"
        tabIndex={0}
        aria-label={connected ? 'End conversation' : 'Talk to Bhanu AI'}
        onClick={onActivate}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onActivate(); }
        }}
        style={{ cursor: connecting ? 'progress' : 'pointer', lineHeight: 0, borderRadius: '50%', outline: 'none' }}
      >
        {orb}
      </div>
      <span style={{ fontSize: 12.5, letterSpacing: '0.04em', opacity: 0.7 }}>{caption}</span>
      {convo}
    </div>
  );
}

function mount(el: HTMLElement, opts: Omit<LiveOrbProps, never> = {}): Root {
  const root = createRoot(el);
  root.render(<LiveOrb {...opts} />);
  return root;
}

/** Visual-only mount — no conversation layer. */
function mountVisual(
  el: HTMLElement,
  opts: {
    palette?: PaletteName;
    size?: number;
    state?: VoiceOrbState;
    simulate?: 'user' | 'assistant' | null;
    debug?: boolean;
  } = {},
): Root & { update: (next: Partial<typeof opts>) => void } {
  const root = createRoot(el);
  let cur = { ...opts };
  const draw = () => root.render(
    <VoiceOrb
      state={cur.state ?? 'idle'}
      simulate={cur.simulate ?? null}
      palette={cur.palette ? PALETTES[cur.palette] : undefined}
      size={cur.size ?? 300}
      debug={cur.debug ?? false}
    />,
  );
  draw();
  // change state (or simulate) on the same live orb, so it moves between states
  // the way it does in a call instead of remounting
  return Object.assign(root, { update: (next: Partial<typeof opts>) => { cur = { ...cur, ...next }; draw(); } });
}

/* ── standalone tuning lab — one orb, panel open, a strip to poke it ────── */
const LAB_STATES: VoiceOrbState[] = [
  'idle', 'listening', 'user-speaking', 'assistant-speaking', 'connecting', 'error',
];

/** A named starting point: palette + a params seed. */
interface LabPreset {
  name: string;
  palette: PaletteName;
  params?: Partial<OrbParams>;
}

interface LabOrbProps {
  size?: number;
  /** Optional variation row; selecting one re-seeds the orb (fresh mount). */
  presets?: LabPreset[];
  /** Show the slider panel (default true). */
  panel?: boolean;
}

function LabOrb({ size = 320, presets, panel = true }: LabOrbProps) {
  const [preset, setPreset] = useState(0);
  const [state, setState] = useState<VoiceOrbState>('idle');
  const [palette, setPalette] = useState<PaletteName>(presets?.[0]?.palette ?? 'arctic');
  const [simulate, setSimulate] = useState<'user' | 'assistant' | null>(null);

  const pill = (active: boolean): React.CSSProperties => ({
    padding: '5px 10px', borderRadius: 999, cursor: 'pointer',
    border: '1px solid rgba(255,255,255,0.12)',
    background: active ? 'rgba(155,92,255,0.35)' : 'rgba(255,255,255,0.05)',
    color: active ? '#fff' : '#a7abbd',
    font: '11px/1 ui-monospace, SFMono-Regular, Menlo, monospace',
  });
  const row: React.CSSProperties = {
    display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
  };
  const label: React.CSSProperties = {
    font: '10px/1 ui-monospace, SFMono-Regular, Menlo, monospace', color: '#6f7386',
    textTransform: 'uppercase', letterSpacing: '0.08em', marginRight: 2,
  };

  const pickPreset = (i: number) => {
    setPreset(i);
    if (presets?.[i]) setPalette(presets[i].palette);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28 }}>
      {/* key re-mounts on variation switch so the params seed takes freshly */}
      <VoiceOrb
        key={preset}
        state={state}
        simulate={simulate}
        palette={PALETTES[palette]}
        params={presets?.[preset]?.params}
        size={size}
        debug={panel}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {presets && presets.length > 0 && (
          <div style={row}>
            <span style={label}>variation</span>
            {presets.map((p, i) => (
              <button key={p.name} style={pill(preset === i)} onClick={() => pickPreset(i)}>
                {p.name}
              </button>
            ))}
          </div>
        )}
        <div style={row}>
          <span style={label}>state</span>
          {LAB_STATES.map((s) => (
            <button key={s} style={pill(state === s)} onClick={() => setState(s)}>{s}</button>
          ))}
        </div>
        <div style={row}>
          <span style={label}>palette</span>
          {(Object.keys(PALETTES) as PaletteName[]).map((p) => (
            <button key={p} style={pill(palette === p)} onClick={() => setPalette(p)}>{p}</button>
          ))}
          <span style={{ ...label, marginLeft: 14 }}>simulate</span>
          {(['user', 'assistant'] as const).map((m) => (
            <button
              key={m}
              style={pill(simulate === m)}
              onClick={() => setSimulate((cur) => (cur === m ? null : m))}
            >{m}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function mountLab(el: HTMLElement, opts: LabOrbProps = {}): Root {
  const root = createRoot(el);
  root.render(<LabOrb size={opts.size} presets={opts.presets} panel={opts.panel} />);
  return root;
}

// preload(): fetch the voice SDK chunk ahead of the click (the page calls it on hover / touch of the Talk button)
function preload(): void { loadConversation().catch(() => {}); }
(window as unknown as { BhanuOrb: unknown }).BhanuOrb = { mount, mountVisual, mountLab, preload, PALETTES };

const target = document.getElementById('bhanu-orb');
if (target) {
  mount(target, {
    palette: (target.dataset.palette as PaletteName) || undefined,
    size: target.dataset.size ? Number(target.dataset.size) : undefined,
  });
}
