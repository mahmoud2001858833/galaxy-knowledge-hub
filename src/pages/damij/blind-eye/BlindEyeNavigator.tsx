import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Volume2, Mic, Activity, Languages, Camera, FileText, RefreshCw, Power, Eye, EyeOff, Radar, X, Navigation } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import HudOverlay, { type DetectedPoint } from './HudOverlay';
import { refreshVoices, setActiveLang, enqueueSpeech, cancelAllSpeech, vibrate, isEcho, isSpeaking, enableNaturalVoice, prefetchSpeech } from './speechQueue';
import { BlindEyeLangProvider, useBlindEyeLang } from './BlindEyeLangContext';
import { BE_STRINGS, BE_BCP47, defaultSuggestions, type BELang } from './i18n';
import { parseCommand, commandAllowed, detectSwitchLang } from './voiceCommands';
import { extractGoToText, parseDestinationLoose } from './navigation/destinationParser';
import { geocodePlace, haversine, bearing, relativeDirectionAr, formatDistanceAr, type LatLng } from './navigation/geo';
import { getPlace, savePlace, listPlaces, extractSaveAsName, canonicalizePlaceName, getEmergencyPhone } from './navigation/savedPlaces';
import { recognizeImage } from './navigation/ocr';
import { FALL_SECONDS, fallAnswer, startFallDetection } from './navigation/fallDetection';
import { fetchRoute, makeNavState, advanceStep, firstInstruction, type TurnByTurnState } from './navigation/turnByTurn';
import { ensureDetector, detectFromVideo, labelToArabic, summarizeScene, resetDetector } from './localDetector';
import { isOnline, onConnectivityChange } from './offlineMode';
import { hapticForDirection, haptics } from './haptics';
import BlindEyeEmergencyButton from './BlindEyeEmergencyButton';
import FallAlert from './FallAlert';
import { keepScreenOn } from './wakeLock';
import { getLocalPrefs } from './userPrefs';
import { HeadingTracker, StepDetector, requestSensorPermissions, angleDiff } from './spatial/sensors';
import { DROPS,
  WorldMap, cameraFov, summaryText, describeObject, kindFromText, kindWord, stepsText, directionText, objectsToward,
  type Instruction, type Kind, type MapObject, type CapturePose,
} from './spatial/worldMap';
import { aiToObservations, cocoDistance, cocoToObservations } from './spatial/perception';
import { Beacon, chirp, unlockAudio } from './spatial/beacon';
import MiniMap from './spatial/MiniMap';
import { Guide, GUIDE_PHRASES, type GuideUpdate } from './spatial/guide';
import { COMMON_PHRASES, HAZARD_PHRASES, LIVE_PHRASES, SAFETY_PHRASES, aheadName, aheadSteps, doorText } from './spatial/phrases';
import { DROP_FAR, DROP_NEAR, dropWarning, frameText, groundWarning, hazardRange, safetyText, sideToTry } from './spatial/safety';
import { FrameWatch, checkVideoFrame } from './spatial/frameCheck';
import { SceneWatch, greyFromVideo, shouldLook } from './spatial/sceneWatch';
import { GroundWatch, MIN_PITCH } from './spatial/ground';
import { groundWatchSupported, isGroundWatchOn, openGroundDetector, type GroundDetector } from './groundDetector';

/*
 * عين الأعمى — how it works
 * 1. Scan: the user turns in a circle; a frame is taken every ~40° of compass heading and the AI
 *    lists the objects in it with distances. Each object is placed on a virtual map (metres, north-up).
 * 2. Walk: steps (accelerometer) and heading (compass) move the user on the map; the on-device
 *    detector (~4 fps) and a slower AI pass, asked for as soon as the view changes (spatial/sceneWatch.ts), keep refining it, so guidance is computed instantly from
 *    the map instead of waiting seconds for the cloud.
 * 3. Guide: "خذني إلى الباب" picks the object on the map; the user hears turn/forward instructions with
 *    step counts, warnings for obstacles on the way, and an audio beacon panned toward the target.
 *
 * Safety rule (spatial/safety.ts): it reports what it recognised and says when it cannot see; it never
 * says that the way is clear. Stairs and steps are recognised online, and on the phone itself when the
 * user turned on the floor check (spatial/ground.ts); losing the network, the AI, a detector or the
 * light is always spoken.
 */

type Phase = 'idle' | 'starting' | 'scanning' | 'guiding' | 'stopped';

type ScanState = {
  accumulated: number;
  lastHeading: number | null;
  lastShotHeading: number | null;
  shots: number;
  quarters: number;
  manual: boolean;
  startedAt: number;
  timer: number | null;
};

const SCAN_DEG = 340;
/** A look while walking lists only the nearest things: a shorter answer comes back sooner. */
const LIVE_OBJECTS = 6;

const IS_IOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);

// natural voice (Gemini TTS); the queue falls back to the phone's voice when it is slow or down
const FN_URL = `${import.meta.env.VITE_SUPABASE_URL || 'https://esifpjjehdnpkhyilctv.supabase.co'}/functions/v1/blind-eye-voice`;
const FN_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
const fetchVoice = async (text: string, lang: string): Promise<ArrayBuffer | null> => {
  const { data } = await supabase.auth.getSession();
  const r = await fetch(FN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: FN_KEY, Authorization: `Bearer ${data.session?.access_token ?? FN_KEY}` },
    body: JSON.stringify({ text, lang }),
  });
  if (!r.ok || !(r.headers.get('content-type') || '').startsWith('audio/')) return null;
  return r.arrayBuffer();
};


/** Resolve with `fallback` if the promise takes longer than `ms` (phone prompts can stay unanswered). */
const withTimeout = <T,>(p: Promise<T>, ms: number, fallback: T): Promise<T> =>
  Promise.race([p, new Promise<T>((res) => window.setTimeout(() => res(fallback), ms))]);

