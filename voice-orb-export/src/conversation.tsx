/**
 * Conversation layer for the embed — loaded on demand (dynamic import) the
 * first time a visitor starts a call, so @elevenlabs/react + LiveKit stay out
 * of the first-load bundle. Renders nothing: it drives the ElevenLabs session
 * and reports a snapshot of its state back to the LiveOrb shell in embed.tsx,
 * which owns the visual.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ConversationProvider, useConversation } from '@elevenlabs/react';

const AGENT_ID = 'agent_6001ky3xa8eded1r959raw2w6jth';

export type UiState =
  | 'idle' | 'connecting' | 'listening' | 'user-speaking'
  | 'thinking' | 'assistant-speaking' | 'mic-denied' | 'error';

export interface ConvoSnapshot {
  uiState: UiState;
  status: string;
  micDenied: boolean;
  errorMsg: string | null;
}

export interface ConvoApi {
  start: () => void;
  end: () => void;
  sendContext: (text: string) => void;
  setMuted: (muted: boolean) => void;
  getFrequencyData: () => Uint8Array | null;
  /** visitor's mic level 0..1 while connected (drives the pixel head's listening pose) */
  getInputLevel: () => number;
}

export interface ConversationHostProps {
  /** Mute state requested before the layer loaded (setMuted before start). */
  initialMuted: boolean;
  onSnapshot: (s: ConvoSnapshot) => void;
  /** Hands the shell the live API once the hook is ready. */
  register: (api: ConvoApi) => void;
}

function Bridge({ initialMuted, onSnapshot, register }: ConversationHostProps) {
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // when did the VISITOR last express booking intent (their transcript)
  const bookingIntentAtRef = useRef(0);

  const [micMuted, setMicMutedState] = useState(initialMuted);
  const conversation = useConversation({
    micMuted,
    onConnect: () => setErrorMsg(null),
    onError: (message: string) => setErrorMsg(message || 'Connection error'),
    // Safety net for the open_scheduler client tool: small models often
    // NARRATE the action ("let me get that scheduled") instead of calling
    // the tool. If the agent's own words ask for an email, show the field
    // anyway. showScheduler() no-ops when it's already up, so this and a
    // real tool call can both fire — whichever lands first wins.
    onMessage: ({ message, source }: { message: string; source: 'user' | 'ai' }) => {
      if (!message) return;
      const t = message.toLowerCase();
      // Remember when the VISITOR expresses booking intent — the tool
      // handler below refuses to open the field without it.
      if (source === 'user') {
        if (/\b(schedul\w*|book\w*|meeting|meet\b|calendar|(set|hop) (something |it |that )?up|call with)\b/.test(t) ||
            /\b(talk|call|chat) (to|with) (bhanu|him|the real)/.test(t)) {
          bookingIntentAtRef.current = Date.now();
        }
        return;
      }
      // The possessive is the gate: "YOUR email" means the agent is asking
      // the visitor for their address. Merely OFFERING contact info
      // ("you can email Bhanu at …") must never raise the field.
      const asksForYourEmail = /\byour e-?mail( address)?\b/.test(t);
      // \w* on the stems: a trailing \b would reject "scheduled"/"booking"
      const aboutBooking = /\b(schedul\w*|book\w*|set (that|it|this) up|calendar|meeting|call)\b/.test(t);
      const pointsAtField = /\b(below|field|box|card|type|enter|drop|pop)\b/.test(t);
      if (asksForYourEmail && (aboutBooking || pointsAtField)) {
        const bt = (window as unknown as { BhanuTalk?: { showScheduler?: () => void } }).BhanuTalk;
        bt?.showScheduler?.();
      }
    },
  });
  const {
    status,
    isSpeaking,
    startSession,
    endSession,
    sendContextualUpdate,
    getOutputByteFrequencyData,
    getInputVolume,
  } = conversation;

  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;
  const statusRef = useRef(status);
  statusRef.current = status;
  const userSpeakingRef = useRef(false);
  const thinkingRef = useRef(false);
  const lastUserEndRef = useRef(0);

  const getFrequencyData = useCallback((): Uint8Array | null => {
    if (statusRef.current !== 'connected') return null;
    try {
      // The orb reacts ONLY to the agent's own voice. The visitor's mic
      // still drives the user-speaking STATE (labels, captions) via the
      // volume loop below, but never stirs the visual.
      return isSpeakingRef.current ? getOutputByteFrequencyData() : null;
    } catch {
      return null;
    }
  }, [getOutputByteFrequencyData]);

  // Mic-level loop: derives user-speaking (hysteresis) and a "thinking" window
  // between the user finishing and the agent starting to speak.
  useEffect(() => {
    if (status !== 'connected') {
      userSpeakingRef.current = false; thinkingRef.current = false;
      setUserSpeaking(false); setThinking(false);
      return;
    }
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      let v = 0;
      try { v = getInputVolume(); } catch { v = 0; }

      if (isSpeakingRef.current) {
        if (userSpeakingRef.current) { userSpeakingRef.current = false; setUserSpeaking(false); }
        if (thinkingRef.current) { thinkingRef.current = false; setThinking(false); }
        lastUserEndRef.current = 0;
        return;
      }
      const cur = userSpeakingRef.current;
      const next = cur ? v > 0.05 : v > 0.12;
      if (next !== cur) {
        userSpeakingRef.current = next;
        setUserSpeaking(next);
        if (cur && !next) lastUserEndRef.current = performance.now();
      }
      const th = !next && lastUserEndRef.current > 0 &&
        performance.now() - lastUserEndRef.current < 7000;
      if (th !== thinkingRef.current) { thinkingRef.current = th; setThinking(th); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [status, getInputVolume]);

  const uiState: UiState =
    status === 'connecting' ? 'connecting'
    : status === 'error' || errorMsg ? 'error'
    : status === 'connected'
      ? (isSpeaking ? 'assistant-speaking'
        : userSpeaking ? 'user-speaking'
        : thinking ? 'thinking'
        : 'listening')
      : micDenied ? 'mic-denied' : 'idle';

  const onSnapshotRef = useRef(onSnapshot);
  onSnapshotRef.current = onSnapshot;
  useEffect(() => {
    onSnapshotRef.current({ uiState, status, micDenied, errorMsg });
  }, [uiState, status, micDenied, errorMsg]);

  const start = useCallback(async () => {
    setMicDenied(false);
    setErrorMsg(null);
    // Ask for the mic up front only when permission isn't granted yet (the SDK opens it again itself,
    // so a second getUserMedia on every call was pure delay).
    let granted = false;
    try { granted = (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state === 'granted'; } catch { /* Safari < 16 */ }
    if (!granted) {
      try {
        const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
        probe.getTracks().forEach((t) => t.stop());
      } catch {
        setMicDenied(true);
        return;
      }
    }
    startSession({
      agentId: AGENT_ID,
      // WebSocket, not WebRTC: over WebRTC the agent starts its first message before the browser has
      // attached the audio track, so the opening words were cut off. The WebSocket path buffers the audio.
      connectionType: 'websocket',
      // The player's analyser smooths at 0.8, so the spectrum rose and fell per phrase, not per syllable, and the
      // homepage head's mouth barely moved. Loosen it so each syllable shows.
      onConversationCreated: (c: unknown) => {
        try {
          const o = (c as { output?: { analyser?: AnalyserNode; output?: { analyser?: AnalyserNode } } }).output;
          const an = o?.analyser ?? o?.output?.analyser;
          if (an) an.smoothingTimeConstant = 0.3;
        } catch { /* keep the default */ }
      },
      // Client tools the agent can call mid-conversation. The host page
      // exposes window.BhanuTalk; the agent config must declare a client
      // tool with the same name for the model to invoke it.
      clientTools: {
        open_scheduler: () => {
          // Trigger-happy small models call tools out of context. The field
          // only rises if the visitor asked to book within the last two
          // minutes; otherwise the tool talks the agent back down.
          const fresh = Date.now() - bookingIntentAtRef.current < 120000;
          if (!fresh) {
            return 'Do NOT schedule yet — the visitor has not asked to book a meeting. ' +
              'Continue the conversation normally, and only call open_scheduler after ' +
              'they explicitly ask to schedule a call or meeting.';
          }
          const bt = (window as unknown as { BhanuTalk?: { showScheduler?: () => void } }).BhanuTalk;
          bt?.showScheduler?.();
          return 'Scheduler shown — ask the visitor to type their email in the field below the orb.';
        },
      },
    });
  }, [startSession]);

  const registerRef = useRef(register);
  registerRef.current = register;
  useEffect(() => {
    registerRef.current({
      start: () => { void start(); },
      end: () => { try { void endSession(); } catch { /* noop */ } },
      // Lets the host whisper facts to the agent mid-call without taking a
      // turn — e.g. "the visitor just submitted their email", so the agent
      // acknowledges instead of asking again.
      sendContext: (text: string) => { try { sendContextualUpdate(text); } catch { /* noop */ } },
      // Host mute toggle: the mic stays open but sends silence while muted.
      setMuted: (m: boolean) => setMicMutedState(!!m),
      getFrequencyData,
      getInputLevel: () => { if (statusRef.current !== 'connected') return 0; try { return getInputVolume(); } catch { return 0; } },
    });
  }, [start, endSession, sendContextualUpdate, getFrequencyData, getInputVolume]);

  return null;
}

export default function ConversationHost(props: ConversationHostProps) {
  return (
    <ConversationProvider>
      <Bridge {...props} />
    </ConversationProvider>
  );
}