const BlindEyeNavigatorInner: React.FC = () => {
  const { lang, setLang, toggle } = useBlindEyeLang();
  const langRef = useRef<BELang>(lang);
  useEffect(() => { langRef.current = lang; setActiveLang(lang); }, [lang]);
  const t = BE_STRINGS[lang];
  const ar = lang === 'ar';
  const L = (arText: string, enText: string) => (langRef.current === 'ar' ? arText : enText);
  const say = (text: string, priority: 'critical' | 'directional' | 'descriptive' = 'directional', onEnd?: () => void) =>
    enqueueSpeech({ text, priority, lang: langRef.current, onEnd });

  const videoRef = useRef<HTMLVideoElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<any>(null);

  // ---- spatial engine ----
  const mapRef = useRef(new WorldMap());
  const trackerRef = useRef<HeadingTracker | null>(null);
  const stepsRef = useRef<StepDetector | null>(null);
  const beaconRef = useRef(new Beacon());
  const targetIdRef = useRef<number | null>(null);
  const targetMetaRef = useRef<{ label: string; kind: Kind } | null>(null);
  const pendingRef = useRef<{ query: string; kind: Kind | null; name: string } | null>(null);
  const cloudInflightRef = useRef(0);
  const cloudCooldownRef = useRef(0);
  const sceneRef = useRef(new SceneWatch());
  const looksRef = useRef<number[]>([]);
  const lookSeqRef = useRef({ sent: 0, shown: 0 });
  const lastCloudRef = useRef<{ t: number; x: number; y: number; heading: number }>({ t: 0, x: 0, y: 0, heading: 0 });
  const detectBusyRef = useRef(false);
  const detectorReadyRef = useRef(false);
  const detectNextRef = useRef(0);
  const lastInstrRef = useRef<{ key: string; t: number; text: string }>({ key: '', t: 0, text: '' });
  const guideRef = useRef<Guide | null>(null);
  const quietUntilRef = useRef(0);
  const warnedRef = useRef<Map<string, number>>(new Map());
  const scanRef = useRef<ScanState | null>(null);
  const awaitingDestinationRef = useRef(false);
  const lastSpokenRef = useRef('');
  const placeChangeRef = useRef<{ place: string; count: number }>({ place: '', count: 0 });
  const lastStepAtRef = useRef(0);
  // live narration state
  const pointRef = useRef<{ h: number; since: number; saidAt: number; saidHeading: number | null; saidLabel: string }>({ h: 0, since: 0, saidAt: 0, saidHeading: null, saidLabel: '' });
  const sideSaidRef = useRef<Map<number, number>>(new Map());
  const lastUserActRef = useRef(Date.now());
  const idleHintRef = useRef(false);
  const scanSaidRef = useRef<{ t: number; names: Set<string> }>({ t: 0, names: new Set() });
  const walking = () => Date.now() - lastStepAtRef.current < 3000;
  const prefsRef = useRef(getLocalPrefs());
  /** Extra narration, left out for users who chose the least detail. Warnings never go through here. */
  const narrate = (text: string) => { if (prefsRef.current.detail_level !== 'minimal') enqueueSpeech({ text, priority: 'descriptive', live: true, lang: langRef.current }); };
  // what the app cannot do right now (each change is spoken: silence must never sound like "all clear")
  const cloudFailsRef = useRef(0);
  const cloudDownRef = useRef(false);
  const detectorMissingSaidRef = useRef(false);
  const detectFailsRef = useRef(0);
  const groundOnRef = useRef(false);
  const groundDropRef = useRef<{ dist: number; at: number } | null>(null);
  const frameWatchRef = useRef(new FrameWatch());
  const blindFrameRef = useRef(false);
  const holdUntilRef = useRef(0);
  const introRef = useRef(false);
  const fallRef = useRef(false);

  // geo navigation (outdoors)
  const targetGeoRef = useRef<{ name: string; dest: LatLng } | null>(null);
  const geoWatchRef = useRef<number | null>(null);
  const userPosRef = useRef<LatLng | null>(null);
  const userHeadingRef = useRef<number | null>(null);
  const lastNavSpeakRef = useRef(0);
  const turnByTurnRef = useRef<TurnByTurnState | null>(null);

  const chatHistoryRef = useRef<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const onlineRef = useRef<boolean>(isOnline());

  const [phase, setPhase] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const setPhaseBoth = (p: Phase) => { phaseRef.current = p; setPhase(p); };
  const [online, setOnline] = useState<boolean>(isOnline());
  const [mapVersion, setMapVersion] = useState(0);
  const [bigMap, setBigMap] = useState(false);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [searching, setSearching] = useState<string | null>(null);
  const [instr, setInstr] = useState<Instruction | null>(null);
  const [scanPct, setScanPct] = useState(0);
  const [busy, setBusy] = useState<null | 'describe' | 'read' | 'identify'>(null);
  const [lastAnnounced, setLastAnnounced] = useState('');
  const [listening, setListening] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [points, setPoints] = useState<DetectedPoint[]>([]);
  const [eyesOff, setEyesOff] = useState(false);
  const [sensorNote, setSensorNote] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [detectorOn, setDetectorOn] = useState(false);
  const [fall, setFall] = useState<{ stage: 'asking' | 'calling'; left: number } | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(defaultSuggestions[lang]);

  useEffect(() => { setSuggestions(defaultSuggestions[lang]); }, [lang]);

  /** Open the microphone for one phrase (a short tone instead of speech, so it doesn't hear itself). */
  const listenOnce = () => {
    vibrate(40);
    chirp.listen();
    try { recRef.current?.start(); setListening(true); } catch { /* already listening */ }
  };

  const speakTracked = (text: string, priority: 'critical' | 'directional' | 'descriptive' = 'directional') => {
    lastSpokenRef.current = text;
    say(text, priority);
  };

  // ------------------------------------------------------------------ camera & frames
  const captureFrame = useCallback((width: number, quality: number): string | null => {
    const v = videoRef.current;
    const c = captureCanvasRef.current;
    if (!v || !c || v.readyState < 2 || !v.videoWidth) return null;
    const h = Math.round((v.videoHeight / v.videoWidth) * width);
    c.width = width; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(v, 0, 0, width, h);
    return c.toDataURL('image/jpeg', quality);
  }, []);

  const currentPose = useCallback((): CapturePose => {
    const v = videoRef.current;
    const fov = cameraFov(v?.videoWidth ?? 0, v?.videoHeight ?? 0);
    return mapRef.current.pose(fov.hfov, fov.vfov, trackerRef.current?.pitchDown ?? null);
  }, []);

  const bump = () => setMapVersion((n) => (n + 1) % 1_000_000);

  // ------------------------------------------------------------------ targets
  const clearTarget = useCallback(() => {
    targetIdRef.current = null;
    pendingRef.current = null;
    setTargetId(null);
    setSearching(null);
    setInstr(null);
    beaconRef.current.stop();
    guideRef.current = null;
    lastInstrRef.current = { key: '', t: 0, text: '' };
  }, []);

  const lockTarget = useCallback((m: MapObject, announce: boolean) => {
    targetIdRef.current = m.id;
    targetMetaRef.current = { label: m.label, kind: m.kind };
    lastUserActRef.current = Date.now();
    pendingRef.current = null;
    setTargetId(m.id);
    setSearching(null);
    lastInstrRef.current = { key: '', t: 0, text: '' };
    const guide = new Guide(m, langRef.current === 'ar' ? 'ar' : 'en');
    guideRef.current = guide;
    const intro = guide.intro(mapRef.current);
    if (announce) {
      chirp.found();
      vibrate([60, 40, 60]);
      cancelAllSpeech();
      // one item per sentence: the fixed ones are already prepared in the voice
      intro.forEach((t) => enqueueSpeech({ text: t, priority: 'critical', lang: langRef.current }));
      lastSpokenRef.current = intro.join(' ');
    }
  }, []);

  /** "الباب" / "الكرسي الأحمر" -> object on the map, or search for it while the user turns. */
  const goToLocal = useCallback((query: string): boolean => {
    const map = mapRef.current;
    const kind = kindFromText(query);
    const found = map.find(query, kind);
    if (found) { lockTarget(found, true); return true; }
    if (!kind) return false;
    targetIdRef.current = null;
    setTargetId(null);
    const name = kindWord(kind, langRef.current);
    pendingRef.current = { query, kind, name };
    setSearching(name);
    lastCloudRef.current.t = 0; // look right away
    speakTracked(L(`لم أجد ${name} بعد. استدر ببطء وسأخبرك فور أن أراه.`, `I haven't found ${name} yet. Turn slowly and I'll tell you as soon as I see it.`), 'critical');
    return true;
  }, [lockTarget]);

  // ------------------------------------------------------------------ cloud mapping
  /** The AI is what recognises stairs and doors: say so when it stops answering, and when it is back. */
  const cloudFailed = useCallback((why: 'busy' | 'limit' | 'error') => {
    cloudFailsRef.current += 1;
    if (why !== 'error') {
      // the daily limit does not come back in a few seconds
      cloudCooldownRef.current = Date.now() + (why === 'limit' ? 10 * 60_000 : 6000);
      setErrMsg(why === 'limit' ? safetyText('dailyLimit', langRef.current) : BE_STRINGS[langRef.current].rateLimit);
    }
    if (cloudDownRef.current || !onlineRef.current || (why !== 'limit' && cloudFailsRef.current < 2)) return;
    cloudDownRef.current = true;
    haptics.alert();
    say(safetyText(why === 'limit' ? 'dailyLimit' : 'cloudDown', langRef.current), 'critical');
  }, []);
  const cloudWorked = useCallback(() => {
    cloudFailsRef.current = 0;
    setErrMsg(null);
    if (!cloudDownRef.current) return;
    cloudDownRef.current = false;
    say(safetyText('cloudBack', langRef.current), 'directional');
  }, []);

  const cloudMap = useCallback(async (reason: 'scan' | 'walk' | 'search') => {
    if (!onlineRef.current || Date.now() < cloudCooldownRef.current) return;
    // a full turn is about 9 pictures: none may be dropped while earlier ones are still being answered
    if (cloudInflightRef.current >= (reason === 'scan' ? 9 : 3)) return;
    // 448px / q0.6 was too blurry to tell a door from a wardrobe
    const img = captureFrame(640, 0.72);
    if (!img) return;
    const pose = currentPose();
    const map = mapRef.current;
    lastCloudRef.current = { t: Date.now(), x: pose.x, y: pose.y, heading: pose.heading };
    looksRef.current = [...looksRef.current.filter((t) => Date.now() - t < 10_000), Date.now()];
    const stoodStill = !walking() && sceneRef.current.changed;
    sceneRef.current.sent();
    const seq = ++lookSeqRef.current.sent;
    cloudInflightRef.current += 1;
    try {
      // an answer that takes longer than this describes a place the user has already left
      const reply = await withTimeout(
        supabase.functions.invoke('blind-eye-vision', {
          body: { image: img, mode: 'map', lang: langRef.current, ...(reason === 'scan' ? {} : { max: LIVE_OBJECTS }) },
        }),
        12_000,
        null,
      );
      if (!reply || reply.error) {
        const res = (reply?.error as { context?: Response } | null)?.context;
        const code = res?.status === 429 ? (await res.json().catch(() => null))?.code : null;
        cloudFailed(code === 'daily_limit' || res?.status === 402 ? 'limit' : res?.status === 429 ? 'busy' : 'error');
        return;
      }
      cloudWorked();
      const data = reply.data;
      const { obs, place } = aiToObservations(data, pose, langRef.current);
      // a list cut at its limit, or an older picture answered late, says nothing about what it leaves out
      const latest = seq > lookSeqRef.current.shown;
      if (latest) lookSeqRef.current.shown = seq;
      const full = reason === 'scan' || (latest && obs.length !== LIVE_OBJECTS);
      const still = stoodStill && !walking() && Math.abs(angleDiff(map.heading, pose.heading)) < 8;
      const added = map.observe(pose, latest || reason === 'scan' ? obs : obs.map((o) => ({ ...o, open: undefined })), full, still);
      const door = map.doorChange;
      // the names are recorded while the user is still turning towards them
      if (prefsRef.current.detail_level !== 'minimal') {
        prefetchSpeech(added.filter((m) => m.kind !== 'other').slice(0, 4).map((m) => aheadName(m.label, langRef.current)), langRef.current);
      }
      if (place) {
        if (!map.place) map.place = place;
        else if (place !== map.place && reason === 'walk') {
          // a different room reported twice in a row while walking = the user went somewhere new
          const pc = placeChangeRef.current;
          pc.count = pc.place === place ? pc.count + 1 : 1;
          pc.place = place;
          if (pc.count >= 2) {
            pc.count = 0;
            map.place = place;
            say(L(`يبدو أنك دخلت إلى ${place}. قل امسح لأتعرف على المكان الجديد.`, `Looks like you entered ${place}. Say scan to map it.`), 'directional');
          }
        }
      }
      bump();
      if (reason === 'scan' && scanRef.current) {
        // live feedback while turning: name what was just recognised
        const ss = scanSaidRef.current;
        const fresh = added
          .filter((m) => !['other', 'wall', 'rug'].includes(m.kind) && !ss.names.has(m.label))
          .map((m) => m.label)
          .slice(0, 2);
        if (fresh.length && Date.now() - ss.t > 1800) {
          fresh.forEach((n) => ss.names.add(n));
          ss.t = Date.now();
          narrate(L(`أرى ${fresh.join(' و')}`, `I see ${fresh.join(' and ')}`));
        }
      } else if (phaseRef.current === 'guiding' && door && Math.abs(map.rel(door).rel) < 40 && map.rel(door).dist < 5) {
        // someone opened or closed it: said also on the way to a target, it may be that very door
        enqueueSpeech({ text: doorText(!!door.open, langRef.current), priority: 'directional', live: true, lang: langRef.current });
      } else if (phaseRef.current === 'guiding' && !targetIdRef.current) {
        // something new appeared while walking: doors/stairs anywhere, anything else when it is ahead
        const key = added.find((m) => ['door', 'doorway', 'stairs', 'step', 'elevator'].includes(m.kind))
          ?? added.find((m) => m.kind !== 'other' && Math.abs(map.rel(m).rel) < 35 && map.rel(m).dist < 3.5);
        if (key) {
          const r = map.rel(key);
          const lg = langRef.current;
          const front = Math.abs(r.rel) <= 20;
          // straight ahead: the prepared words, and the pointing narration need not repeat them
          if (front) pointRef.current = { ...pointRef.current, saidAt: Date.now(), saidHeading: map.heading, saidLabel: key.label };
          enqueueSpeech({
            text: front ? `${aheadName(key.label, lg)} ${aheadSteps(r.dist, lg)}`
              : L(`${key.label} ${directionText(r.rel, 'ar')}، على بعد ${stepsText(r.dist, 'ar')}`, `${key.label} ${directionText(r.rel, 'en')}, ${stepsText(r.dist, 'en')} away`),
            priority: 'descriptive', live: true, lang: lg,
          });
        }
      }
      // the thing we were looking for showed up
      const p = pendingRef.current;
      if (p) {
        const m = map.find(p.query, p.kind);
        if (m) lockTarget(m, true);
      }
    } catch (e) {
      console.warn('map tick failed', e);
      cloudFailed('error');
    } finally {
      cloudInflightRef.current = Math.max(0, cloudInflightRef.current - 1);
    }
  }, [captureFrame, currentPose, lockTarget, cloudFailed, cloudWorked]);

  // ------------------------------------------------------------------ scan (learn the room)
  const finishScan = useCallback(async () => {
    const s = scanRef.current;
    if (!s) return;
    if (s.timer) window.clearInterval(s.timer);
    scanRef.current = null;
    setScanPct(1);
    if (s.manual) mapRef.current.heading = 0; // full circle: facing the start again
    // give the last frames a moment to come back
    const until = Date.now() + 6000;
    while (cloudInflightRef.current > 0 && Date.now() < until) await new Promise((r) => setTimeout(r, 250));
    if (phaseRef.current !== 'scanning') return;
    setPhaseBoth('guiding');
    bump();
    const map = mapRef.current;
    const lg = langRef.current;
    const seen = map.highlights(6);
    // stairs are described, but never offered as an example of where to go
    const top = seen.filter((m) => !DROPS.includes(m.kind)).slice(0, 3).map((m) => m.label);
    awaitingDestinationRef.current = true;
    if (seen.length) {
      if (top.length) setSuggestions(top.map((n) => (lg === 'ar' ? `خذني إلى ${n}` : `Take me to ${n}`)));
      const example = top.length ? L(` مثلاً: ${top.slice(0, 2).join(' أو ')}.`, ` For example: ${top.slice(0, 2).join(' or ')}.`) : '';
      const text = `${L('انتهى المسح.', 'Scan complete.')} ${summaryText(map, lg)} ${L('إلى أين تريد أن تذهب؟', 'Where would you like to go?')}${example}`;
      lastSpokenRef.current = text;
      lastUserActRef.current = Date.now();
      idleHintRef.current = false;
      pointRef.current.saidHeading = mapRef.current.heading; // don't narrate the direction we already described
      enqueueSpeech({ text, priority: 'critical', lang: lg, onEnd: () => listenOnce() });
    } else {
      speakTracked(L('انتهى المسح لكن لم أتعرف على أشياء واضحة. تأكد من الإضاءة وأن الكاميرا غير مغطاة، ثم قل امسح مرة أخرى.', "Scan done but I couldn't recognise anything. Check the light and that the camera isn't covered, then say scan again."), 'critical');
    }
  }, []);

  const startScan = useCallback(() => {
    if (!streamRef.current) return;
    const old = scanRef.current;
    if (old?.timer) window.clearInterval(old.timer);
    clearTarget();
    mapRef.current.reset();
    bump();
    setScanPct(0);
    setPhaseBoth('scanning');
    awaitingDestinationRef.current = false;
    const tracker = trackerRef.current;
    const manual = !tracker || tracker.source === 'none';
    const s: ScanState = { accumulated: 0, lastHeading: null, lastShotHeading: null, shots: 0, quarters: 0, manual, startedAt: Date.now(), timer: null };
    scanRef.current = s;
    cancelAllSpeech();
    if (introRef.current) {
      introRef.current = false;
      say(L('مرحباً، أنا عين الأعمى.', 'Hello, this is Blind Eye.'), 'critical');
      say(safetyText('cane', langRef.current), 'critical');
    }
    if (!manual) {
      setSensorNote(null);
      say(L('سأتعرف على المكان من حولك. أمسك الهاتف أمام صدرك والكاميرا للأمام، واستدر حول نفسك ببطء دورة كاملة. ستسمع نقرة مع كل لقطة.',
        "Let me learn the room. Hold the phone at chest height, camera forward, and turn slowly in a full circle. You'll hear a click with each picture."), 'critical');
      cloudMap('scan');
      chirp.shot();
      s.lastShotHeading = mapRef.current.heading;
      s.shots = 1;
      // safety: finish even if the user stops turning
      s.timer = window.setInterval(() => {
        if (scanRef.current !== s) return;
        if (Date.now() - s.startedAt > 45000) finishScan();
      }, 1000);
    } else {
      // no compass/gyro (desktop, permission denied): 8 timed pictures, 45° apart
      setSensorNote(L('لا تتوفر بوصلة على هذا الجهاز: المسح بالتوقيت، والاتجاهات تقريبية.', 'No compass on this device: timed scan, directions are approximate.'));
      say(L('سأتعرف على المكان. سألتقط ثماني صور. بعد كل نقرة استدر قليلاً إلى اليمين، ثُمن دورة.',
        "Let me learn the room. I'll take eight pictures. After each click, turn a little to the right, an eighth of a circle."), 'critical');
      const shoot = () => {
        if (scanRef.current !== s) return;
        mapRef.current.heading = s.shots * 45;
        chirp.shot();
        cloudMap('scan');
        s.shots += 1;
        setScanPct(s.shots / 8);
        if (s.shots >= 8) { finishScan(); return; }
        say(L('استدر قليلاً إلى اليمين', 'Turn a little to the right'), 'descriptive');
      };
      window.setTimeout(() => {
        if (scanRef.current !== s) return;
        shoot();
        s.timer = window.setInterval(shoot, 2600);
      }, 3500);
    }
  }, [cloudMap, finishScan, clearTarget]);

  // ------------------------------------------------------------------ start / stop
  const stopAll = useCallback(() => {
    const s = scanRef.current;
    if (s?.timer) window.clearInterval(s.timer);
    scanRef.current = null;
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    trackerRef.current?.stop();
    trackerRef.current = null;
    stepsRef.current?.stop();
    stepsRef.current = null;
    beaconRef.current.stop();
    targetIdRef.current = null;
    pendingRef.current = null;
    setTargetId(null);
    setSearching(null);
    setInstr(null);
    if (geoWatchRef.current != null) {
      try { navigator.geolocation.clearWatch(geoWatchRef.current); } catch { /* ignore */ }
      geoWatchRef.current = null;
    }
    targetGeoRef.current = null;
    turnByTurnRef.current = null;
    fallRef.current = false;
    setFall(null);
    cancelAllSpeech();
    try { recRef.current?.stop(); } catch { /* ignore */ }
    setListening(false);
    if (phaseRef.current !== 'idle') say(BE_STRINGS[langRef.current].stopping, 'critical');
    setPhaseBoth('stopped');
  }, []);

  const active = () => phaseRef.current === 'guiding' || phaseRef.current === 'scanning';

  /** Load the on-device detector; if it is slow or fails, say that quick warnings are off, and retry. */
  const loadDetector = useCallback(() => {
    if (detectorReadyRef.current || !active()) return;
    const missing = () => {
      if (detectorReadyRef.current || detectorMissingSaidRef.current || !active()) return;
      detectorMissingSaidRef.current = true;
      say(safetyText('noDetector', langRef.current), 'critical');
    };
    const slow = window.setTimeout(missing, 25_000);
    ensureDetector().then(() => {
      detectorReadyRef.current = true;
      setDetectorOn(true);
      if (detectorMissingSaidRef.current && active()) say(safetyText('detectorBack', langRef.current), 'directional');
      detectorMissingSaidRef.current = false;
    }).catch(() => {
      missing();
      window.setTimeout(loadDetector, 20_000);
    }).finally(() => window.clearTimeout(slow));
  }, []);

  /** Must run inside a tap: iOS only grants motion/compass, sound and speech from a user gesture. */
  const begin = useCallback(() => {
    if (phaseRef.current === 'starting') return;
    setStartError(null);
    setPhaseBoth('starting');
    prefsRef.current = getLocalPrefs();
    introRef.current = true;
    cloudFailsRef.current = 0;
    cloudDownRef.current = false;
    frameWatchRef.current = new FrameWatch();
    try { unlockAudio(); } catch { /* no audio */ }
    // audio is allowed now: load the prepared sentences in her voice (stored once on the server)
    const plg = langRef.current === 'ar' ? 'ar' : 'en';
    prefetchSpeech([...SAFETY_PHRASES[plg], ...HAZARD_PHRASES[plg], ...LIVE_PHRASES[plg], ...COMMON_PHRASES[plg], ...GUIDE_PHRASES(plg)], langRef.current);
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch { /* no speech */ }
    // both prompts must be requested now, inside the tap; never wait on them for long
    const perm = withTimeout(requestSensorPermissions().catch(() => false), 4000, false);
    (async () => {
      let stream: MediaStream | null = null;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera-api');
        const ask = (c: MediaStreamConstraints) => withTimeout(navigator.mediaDevices.getUserMedia(c), 20000, null);
        try {
          stream = await ask({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        } catch (e) {
          if ((e as Error)?.name === 'NotAllowedError') throw e;
          stream = await ask({ video: true, audio: false }); // some phones reject the size hints
        }
        if (!stream) throw new Error('timeout');
      } catch (e) {
        console.error(e);
        const name = (e as Error)?.name;
        const msg = name === 'NotAllowedError'
          ? L('لم يُسمح باستخدام الكاميرا. اسمح بها من إعدادات المتصفح ثم اضغط مرة أخرى.', 'Camera permission was denied. Allow it in the browser settings, then tap again.')
          : (e as Error)?.message === 'no-camera-api'
            ? L('هذا المتصفح لا يسمح بالكاميرا (غالباً متصفح داخل تطبيق). افتح الرابط في Chrome أو Safari.', "This browser doesn't allow the camera (often an in-app browser). Open the link in Chrome or Safari.")
          : (e as Error)?.message === 'timeout'
            ? L('الكاميرا لم تستجب. أغلق التطبيقات التي تستخدم الكاميرا ثم اضغط مرة أخرى.', 'The camera did not respond. Close other apps using it, then tap again.')
            : L('تعذّر فتح الكاميرا على هذا الجهاز. اضغط للمحاولة مرة أخرى.', 'Could not open the camera. Tap to try again.');
        setStartError(msg);
        say(msg, 'critical');
        setPhaseBoth('stopped');
        return;
      }
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await withTimeout(v.play().then(() => true).catch(() => false), 3000, false);
      }
      await perm;
      const tracker = new HeadingTracker();
      tracker.onChange((h) => {
        // during a timed (no-compass) scan the heading is set by the scan itself
        if (scanRef.current?.manual) return;
        mapRef.current.heading = h;
        userHeadingRef.current = h;
        onHeadingRef.current(h);
      });
      tracker.start();
      trackerRef.current = tracker;
      const steps = new StepDetector(() => { lastStepAtRef.current = Date.now(); mapRef.current.step(); bump(); });
      steps.start();
      stepsRef.current = steps;
      if (!IS_IOS) { try { recRef.current?.start(); setListening(true); } catch { /* already running */ } }
      setPhaseBoth('guiding');
      // the on-device detector is heavy to load: start it only once everything else runs
      window.setTimeout(loadDetector, 2500);
      // wait (up to 3 s) for the first compass/gyro reading, then learn the room
      const t0 = Date.now();
      const waitSensors = window.setInterval(() => {
        if (tracker.source !== 'none' || Date.now() - t0 > 3000) {
          window.clearInterval(waitSensors);
          if (trackerRef.current === tracker) startScan();
        }
      }, 150);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startScan, loadDetector]);

  // heading changes drive the scan: one picture every ~40° of turning
  const onHeadingRef = useRef<(h: number) => void>(() => {});
  onHeadingRef.current = (h: number) => {
    const s = scanRef.current;
    if (!s || s.manual) return;
    if (s.lastHeading != null) s.accumulated += Math.abs(angleDiff(h, s.lastHeading));
    s.lastHeading = h;
    const pct = Math.min(1, s.accumulated / SCAN_DEG);
    setScanPct(pct);
    if (s.lastShotHeading == null || Math.abs(angleDiff(h, s.lastShotHeading)) >= 40) {
      s.lastShotHeading = h;
      s.shots += 1;
      chirp.shot();
      cloudMap('scan');
    }
    const q = Math.floor(pct * 4);
    if (q > s.quarters && q < 4) {
      s.quarters = q;
      say(q === 2 ? L('نصف الدورة، استمر', 'Halfway, keep turning') : L('استمر بالدوران', 'Keep turning'), 'descriptive');
    }
    if (s.accumulated >= SCAN_DEG) finishScan();
  };

  // ------------------------------------------------------------------ on-device detector (fast layer)
  useEffect(() => {
    if (phase !== 'guiding' && phase !== 'scanning') return;
    const id = window.setInterval(async () => {
      const v = videoRef.current;
      if (!v || !v.videoWidth || detectBusyRef.current || !detectorReadyRef.current || Date.now() < detectNextRef.current) return;
      detectBusyRef.current = true;
      const tStart = performance.now();
      try {
        const pose = currentPose();
        const objs = await detectFromVideo(v, 8);
        const map = mapRef.current;
        map.observe(pose, cocoToObservations(objs, pose, langRef.current), false);
        setPoints(objs.slice(0, 6).map((o) => ({
          x: o.x + o.w / 2, y: o.y + o.h / 2, w: o.w, h: o.h,
          label: langRef.current === 'ar' ? labelToArabic(o.label) : o.label,
          hazard: o.w * o.h > 0.18 && o.y + o.h / 2 > 0.5 ? 'high' : 'medium',
          proximity: Math.round(Math.min(100, o.w * o.h * 200)),
          source: 'local' as const,
        })));
        // something close right in front: warn now, don't wait for the map
        // (about 1.3 m while walking, 0.7 m when standing; vehicles and fast walkers earlier)
        let hz: (typeof objs)[number] | null = null;
        let hzDist = Infinity;
        for (const o of objs) {
          const cx = o.x + o.w / 2;
          if (o.score < 0.5 || cx < 0.25 || cx > 0.75 || o.label === 'tv' || o.label === 'laptop') continue;
          const d = cocoDistance(o, pose);
          if (d != null && d < hzDist && d < hazardRange(o.label, walking(), prefsRef.current.walking_speed)) { hz = o; hzDist = d; }
        }
        if (hz && phaseRef.current === 'guiding' && !fallRef.current) {
          const k = `hz:${hz.label}`;
          const last = warnedRef.current.get(k) ?? 0;
          if (Date.now() - last > 3500) {
            warnedRef.current.set(k, Date.now());
            const side = sideToTry(hz, objs, (o) => cocoDistance(o, pose));
            chirp.warn(hz.x + hz.w / 2 < 0.5 ? -0.6 : 0.6);
            haptics.stop();
            const hp = HAZARD_PHRASES[langRef.current === 'ar' ? 'ar' : 'en'];
            enqueueSpeech({ text: hp[0], priority: 'critical', urgent: true, lang: langRef.current });
            enqueueSpeech({ text: side === 'right' ? hp[1] : side === 'left' ? hp[2] : hp[3], priority: 'critical', lang: langRef.current });
          }
        }
        detectFailsRef.current = 0;
      } catch (e) {
        // it stopped answering: say so (silence must not sound like "all clear") and start a new one
        detectFailsRef.current += 1;
        if (detectFailsRef.current >= 3 && detectorReadyRef.current) {
          console.warn('detector stopped', e);
          detectFailsRef.current = 0;
          detectorReadyRef.current = false;
          detectorMissingSaidRef.current = true;
          setDetectorOn(false);
          setPoints([]);
          resetDetector();
          say(safetyText('noDetector', langRef.current), 'critical');
          window.setTimeout(loadDetector, 20_000);
        }
      } finally {
        detectBusyRef.current = false;
        // slow phone: leave the main thread free (pause about twice as long as the detection took)
        detectNextRef.current = Date.now() + Math.min(1500, (performance.now() - tStart) * 2);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [phase, currentPose, loadDetector]);

  // ------------------------------------------------------------------ the floor ahead (on the phone, optional)
  const groundWanted = phase === 'guiding' || phase === 'scanning';
  useEffect(() => {
    if (!groundWanted || !isGroundWatchOn()) return;
    let detector: GroundDetector | null = null;
    let stopped = false;
    let busy = false;
    let nextAt = 0;
    let fails = 0;
    let offSaid = false;
    let levelSince = 0;
    let retry = 0;
    const watch = new GroundWatch();
    const warned = warnedRef.current;
    const since = (prefix: string) => {
      let t = 0;
      warned.forEach((at, k) => { if (k.startsWith(prefix)) t = Math.max(t, at); });
      return Date.now() - t;
    };
    const lost = () => {
      detector?.close();
      detector = null;
      groundOnRef.current = false;
      groundDropRef.current = null;
      watch.reset();
      if (stopped) return;
      if (!offSaid) { offSaid = true; say(safetyText('groundOff', langRef.current), 'critical'); }
      retry = window.setTimeout(open, 30_000);
    };
    const open = async () => {
      if (stopped) return;
      if (!(await groundWatchSupported())) {
        if (!stopped && !offSaid) { offSaid = true; say(safetyText('groundOff', langRef.current), 'critical'); }
        return;
      }
      try {
        const d = await openGroundDetector();
        if (stopped) { d.close(); return; }
        detector = d;
        fails = 0;
        offSaid = false;
        groundOnRef.current = true;
        say(safetyText('groundOn', langRef.current), 'directional');
      } catch (e) {
        console.warn('ground detector', e);
        lost();
      }
    };
    /** Speak a warning about the floor, unless the same thing was said a moment ago. */
    const warn = (key: string, text: string, repeatMs: number, urgent: boolean) => {
      if (since(key) < repeatMs) return;
      warned.set(key, Date.now());
      holdUntilRef.current = Date.now() + 4500;
      chirp.warn(0);
      if (urgent) haptics.stop(); else haptics.alert();
      lastSpokenRef.current = text;
      enqueueSpeech({ text, priority: 'critical', urgent, lang: langRef.current });
    };
    const tick = async () => {
      const v = videoRef.current;
      const d = detector;
      if (!d || busy || !v || !v.videoWidth || document.hidden || phaseRef.current !== 'guiding' || fallRef.current || Date.now() < nextAt) return;
      busy = true;
      const t0 = performance.now();
      try {
        const pose = currentPose();
        const reading = await d.read(v, pose);
        fails = 0;
        if (stopped || detector !== d || phaseRef.current !== 'guiding' || fallRef.current) return;
        const lg = langRef.current;
        // held too level to see the floor: say how to hold it, but not over and over
        const level = pose.pitchDown != null && pose.pitchDown < MIN_PITCH && walking();
        if (!level) levelSince = 0;
        else if (!levelSince) levelSince = Date.now();
        else if (Date.now() - levelSince > 8000 && since('gaim') > 120_000) {
          warned.set('gaim', Date.now());
          say(safetyText('aimDown', lg), 'directional');
        }
        // a dark or covered picture has its own notice
        const ahead = watch.push(blindFrameRef.current ? { state: 'aim' } : reading);
        if (ahead.drop != null) {
          const near = ahead.drop < DROP_NEAR;
          groundDropRef.current = { dist: ahead.drop, at: Date.now() };
          // the map may have named the same stairs just now
          if ((walking() || ahead.drop < 1.2) && since('drop:') > 5000) {
            warn(near ? 'gdrop:near' : 'gdrop:far', groundWarning('drop', ahead.drop, lg), walking() ? (near ? 5000 : 12_000) : 20_000, true);
          }
          return;
        }
        groundDropRef.current = null;
        if (!walking()) return;
        const named = Math.min(since('hz:'), since('blk:'), since('drop:'), since('gdrop:'));
        if (named < 4000) return;
        if (ahead.lost) { warn('glost', safetyText('floorLost', lg), 15_000, true); return; }
        const range = hazardRange('', true, prefsRef.current.walking_speed);
        if (ahead.obstacle != null && ahead.obstacle < range) warn('gobst', groundWarning('obstacle', ahead.obstacle, lg), 7000, false);
        else if (ahead.end != null && ahead.end < range) warn('gend', groundWarning('end', ahead.end, lg), 9000, false);
      } catch (e) {
        if (stopped || detector !== d) return;
        fails += 1;
        if (fails >= 3) { console.warn('ground detector stopped', e); lost(); }
      } finally {
        busy = false;
        // at most about three pictures a second, fewer on a slow phone: it must not heat up or drain
        nextAt = Date.now() + Math.max(250, Math.min(1500, (performance.now() - t0) * 2));
      }
    };
    // after the camera, the room scan pictures and the object detector have started
    const first = window.setTimeout(open, 6000);
    const id = window.setInterval(() => void tick(), 100);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearTimeout(retry);
      window.clearInterval(id);
      detector?.close();
      groundOnRef.current = false;
      groundDropRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groundWanted, currentPose]);

  // ------------------------------------------------------------------ AI map refresh while walking
  useEffect(() => {
    if (phase !== 'guiding') return;
    const id = window.setInterval(() => {
      const v = videoRef.current;
      if (!v || document.hidden) return;
      const map = mapRef.current;
      const last = lastCloudRef.current;
      const scene = sceneRef.current;
      const grey = greyFromVideo(v);
      if (grey) scene.push(grey);
      const now = Date.now();
      const searching = !!pendingRef.current;
      if (shouldLook({
        since: now - last.t,
        changed: scene.changed,
        steady: scene.steady,
        moved: Math.hypot(map.x - last.x, map.y - last.y),
        turned: Math.abs(angleDiff(map.heading, last.heading)),
        recent: looksRef.current.filter((t) => now - t < 10_000).length,
        searching,
        doubt: map.doorDoubtful,
      })) cloudMap(searching ? 'search' : 'walk');
    }, 200);
    return () => window.clearInterval(id);
  }, [phase, cloudMap]);

  // ------------------------------------------------------------------ guidance (instant, from the map)
  useEffect(() => {
    if (phase !== 'guiding') return;
    const id = window.setInterval(() => {
      const map = mapRef.current;
      const lg = langRef.current;
      const tid = targetIdRef.current;
      bump();
      if (fallRef.current) return;
      // stairs or a step ahead come before everything else, also on the way to another target
      const drop = map.drops(DROP_FAR).find((d) => d.m.id !== tid);
      if (drop && !scanRef.current && (walking() || drop.dist < DROP_NEAR)) {
        const near = drop.dist < DROP_NEAR;
        const k = `drop:${drop.m.id}:${near ? 'near' : 'far'}`;
        const last = warnedRef.current.get(k);
        // standing still next to it: once is enough
        if (last == null || (walking() && Date.now() - last > (near ? 5000 : 12_000))) {
          warnedRef.current.set(k, Date.now());
          holdUntilRef.current = Date.now() + 4500;
          chirp.warn(0);
          haptics.stop();
          const text = dropWarning(drop.m, drop.dist, lg);
          lastSpokenRef.current = text;
          enqueueSpeech({ text, priority: 'critical', urgent: true, lang: lg });
          return;
        }
      }
      // at the edge of stairs nothing may say "walk forward"; guidance goes on once they face elsewhere
      if (drop && drop.dist < DROP_NEAR && !scanRef.current) {
        const r = map.rel(drop.m);
        setInstr({ key: 'blocked', text: dropWarning(drop.m, drop.dist, lg), dist: r.dist, rel: r.rel, arrived: false });
        beaconRef.current.stop();
        return;
      }
      const ground = groundDropRef.current;
      if (ground && Date.now() - ground.at < 1500 && ground.dist < DROP_NEAR && !scanRef.current) {
        setInstr({ key: 'blocked', text: groundWarning('drop', ground.dist, lg), dist: ground.dist, rel: 0, arrived: false });
        beaconRef.current.stop();
        return;
      }
      if (tid == null) setInstr(null); // the warning goes once they face elsewhere
      if (Date.now() < holdUntilRef.current) return;
      if (tid != null) {
        const target = map.objects.find((o) => o.id === tid);
        if (!target) {
          // the map dropped it (it moved, or the sighting was wrong): look for it again
          const meta = targetMetaRef.current;
          clearTarget();
          if (meta) {
            pendingRef.current = { query: meta.label, kind: meta.kind, name: meta.label };
            setSearching(meta.label);
            lastCloudRef.current.t = 0;
            say(L(`فقدت ${meta.label}. استدر ببطء لأجده من جديد.`, `I lost ${meta.label}. Turn slowly so I can find it again.`), 'critical');
          }
          return;
        }
        const guide = guideRef.current ?? (guideRef.current = new Guide(target, lg === 'ar' ? 'ar' : 'en'));
        const u: GuideUpdate = guide.tick(map);
        const w = guide.where(map);
        beaconRef.current.update(w.rel, w.dist);
        setInstr({
          key: u.arrived ? 'arrived' : u.urgent ? 'blocked' : w.facing ? 'forward' : w.rel > 0 ? 'turn-right' : 'turn-left',
          text: u.display, dist: w.dist, rel: w.rel, arrived: !!u.arrived,
        });
        if (u.say.length) {
          lastSpokenRef.current = u.say.join(' ');
          if (u.arrived && u.urgent) { chirp.warn(0); haptics.stop(); }
          else if (u.arrived) { chirp.arrived(); vibrate([120, 60, 120, 60, 200]); }
          else if (u.urgent) haptics.stop();
          else if (!w.facing) hapticForDirection(w.rel > 0 ? 'right' : 'left');
          u.say.forEach((t, i) => enqueueSpeech({ text: t, priority: 'critical', urgent: !!u.urgent && i === 0, lang: lg }));
          if (u.arrived) { quietUntilRef.current = Date.now() + 6000; clearTarget(); setInstr({ key: 'arrived', text: u.display, dist: 0, rel: 0, arrived: true }); }
        }
        return;
      }
      if (pendingRef.current || scanRef.current || Date.now() < quietUntilRef.current) return;
      // free walking: warn about mapped obstacles straight ahead
      const b = walking() ? map.blockers(null, 1.6)[0] : undefined;
      if (b) {
        const k = `blk:${b.m.id}`;
        const last = warnedRef.current.get(k) ?? 0;
        if (Date.now() - last > 7000) {
          warnedRef.current.set(k, Date.now());
          const go = b.side >= 0 ? L('اليسار', 'left') : L('اليمين', 'right');
          haptics.alert();
          say(L(`انتبه، ${b.m.label} أمامك بعد ${stepsText(b.along, 'ar')}. جرّب جهة ${go} بعصاك.`, `Careful, ${b.m.label} ahead in ${stepsText(b.along, 'en')}. Try the ${go} with your cane.`), 'directional');
          return;
        }
      }
      const now = Date.now();
      // pointing: the user turned the phone to a new direction and holds it there -> say what is there
      const pt = pointRef.current;
      if (Math.abs(angleDiff(map.heading, pt.h)) > 6) { pt.h = map.heading; pt.since = now; }
      const settled = now - pt.since > 350;
      const turnedBy = pt.saidHeading == null ? 180 : Math.abs(angleDiff(map.heading, pt.saidHeading));
      // a small turn, or the picture itself, may have brought something else in front
      // (the phone's own detector is often wrong once: it must have seen the thing a few times)
      const front = objectsToward(map, 0, 20, 8).find((m) => m.fromAI || m.seen >= 4)?.label ?? '';
      const newFront = !!front && front !== pt.saidLabel && now - pt.saidAt > (turnedBy >= 8 ? 1500 : 4000);
      if (settled && (turnedBy >= 25 || newFront) && !isSpeaking() && now - pt.saidAt > 1500 && map.objects.length) {
        pt.saidAt = now;
        pt.saidHeading = map.heading;
        pt.saidLabel = front;
        const ahead = objectsToward(map, 0, 20, 8).filter((m) => m.fromAI || m.seen >= 4);
        if (ahead.length) {
          const first = ahead[0];
          narrate(`${aheadName(first.label, lg)} ${aheadSteps(map.rel(first).dist, lg)}`);
        } else if (!objectsToward(map, 0, 30, 4).length && !blindFrameRef.current) {
          narrate(safetyText('nothingRecognised', lg));
        }
        return;
      }
      // walking past things: "الطاولة على يسارك الآن"
      if (walking()) {
        for (const m of map.objects) {
          const r = map.rel(m);
          if (r.dist > 1.6 || Math.abs(r.rel) < 60 || Math.abs(r.rel) > 120 || ['other', 'wall', 'rug', 'person'].includes(m.kind)) continue;
          if (now - (sideSaidRef.current.get(m.id) ?? 0) < 15000) continue;
          sideSaidRef.current.set(m.id, now);
          narrate(L(`${m.label} ${r.rel > 0 ? 'على يمينك' : 'على يسارك'} الآن`, `${m.label} on your ${r.rel > 0 ? 'right' : 'left'} now`));
          return;
        }
      }
      // after the scan, if the user says nothing, explain once what they can do
      if (!idleHintRef.current && now - lastUserActRef.current > 15000 && !isSpeaking() && map.objects.length) {
        idleHintRef.current = true;
        const ex = map.highlights(6).find((m) => !DROPS.includes(m.kind))?.label ?? L('الباب', 'the door');
        say(L(`وجّه الهاتف إلى أي اتجاه وسأخبرك بما فيه. أو قل: خذني إلى ${ex}. أو اضغط مرتين على الشاشة لتتحدث.`,
          `Point the phone in any direction and I'll tell you what's there. Or say: take me to ${ex}. Or double-tap the screen to talk.`), 'descriptive');
      }
    }, 450);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, clearTarget]);

  // keep the map drawing smooth while scanning too
  useEffect(() => {
    if (phase !== 'scanning') return;
    const id = window.setInterval(bump, 300);
    return () => window.clearInterval(id);
  }, [phase]);

  // natural voice: on, and the usual phrases fetched ahead
  useEffect(() => {
    enableNaturalVoice((text, lg) => fetchVoice(text, lg));
    const lg = lang === 'ar' ? 'ar' : 'en';
    prefetchSpeech([...SAFETY_PHRASES[lg], ...HAZARD_PHRASES[lg], ...LIVE_PHRASES[lg], ...COMMON_PHRASES[lg], ...GUIDE_PHRASES(lg)], lang);
    return () => enableNaturalVoice(null);
  }, [lang]);

  // camera watchdog: if the picture stops (iPhone audio interruptions, a backgrounded tab, a
  // dropped track), play it again, and if that doesn't help, reopen the camera
  useEffect(() => {
    if (phase !== 'guiding' && phase !== 'scanning') return;
    let lastT = -1;
    let stuck = 0;
    let reopening = false;
    const id = window.setInterval(async () => {
      const v = videoRef.current;
      const track = streamRef.current?.getVideoTracks()[0];
      if (!v || reopening || document.hidden) return;
      const ended = !track || track.readyState === 'ended';
      const frozen = v.currentTime === lastT;
      lastT = v.currentTime;
      if (!ended && !frozen) { stuck = 0; return; }
      stuck += 1;
      if (!ended && stuck < 2) { v.play().catch(() => {}); return; }
      if (stuck < 3 && !ended) return;
      reopening = true;
      try {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        const fresh = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        streamRef.current = fresh;
        v.srcObject = fresh;
        await withTimeout(v.play().then(() => true).catch(() => false), 3000, false);
        stuck = 0;
      } catch (e) {
        console.warn('camera reopen failed', e);
      } finally {
        reopening = false;
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const sensing = phase === 'guiding' || phase === 'scanning';

  // the screen turning off stops the camera, so hold it on; and say so if the page was left
  useEffect(() => {
    if (!sensing) return;
    const release = keepScreenOn(() => say(safetyText('screenMaySleep', langRef.current), 'critical'));
    let hiddenAt = 0;
    const onVis = () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 2000) say(safetyText('wasHidden', langRef.current), 'critical');
      hiddenAt = 0;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => { release(); document.removeEventListener('visibilitychange', onVis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sensing]);

  // a dark room or a covered lens looks like "no obstacles": check for it and say it
  useEffect(() => {
    if (!sensing) return;
    const id = window.setInterval(() => {
      const v = videoRef.current;
      if (!v || document.hidden || fallRef.current) return;
      const state = checkVideoFrame(v);
      blindFrameRef.current = state !== 'ok';
      const problem = frameWatchRef.current.push(state, Date.now());
      if (problem) { haptics.alert(); say(frameText(problem, langRef.current), 'critical'); }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sensing]);

  // connectivity
  useEffect(() => {
    const off = onConnectivityChange((o) => {
      onlineRef.current = o;
      setOnline(o);
      if (o) { cloudFailsRef.current = 0; say(L('عاد الاتصال.', 'Back online.'), 'directional'); }
      else say(safetyText(groundOnRef.current ? 'offlineGround' : detectorReadyRef.current ? 'offline' : 'offlineNoDetector', langRef.current), 'critical');
    });
    return () => { off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------------ describe / read / identify (cloud)
  const askVision = useCallback(async (mode: 'describe_scene' | 'ocr' | 'identify') => {
    const lg = langRef.current;
    const kind = mode === 'describe_scene' ? 'describe' : mode === 'ocr' ? 'read' : 'identify';
    setBusy(kind);
    vibrate([80, 50, 80]);
    say(mode === 'describe_scene' ? L('لحظة، أصف ما أمامك...', 'One moment, describing...')
      : mode === 'ocr' ? L('لحظة، أقرأ النص...', 'One moment, reading...')
      : L('لحظة، أتعرف على ما أمامك...', 'One moment, identifying...'), 'critical');
    try {
      const img = captureFrame(mode === 'describe_scene' ? 840 : 1024, 0.85);
      if (!img) { say(L('تعذر التقاط الصورة.', 'Could not capture a picture.'), 'critical'); return; }
      let text = '';
      if (onlineRef.current) {
        const { data } = await supabase.functions.invoke('blind-eye-vision', { body: { image: img, mode, lang: lg } });
        text = (data?.spoken || data?.full_text || '').toString();
      }
      if (!text && mode === 'ocr') text = ((await recognizeImage(img)) || '').replace(/\s+/g, ' ').trim();
      if (!text && mode === 'describe_scene') {
        const seen = videoRef.current && detectorReadyRef.current ? summarizeScene(await detectFromVideo(videoRef.current, 10), lg) : null;
        text = seen ? `${seen} ${safetyText('mayMissMore', lg)}` : safetyText('sceneUnknown', lg);
      }
      if (!text) text = mode === 'ocr' ? L('لا أرى نصاً واضحاً. قرّب الهاتف من النص وثبّت يدك.', 'No clear text. Move closer and hold steady.') : L('تعذر التعرف حالياً.', 'Could not recognise it right now.');
      setLastAnnounced(text.slice(0, 500));
      speakTracked(text.slice(0, 600), 'critical');
    } catch (e) {
      console.warn(mode, e);
      say(L('حدث خطأ، حاول مرة أخرى.', 'Something went wrong, try again.'), 'critical');
    } finally {
      setBusy(null);
    }
  }, [captureFrame]);

  // ------------------------------------------------------------------ free conversation
  const sendChat = useCallback(async (text: string, intent?: string) => {
    const map = mapRef.current;
    const ctx: string[] = [];
    if (map.objects.length) ctx.push(`room map: ${summaryText(map, 'en', 6)}`);
    const tid = targetIdRef.current;
    const tgt = tid != null ? map.objects.find((o) => o.id === tid) : null;
    if (tgt) ctx.push(`guiding to: ${tgt.label}`);
    chatHistoryRef.current = [...chatHistoryRef.current, { role: 'user' as const, text }].slice(-6);
    try {
      const { data, error } = await supabase.functions.invoke('blind-eye-chat', {
        body: {
          text,
          image: captureFrame(640, 0.75),
          history: chatHistoryRef.current.slice(0, -1),
          visualContext: ctx.join(' | ') || undefined,
          lang: langRef.current,
          intent,
        },
      });
      if (error) throw error;
      if (data?.spoken) {
        chatHistoryRef.current = [...chatHistoryRef.current, { role: 'assistant' as const, text: data.spoken }].slice(-6);
        if (Array.isArray(data.suggestions) && data.suggestions.length) setSuggestions(data.suggestions.slice(0, 3));
        speakTracked(data.spoken, 'critical');
      }
    } catch (e) {
      console.warn('chat err', e);
      say(L('لم أستطع الرد الآن.', "I couldn't answer right now."), 'directional');
    }
  }, [captureFrame]);

  // ------------------------------------------------------------------ outdoor navigation (GPS)
  const startGeoNav = useCallback((query: string) => {
    clearTarget();
    const canonical = canonicalizePlaceName(query);
    const saved = getPlace(canonical);
    const startGeo = (latlng: LatLng, displayName: string) => {
      targetGeoRef.current = { name: displayName, dest: latlng };
      turnByTurnRef.current = null;
      if (!navigator.geolocation) { say(BE_STRINGS[langRef.current].navGpsDenied, 'critical'); return; }
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const from: LatLng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        userPosRef.current = from;
        const route = await fetchRoute(from, latlng);
        if (route && route.steps.length > 0) {
          turnByTurnRef.current = makeNavState(route);
          const kms = (route.totalDistance / 1000).toFixed(2);
          const mins = Math.max(1, Math.round(route.totalDuration / 60));
          say(`${displayName} على بعد ${kms} كيلومتر، حوالي ${mins} دقيقة مشياً. ${firstInstruction(route)}`, 'critical');
        } else {
          say(`لم أجد مساراً تفصيلياً. سأرشدك بالاتجاه نحو ${displayName}.`, 'directional');
        }
        if (geoWatchRef.current != null) { try { navigator.geolocation.clearWatch(geoWatchRef.current); } catch { /* ignore */ } }
        geoWatchRef.current = navigator.geolocation.watchPosition((p) => {
          userPosRef.current = { lat: p.coords.latitude, lng: p.coords.longitude };
          const tg = targetGeoRef.current;
          if (!tg) return;
          const tbt = turnByTurnRef.current;
          if (tbt) {
            const tick = advanceStep(tbt, userPosRef.current, p.coords.accuracy);
            if (tick.speak) say(tick.speak, 'directional');
            if (tick.arrived) {
              say(`${BE_STRINGS[langRef.current].navArrived} ${tg.name}`, 'critical');
              if (geoWatchRef.current != null) { try { navigator.geolocation.clearWatch(geoWatchRef.current); } catch { /* ignore */ } geoWatchRef.current = null; }
              targetGeoRef.current = null;
              turnByTurnRef.current = null;
            }
            return;
          }
          const dist = haversine(userPosRef.current, tg.dest);
          if (Date.now() - lastNavSpeakRef.current < 4000) return;
          lastNavSpeakRef.current = Date.now();
          if (dist < 20) {
            say(`${BE_STRINGS[langRef.current].navArrived} ${tg.name}`, 'critical');
            if (geoWatchRef.current != null) { try { navigator.geolocation.clearWatch(geoWatchRef.current); } catch { /* ignore */ } geoWatchRef.current = null; }
            targetGeoRef.current = null;
            return;
          }
          const dir = relativeDirectionAr(bearing(userPosRef.current, tg.dest), userHeadingRef.current);
          say(`${dir} — ${formatDistanceAr(dist)} باتجاه ${tg.name}`, 'directional');
        }, () => say(BE_STRINGS[langRef.current].navGpsDenied, 'critical'), { enableHighAccuracy: true, maximumAge: 2000, timeout: 12000 });
      }, () => say(BE_STRINGS[langRef.current].navGpsDenied, 'critical'), { enableHighAccuracy: true, timeout: 10000 });
    };
    if (saved?.coords) {
      say(`${BE_STRINGS[langRef.current].navStartGeo} ${saved.name}`, 'critical');
      startGeo(saved.coords, saved.name);
      return;
    }
    // "home" / "work" only mean something once saved: searching the map for "البيت" finds a random place
    if (!saved && (canonical === 'البيت' || canonical === 'العمل')) {
      say(`لم تحفظ مكان ${canonical} بعد. عندما تكون هناك قل: احفظ هذا المكان ك${canonical}.`, 'critical');
      return;
    }
    const q = saved?.query || query;
    say(`${BE_STRINGS[langRef.current].navStartGeo} ${saved?.name || query}`, 'critical');
    // search NEAR the user: without this, "صيدلية" from Amman resolved to a pharmacy in Istanbul
    const lookup = (near: LatLng | null) => geocodePlace(q, near).then((latlng) => {
      if (!latlng) { say(near ? `لم أجد ${saved?.name || query} قريباً منك. جرّب اسماً أدق، مثل اسم المكان والحي.` : BE_STRINGS[langRef.current].navNotFound, 'critical'); return; }
      if (saved) savePlace(saved.name, { query: q, coords: latlng });
      startGeo(latlng, saved?.name || query);
    });
    if (!navigator.geolocation) { lookup(userPosRef.current); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { userPosRef.current = { lat: pos.coords.latitude, lng: pos.coords.longitude }; lookup(userPosRef.current); },
      () => lookup(userPosRef.current),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  }, [clearTarget]);

  /** Destination from speech: the room map first, then a known object kind to search for, then GPS. */
  const goTo = useCallback((raw: string) => {
    const q = (extractGoToText(raw) ?? raw).replace(/[.!؟?،,]+$/, '').trim();
    if (!q) return;
    if (goToLocal(q)) return;
    const loose = parseDestinationLoose(q);
    if (loose?.kind === 'local' && goToLocal(loose.arabic)) return;
    startGeoNav(loose?.kind === 'geo' ? loose.query : q);
  }, [goToLocal, startGeoNav]);

  // ------------------------------------------------------------------ voice commands
  const switchLang = useCallback((next: BELang) => {
    if (next === langRef.current) return;
    setLang(next);
    setActiveLang(next);
    cancelAllSpeech();
    try { recRef.current?.stop(); } catch { /* ignore */ }
    enqueueSpeech({ text: BE_STRINGS[next].switchedLang, priority: 'critical', lang: next });
  }, [setLang]);

  const announceStatus = useCallback(() => {
    vibrate(60);
    const map = mapRef.current;
    const lg = langRef.current;
    const tid = targetIdRef.current;
    const tgt = tid != null ? map.objects.find((o) => o.id === tid) : null;
    if (tgt) {
      const r = map.rel(tgt);
      speakTracked(L(`${tgt.label} ${directionText(r.rel, 'ar')}، على بعد ${stepsText(r.dist, 'ar')}.`, `${tgt.label} is ${directionText(r.rel, 'en')}, ${stepsText(r.dist, 'en')} away.`), 'critical');
      return;
    }
    if (pendingRef.current) { say(L(`أبحث عن ${pendingRef.current.name}. استدر ببطء.`, `Looking for ${pendingRef.current.name}. Turn slowly.`), 'critical'); return; }
    if (scanRef.current) { say(L('أمسح المكان، استمر بالدوران ببطء.', 'Scanning, keep turning slowly.'), 'critical'); return; }
    speakTracked(summaryText(map, lg, 3), 'critical');
  }, []);

  // ------------------------------------------------------------------ after a possible fall
  const helpPhone = () => getEmergencyPhone()?.trim() || '911';
  const dialHelp = () => { try { window.location.href = `tel:${helpPhone()}`; } catch { /* no dialler */ } };
  const endFall = useCallback(() => {
    fallRef.current = false;
    setFall(null);
    cancelAllSpeech();
    say(L('الحمد لله على سلامتك. نتابع.', "Glad you're OK. Carrying on."), 'critical');
  }, []);
  const callForHelp = useCallback(() => setFall({ stage: 'calling', left: 0 }), []);

  const handleVoiceInput = useCallback((txt: string) => {
    const text = txt.trim();
    if (!text) return;
    lastUserActRef.current = Date.now();
    if (fallRef.current) {
      const answer = fallAnswer(text);
      if (answer === 'cancel') endFall();
      else if (answer === 'call') callForHelp();
      return;
    }
    const targetLang = detectSwitchLang(text);
    if (targetLang && targetLang !== langRef.current) { switchLang(targetLang); return; }
    const map = mapRef.current;
    // right after "where do you want to go?", a bare answer ("الباب") is the destination
    if (awaitingDestinationRef.current) {
      const cmd0 = parseCommand(text, langRef.current);
      if (cmd0 === 'CHAT' || cmd0 === 'GO_TO') {
        awaitingDestinationRef.current = false;
        if (map.find(text, kindFromText(text)) || kindFromText(text) || cmd0 === 'GO_TO') { goTo(text); return; }
      }
    }
    const cmd = parseCommand(text, langRef.current);
    if (cmd !== 'CHAT' && !commandAllowed(cmd, 500)) return;
    switch (cmd) {
      case 'STOP': stopAll(); return;
      case 'START': if (phaseRef.current === 'stopped') begin(); return;
      case 'REPEAT': if (lastSpokenRef.current) say(lastSpokenRef.current, 'critical'); return;
      case 'SCAN_AREA': startScan(); return;
      case 'AROUND':
        if (map.objects.length) speakTracked(summaryText(map, langRef.current), 'critical');
        else startScan();
        return;
      case 'WHATS_AROUND': askVision('describe_scene'); return;
      case 'READ_TEXT': askVision('ocr'); return;
      case 'IDENTIFY': askVision('identify'); return;
      case 'SWITCH_LANG_AR': switchLang('ar'); return;
      case 'SWITCH_LANG_EN': switchLang('en'); return;
      case 'WHERE_IS': {
        const q = text.replace(/^(وين|أين|اين|فين|وينه|وينها|دور على|دوّر على|ابحث عن|إبحث عن|where'?s|where is|where are|find|help me find)\s+/i, '');
        const m = map.find(q, kindFromText(q));
        if (m) speakTracked(`${describeObject(map, m, langRef.current)}. ${L('قل خذني إليه لأرشدك.', 'Say take me there to be guided.')}`, 'critical');
        else say(L(`لم أجد ${q} في خريطة المكان بعد. قل خذني إلى ${q} وسأبحث عنه.`, `${q} isn't on the map yet. Say take me to ${q} and I'll look for it.`), 'critical');
        return;
      }
      case 'GO_TO': goTo(text); return;
      case 'CANCEL_NAV':
        clearTarget();
        targetGeoRef.current = null;
        turnByTurnRef.current = null;
        if (geoWatchRef.current != null) { try { navigator.geolocation.clearWatch(geoWatchRef.current); } catch { /* ignore */ } geoWatchRef.current = null; }
        say(BE_STRINGS[langRef.current].navCancelled, 'critical');
        return;
      case 'WHERE_AM_I':
        speakTracked(map.objects.length ? summaryText(map, langRef.current, 3) : BE_STRINGS[langRef.current].navHere, 'critical');
        return;
      case 'ARRIVED_QUERY': announceStatus(); return;
      case 'SAVE_PLACE': {
        const name = extractSaveAsName(text);
        if (!name) { say('قل: احفظ هذا المكان كالبيت', 'directional'); return; }
        navigator.geolocation?.getCurrentPosition(
          (pos) => {
            savePlace(name, { coords: { lat: pos.coords.latitude, lng: pos.coords.longitude } });
            say(`تم حفظ موقعك الحالي باسم ${name}`, 'critical');
          },
          () => { savePlace(name, { query: name }); say(`تم حفظ ${name} كاسم. لم أحصل على الموقع الحالي.`, 'critical'); },
          { enableHighAccuracy: true, timeout: 8000 },
        );
        return;
      }
      case 'LIST_PLACES': {
        const places = listPlaces();
        say(places.length ? `أماكنك المحفوظة: ${places.map((p) => p.name).join('، ')}` : 'لا توجد أماكن محفوظة بعد', 'directional');
        return;
      }
      case 'EMERGENCY': {
        say(L('أفتح شاشة الاتصال بالطوارئ. اضغط زر الاتصال لإتمام المكالمة.', 'Opening the emergency dialler. Press the call button to place the call.'), 'critical');
        dialHelp();
        return;
      }
      case 'HELP':
        say(L('قل: امسح، لأتعرف على المكان. شو حولي، لأخبرك بما حولك. وين الباب، لأقول لك مكانه. خذني إلى الباب، لأرشدك خطوة بخطوة. صف، اقرأ، أو شو هاد، للوصف والقراءة. والغِ التوجيه للإيقاف.',
          "Say: scan, to learn the room. What's around me. Where is the door. Take me to the door, for step-by-step guidance. Describe, read, or what is this. And cancel navigation to stop."), 'critical');
        return;
      case 'CHAT':
      default:
        sendChat(text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopAll, begin, startScan, askVision, switchLang, goTo, clearTarget, announceStatus, sendChat, endFall, callForHelp]);

  // voice recognition (re-binds when the language changes)
  const handleVoiceRef = useRef(handleVoiceInput);
  useEffect(() => { handleVoiceRef.current = handleVoiceInput; }, [handleVoiceInput]);
  useEffect(() => {
    refreshVoices();
    if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = () => refreshVoices();
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.warning(lang === 'ar' ? 'متصفحك لا يدعم الأوامر الصوتية، استخدم الأزرار' : 'Voice commands are not supported in this browser, use the buttons');
      return;
    }
    const rec = new SR();
    rec.lang = BE_BCP47[lang];
    rec.continuous = true;
    rec.interimResults = true;
    let lastBargeIn = -1;
    rec.onresult = (e: any) => {
      const last = e.results[e.results.length - 1];
      const txt = (last[0]?.transcript || '').trim();
      if (!last.isFinal) {
        // the user starts talking over us: stop speaking so they are heard (but not for our own echo)
        if (txt.length >= 4 && isSpeaking() && lastBargeIn !== e.results.length - 1 && !isEcho(txt)) {
          lastBargeIn = e.results.length - 1;
          cancelAllSpeech();
        }
        return;
      }
      lastBargeIn = -1;
      if (isEcho(txt)) return; // the microphone heard the phone itself
      handleVoiceRef.current(txt);
    };
    rec.onerror = (e: any) => { if (e?.error !== 'no-speech') console.warn('rec err', e?.error); };
    // iPhone: an always-open microphone sends our speech to the quiet earpiece and can freeze the
    // camera, so listen on demand there (double tap, the Speak button, or after a question).
    rec.continuous = !IS_IOS;
    rec.onend = () => {
      const active = phaseRef.current === 'guiding' || phaseRef.current === 'scanning';
      if (active && !IS_IOS) {
        // restart calmly (and not while we talk) instead of a tight loop
        window.setTimeout(() => { try { rec.start(); } catch { /* running */ } }, isSpeaking() ? 1200 : 350);
      } else setListening(false);
    };
    recRef.current = rec;
    if (!IS_IOS && (phaseRef.current === 'guiding' || phaseRef.current === 'scanning')) {
      try { rec.start(); setListening(true); } catch { /* running */ }
    }
    return () => { try { rec.onend = null; rec.stop(); } catch { /* ignore */ } };
  }, [lang]);

  useEffect(() => () => { stopAll(); }, [stopAll]);

  // fall detection: ask, then open the dialler and keep calling for people nearby until cancelled
  useEffect(() => {
    if (!sensing) return;
    let enabled = true;
    try { enabled = localStorage.getItem('damij.blindEye.fallDetection.v1') !== '0'; } catch { /* default on */ }
    if (!enabled) return;
    return startFallDetection(() => {
      if (fallRef.current) return;
      fallRef.current = true;
      setFall({ stage: 'asking', left: FALL_SECONDS });
      vibrate([300, 120, 300, 120, 300]);
      cancelAllSpeech();
      say(L('شعرت بسقوط محتمل. هل أنت بخير؟ قل: أنا بخير، أو اضغط النصف العلوي من الشاشة.', "I felt a possible fall. Are you all right? Say: I'm OK, or tap the top half of the screen."), 'critical', IS_IOS ? () => listenOnce() : undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sensing]);

  useEffect(() => {
    if (fall?.stage !== 'asking') return;
    const id = window.setTimeout(() => {
      setFall((f) => (f?.stage !== 'asking' ? f : f.left <= 1 ? { stage: 'calling', left: 0 } : { ...f, left: f.left - 1 }));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [fall]);

  const calling = fall?.stage === 'calling';
  useEffect(() => {
    if (!calling) return;
    // a page cannot place the call: the dialler opens and someone nearby is asked to press the button
    const ask = () => {
      chirp.warn(0);
      vibrate([400, 150, 400]);
      say(L('هذا الشخص يحتاج إلى مساعدة. اضغط زر الاتصال للاتصال بالطوارئ.', 'This person needs help. Press the call button to call emergency services.'), 'critical');
    };
    cancelAllSpeech();
    ask();
    const dial = window.setTimeout(dialHelp, 1200);
    const id = window.setInterval(ask, 10_000);
    return () => { window.clearTimeout(dial); window.clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calling]);

  // ------------------------------------------------------------------ touch gestures
  const lastTapRef = useRef(0);
  const singleTapRef = useRef<number | null>(null);
  const longPressRef = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    if (phaseRef.current === 'idle' || phaseRef.current === 'stopped') return;
    if (e.touches.length === 2) {
      if (singleTapRef.current) window.clearTimeout(singleTapRef.current);
      if (lastSpokenRef.current) say(lastSpokenRef.current, 'critical');
      return;
    }
    if (longPressRef.current) window.clearTimeout(longPressRef.current);
    longPressRef.current = window.setTimeout(() => { longPressRef.current = null; askVision('describe_scene'); }, 850);
  };
  const onTouchEnd = () => {
    if (phaseRef.current === 'idle' || phaseRef.current === 'stopped') return;
    if (longPressRef.current) { window.clearTimeout(longPressRef.current); longPressRef.current = null; }
    const now = Date.now();
    if (now - lastTapRef.current < 360) {
      if (singleTapRef.current) { window.clearTimeout(singleTapRef.current); singleTapRef.current = null; }
      lastTapRef.current = 0;
      cancelAllSpeech();
      listenOnce();
    } else {
      lastTapRef.current = now;
      if (singleTapRef.current) window.clearTimeout(singleTapRef.current);
      singleTapRef.current = window.setTimeout(() => { singleTapRef.current = null; announceStatus(); }, 380);
    }
  };

  // ------------------------------------------------------------------ render
  const map = mapRef.current;
  const target = targetId != null ? map.objects.find((o) => o.id === targetId) ?? null : null;
  const destinations = phase === 'guiding' ? map.highlights(6) : [];
  const instrColor = !instr ? 'bg-black/70' : instr.key === 'arrived' ? 'bg-emerald-600' : instr.key === 'blocked' || instr.key === 'behind' ? 'bg-red-600' : instr.key === 'forward' ? 'bg-sky-700' : 'bg-amber-600';
  void mapVersion;

  return (
    <div
      // above the Damij header and floating buttons, which hid "back" and the emergency button
      className="fixed inset-0 z-[90] bg-black text-white select-none overflow-hidden touch-none"
      dir={ar ? 'rtl' : 'ltr'}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <video ref={videoRef} playsInline muted autoPlay className="absolute inset-0 w-full h-full object-cover" />
      <canvas ref={captureCanvasRef} className="hidden" />

      {/* start: one tap anywhere (needed for camera, compass, sound and speech on phones) */}
      {(phase === 'idle' || phase === 'stopped') && (
        <button
          type="button"
          onClick={begin}
          className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-black/90 p-8 text-center"
          aria-label={ar ? 'اضغط في أي مكان للبدء' : 'Tap anywhere to start'}
        >
          <Radar className="h-20 w-20 text-sky-400" />
          <span className="text-3xl font-black">{ar ? 'اضغط في أي مكان للبدء' : 'Tap anywhere to start'}</span>
          {startError ? (
            <span role="alert" className="max-w-sm rounded-2xl bg-rose-600/90 p-3 text-base font-bold">{startError}</span>
          ) : (
            <span className="max-w-sm text-base text-white/75">
              {ar
                ? 'سأطلب الكاميرا والبوصلة والميكروفون، ثم أمسح المكان وأنت تستدير ببطء، وأبني خريطة لما حولك لأرشدك إلى أي شيء فيها.'
                : "I'll ask for the camera, compass and microphone, then map the room while you turn slowly, and guide you to anything on the map."}
            </span>
          )}
        </button>
      )}
      {phase === 'starting' && (
        <div role="status" className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-black/90 p-8 text-center">
          <RefreshCw className="h-14 w-14 animate-spin text-sky-400" />
          <span className="text-2xl font-black">{ar ? 'لحظة، أشغّل الكاميرا...' : 'One moment, starting the camera...'}</span>
          <span className="max-w-sm text-sm text-white/70">
            {ar ? 'إذا ظهرت رسالة تطلب الإذن بالكاميرا أو الحركة، اضغط «سماح».' : 'If the phone asks for camera or motion access, tap Allow.'}
          </span>
        </div>
      )}

      <BlindEyeEmergencyButton />
      {fall && <FallAlert ar={ar} stage={fall.stage} seconds={fall.left} phone={helpPhone()} onCancel={endFall} />}

      {!online && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-rose-600/90 text-sm font-bold shadow-2xl">
          {detectorOn
            ? (ar ? 'بدون إنترنت: لا أرى الدرج ولا الحفر' : "Offline: I can't see stairs or holes")
            : (ar ? 'بدون إنترنت: لا تحذير من العوائق' : 'Offline: no obstacle warnings')}
        </div>
      )}

      {!eyesOff && phase !== 'idle' && <HudOverlay points={points} showLabels showGrid={false} />}

      {/* top bar */}
      <div className="absolute top-0 inset-x-0 p-3 flex items-center justify-between bg-gradient-to-b from-black/85 to-transparent z-20">
        <Link to="/damij/blind-eye" onClick={stopAll} className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/15 backdrop-blur text-sm">
          <ArrowLeft className="w-4 h-4" /> {t.back}
        </Link>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button onClick={toggle} aria-label={t.ariaSwitchLang} className="text-[11px] px-2 py-1 rounded-full bg-white/15 backdrop-blur flex items-center gap-1 font-bold">
            <Languages className="w-3 h-3" /> {lang.toUpperCase()}
          </button>
          <button onClick={() => setEyesOff((o) => !o)} aria-label={t.ariaEyesOff} className="text-[11px] px-2 py-1 rounded-full bg-white/15 backdrop-blur">
            {eyesOff ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>
          <div className={`text-xs px-2 py-1 rounded-full backdrop-blur flex items-center gap-1 ${listening ? 'bg-blue-600/80' : 'bg-white/15'}`}>
            <Mic className="w-3 h-3" /> {listening ? t.listening : t.silent}
          </div>
          <div className="text-xs bg-white/15 backdrop-blur px-2 py-1 rounded-full flex items-center gap-1">
            <Activity className="w-3 h-3" />
            {phase === 'scanning' ? (ar ? 'مسح المكان' : 'Scanning') : phase === 'guiding' ? t.guiding : phase === 'stopped' ? t.stopped : t.starting}
          </div>
        </div>
      </div>

      {/* the virtual map */}
      {phase !== 'idle' && phase !== 'stopped' && (
        <div className={`absolute z-20 ${bigMap ? 'top-16 inset-x-0 flex justify-center' : 'top-16 start-3'}`}>
          <MiniMap map={map} targetId={targetId} version={mapVersion} big={bigMap} onToggle={() => setBigMap((b) => !b)} lang={lang} />
        </div>
      )}

      {/* scan progress */}
      {phase === 'scanning' && (
        <div className="absolute bottom-44 inset-x-4 z-20 rounded-2xl bg-fuchsia-700/90 p-4 text-center shadow-2xl backdrop-blur">
          <div className="text-lg font-extrabold">{ar ? 'استدر ببطء دورة كاملة' : 'Turn slowly in a full circle'}</div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/25">
            <div className="h-full bg-white transition-all" style={{ width: `${Math.round(scanPct * 100)}%` }} />
          </div>
          <div className="mt-2 text-sm text-white/85">
            {ar ? `${Math.round(scanPct * 100)}٪ · ${map.objects.length} عنصر على الخريطة` : `${Math.round(scanPct * 100)}% · ${map.objects.length} objects mapped`}
          </div>
          {sensorNote && <div className="mt-1 text-xs text-white/75">{sensorNote}</div>}
          <button
            onClick={(e) => { e.stopPropagation(); finishScan(); }}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            className="mt-3 rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold"
          >
            {ar ? 'إنهاء المسح الآن' : 'Finish scan now'}
          </button>
        </div>
      )}

      {/* busy overlay for describe / read / identify */}
      {busy && (
        <div className="absolute top-1/3 inset-x-6 z-30 flex items-center gap-3 rounded-2xl bg-fuchsia-700/95 p-4 shadow-2xl">
          <RefreshCw className="h-7 w-7 shrink-0 animate-spin" />
          <div className="text-lg font-black">
            {busy === 'describe' ? (ar ? 'أصف المشهد...' : 'Describing...') : busy === 'read' ? (ar ? 'أقرأ النص...' : 'Reading...') : (ar ? 'أتعرف على الشيء...' : 'Identifying...')}
          </div>
        </div>
      )}

      {lastAnnounced && !busy && !eyesOff && phase === 'guiding' && !instr && (
        <div className="absolute bottom-60 inset-x-4 z-20 flex items-start gap-3 rounded-xl border border-white/20 bg-black/80 p-3 text-sm shadow-2xl">
          <div className="flex-1 line-clamp-4 font-bold text-emerald-300">{lastAnnounced}</div>
          <button onClick={(e) => { e.stopPropagation(); setLastAnnounced(''); }} className="rounded bg-white/20 px-2 text-xs" aria-label="close">✕</button>
        </div>
      )}

      {errMsg && <div className="absolute top-1/2 inset-x-4 z-20 rounded-xl bg-red-600/90 p-3 text-center font-bold">{errMsg}</div>}

      {/* current instruction */}
      {phase === 'guiding' && (instr || searching) && (
        <div className={`absolute bottom-44 inset-x-4 z-20 rounded-2xl p-4 shadow-2xl ${searching ? 'bg-indigo-700/95' : instrColor}`}>
          <div className="flex items-center gap-3">
            {searching ? <Radar className="h-7 w-7 shrink-0 animate-pulse" /> : <Volume2 className="h-6 w-6 shrink-0" />}
            <div className="flex-1 text-xl font-extrabold leading-tight">
              {searching ? (ar ? `أبحث عن ${searching}... استدر ببطء` : `Looking for ${searching}... turn slowly`) : instr?.text}
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); clearTarget(); say(BE_STRINGS[langRef.current].navCancelled, 'critical'); }}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              className="rounded-full bg-black/30 p-2"
              aria-label={ar ? 'إلغاء التوجيه' : 'Cancel guidance'}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {target && instr && !instr.arrived && (
            <div className="mt-2 text-sm text-white/85">
              {target.label} · {stepsText(instr.dist, lang)} · {ar ? `الساعة ${map.rel(target).clock}` : `${map.rel(target).clock} o'clock`}
            </div>
          )}
        </div>
      )}

      {/* where to: objects on the map (for a companion, or a user with some sight) */}
      {phase === 'guiding' && !targetId && !searching && !instr && destinations.length > 0 && !eyesOff && (
        <div
          className="absolute bottom-44 inset-x-3 z-20 flex flex-wrap justify-center gap-2"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
        >
          {destinations.map((m) => (
            <button
              key={m.id}
              onClick={(e) => { e.stopPropagation(); lockTarget(m, true); }}
              className="flex items-center gap-1 rounded-full bg-sky-600/85 px-3 py-1.5 text-xs font-bold backdrop-blur active:scale-95"
            >
              <Navigation className="h-3 w-3" /> {m.label}
            </button>
          ))}
        </div>
      )}

      {phase === 'guiding' && !targetId && !searching && !instr && destinations.length === 0 && !eyesOff && suggestions.length > 0 && (
        <div className="absolute bottom-44 inset-x-3 z-20 flex flex-wrap justify-center gap-2" onTouchStart={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}>
          {suggestions.slice(0, 3).map((s, i) => (
            <button key={`${s}-${i}`} onClick={(e) => { e.stopPropagation(); handleVoiceInput(s); }} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur">
              {s}
            </button>
          ))}
        </div>
      )}

      {eyesOff && phase === 'guiding' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black p-6 text-center">
          <div className="text-xl opacity-80">{ar ? 'الشاشة مطفأة لتوفير البطارية' : 'Screen off to save battery'}</div>
          <div className="mt-2 text-sm opacity-60">{ar ? 'الإرشاد الصوتي يعمل' : 'Voice guidance is running'}</div>
          {instr && <div className="mt-6 text-2xl font-bold">{instr.text}</div>}
        </div>
      )}

      {/* bottom dock */}
      {phase !== 'idle' && (
        <div
          className="absolute bottom-0 inset-x-0 z-30 flex flex-col gap-2 bg-gradient-to-t from-black/95 via-black/90 to-transparent p-3 sm:p-4"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
            <div className="flex-1 truncate rounded-full bg-white/10 px-3 py-1 text-center text-[11px] text-white/70">
              {ar ? 'نقرة: أين أنا من الهدف • نقرتان: تحدث • ضغطة مطولة: صف' : 'Tap: status • Double-tap: speak • Long-press: describe'}
            </div>
            <button
              onClick={() => askVision('identify')}
              aria-label={ar ? 'فحص العملة والأغراض' : 'Identify currency & objects'}
              className="flex shrink-0 items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/25 px-3 py-1 text-[11px] font-bold text-amber-200"
            >
              💵 {ar ? 'عملة/غرض' : 'Item'}
            </button>
          </div>
          <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
            {[
              { key: 'scan', icon: Radar, label: ar ? 'امسح المكان' : 'Scan', on: () => startScan(), active: phase === 'scanning' },
              { key: 'around', icon: Navigation, label: ar ? 'شو حولي' : 'Around', on: () => handleVoiceInput(ar ? 'شو حولي' : "what's around me"), active: false },
              { key: 'describe', icon: Camera, label: ar ? 'صف أمامي' : 'Describe', on: () => askVision('describe_scene'), active: busy === 'describe' },
              { key: 'read', icon: FileText, label: ar ? 'اقرأ النص' : 'Read', on: () => askVision('ocr'), active: busy === 'read' },
              {
                key: 'speak', icon: Mic, label: listening ? (ar ? 'أسمعك' : 'Listening') : (ar ? 'تحدث' : 'Speak'),
                on: () => { cancelAllSpeech(); listenOnce(); },
                active: listening,
              },
            ].map((b) => (
              <button
                key={b.key}
                onClick={b.on}
                disabled={phase === 'stopped'}
                aria-label={b.label}
                className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-3 transition-all active:scale-95 disabled:opacity-40 ${b.active ? 'bg-sky-600 font-black ring-2 ring-sky-300/70' : 'bg-white/15 text-white/85'}`}
              >
                <b.icon className="h-5 w-5" />
                <span className="text-[11px] font-bold">{b.label}</span>
              </button>
            ))}
            <button
              onClick={phase === 'stopped' ? begin : stopAll}
              aria-label={phase === 'stopped' ? t.start : t.stop}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-2xl ${phase === 'stopped' ? 'bg-emerald-600' : 'bg-rose-600'}`}
            >
              <Power className="h-6 w-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const BlindEyeNavigator: React.FC = () => (
  <BlindEyeLangProvider>
    <BlindEyeNavigatorInner />
  </BlindEyeLangProvider>
);

export default BlindEyeNavigator;
