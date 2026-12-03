import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  GraduationCap,
  Loader2,
  RotateCcw,
  Share2,
  Shield,
  SkipForward,
  Swords,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { ExamStats } from '../types/game';
import { generateRoomCode } from '../utils/battleEngine';
import {
  CoreSubjectId,
  EXAM_BATTLE_DURATION_SECONDS,
  EXAM_BATTLE_QUESTION_COUNT,
  EXAM_MODE_CONFIG,
  EXAM_SUBJECTS,
  EXAM_TARGETS,
  ExamBattlePeerMessage,
  ExamBattleSeedPayload,
  ExamBattleSnapshot,
  ExamChallengePayload,
  ExamModeId,
  ExamQuestion,
  ExamSubjectId,
  ExamTargetId,
  PEER_EXAM_ROOM_PREFIX,
  buildExamBattleSeedUrl,
  buildExamBattleWhatsAppUrl,
  buildExamChallengeUrl,
  buildExamRoomInviteUrl,
  buildExamRoomWhatsAppUrl,
  buildExamWhatsAppShareUrl,
  calculateExamBattleQuestionScore,
  computeExamLevelInfo,
  generateExamPaper,
  getCategoryCoverageStats,
  getExamSubjectDef,
  getExamTargetDef,
  getQuestionSignature,
  markExamQuestionsSeen,
} from '../utils/examBank';
import { generateSeedCode } from '../utils/rng';
import {
  ExamBattleAntiCheatTracker,
  SlidingWindowRateLimiter,
  createExamBattleTracker,
  validateExamBattlePeerMessage,
} from '../utils/security';
import { soundEngine } from '../utils/sound';
import { LanguageToggle } from './LanguageToggle';
import { OfflineMultiplayerDialog } from './OfflineMultiplayerDialog';

export type ExamArenaStage = 'lobby' | 'playing' | 'result';
type LobbyModeTab = 'solo' | 'battle';
type ActiveRunKind = 'solo' | 'battle-p2p' | 'battle-seed';

interface ExamArenaFlowProps {
  playerName: string;
  examStats: ExamStats;
  muted: boolean;
  initialChallenge: ExamChallengePayload | null;
  initialRoomCode: string | null;
  initialBattleSeed: ExamBattleSeedPayload | null;
  onToggleMute: () => void;
  onStageChange?: (stage: ExamArenaStage) => void;
  onCompleteExam: (result: {
    score: number;
    correctCount: number;
    answeredCount: number;
    accuracy: number;
    xpEarned: number;
    examId: ExamTargetId;
    isFullMock: boolean;
  }) => void;
  onOpenMindBattle?: () => void;
  onExitHome: () => void;
}

interface AnswerRecord {
  questionIndex: number;
  selectedIndex: number | null;
  isCorrect: boolean;
  battlePoints?: number;
  speedBonus?: number;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatExamScore(score: number): string {
  const rounded = Math.round(score * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, '');
}

function createEmptyBattleSnapshot(name: string): ExamBattleSnapshot {
  return {
    name,
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    answeredCount: 0,
    accuracy: 0,
    speedBonus: 0,
    timeTakenSec: 0,
    finished: false,
  };
}

export const ExamArenaFlow: React.FC<ExamArenaFlowProps> = ({
  playerName,
  examStats,
  muted,
  initialChallenge,
  initialRoomCode,
  initialBattleSeed,
  onToggleMute,
  onStageChange,
  onCompleteExam,
  onOpenMindBattle,
  onExitHome,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [stage, setStage] = useState<ExamArenaStage>('lobby');
  const [offlineDialogOpen, setOfflineDialogOpen] = useState<boolean>(false);
  const [lobbyTab, setLobbyTab] = useState<LobbyModeTab>(() =>
    initialRoomCode || initialBattleSeed ? 'battle' : 'solo'
  );
  const [activeRunKind, setActiveRunKind] = useState<ActiveRunKind>('solo');

  const [selectedExam, setSelectedExam] = useState<ExamTargetId>(
    () => initialBattleSeed?.examId ?? initialChallenge?.examId ?? 'all'
  );
  const [selectedSubject, setSelectedSubject] = useState<ExamSubjectId>(
    () => initialBattleSeed?.subjectId ?? initialChallenge?.subjectId ?? 'all'
  );
  const [selectedMode, setSelectedMode] = useState<ExamModeId>(
    () => initialChallenge?.mode ?? 'sprint'
  );
  const [negativeMarking, setNegativeMarking] = useState<boolean>(() =>
    initialChallenge
      ? initialChallenge.negativeMarking
      : EXAM_MODE_CONFIG.sprint.defaultNegativeMarking
  );
  const [activeChallenge, setActiveChallenge] = useState<ExamChallengePayload | null>(
    () => initialChallenge
  );
  const [incomingBattleSeed, setIncomingBattleSeed] = useState<ExamBattleSeedPayload | null>(
    () => initialBattleSeed
  );

  // Active quiz state
  const [activeSeed, setActiveSeed] = useState<string>(
    () => initialBattleSeed?.seed ?? initialChallenge?.seed ?? generateSeedCode()
  );
  const [activeRunLevel, setActiveRunLevel] = useState<number>(1);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [currentSelection, setCurrentSelection] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [lastBattleGain, setLastBattleGain] = useState<{
    points: number;
    speedBonus: number;
  } | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(EXAM_MODE_CONFIG.sprint.durationSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // 1v1 Exam Battle (PeerJS 4-digit Room Code) state
  const [hostedRoomCode, setHostedRoomCode] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState<string>(initialRoomCode ?? '');
  const [roomStatus, setRoomStatus] = useState<
    'idle' | 'hosting' | 'joining' | 'connected' | 'error'
  >('idle');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [p2pConnected, setP2pConnected] = useState<boolean>(false);
  const [opponentBattle, setOpponentBattle] = useState<ExamBattleSnapshot>(() =>
    createEmptyBattleSnapshot('Opponent')
  );
  const [rematchStatus, setRematchStatus] = useState<'idle' | 'waiting' | 'incoming'>('idle');
  const [copiedRoomCode, setCopiedRoomCode] = useState<boolean>(false);

  // Result state
  const [lastXpEarned, setLastXpEarned] = useState<number>(0);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [coverageTick, setCoverageTick] = useState<number>(0);

  // Refs
  const completedRef = useRef<boolean>(false);
  const questionStartMsRef = useRef<number>(Date.now());
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const joinTimeoutRef = useRef<number | null>(null);
  const selectedExamRef = useRef<ExamTargetId>(selectedExam);
  const selectedSubjectRef = useRef<ExamSubjectId>(selectedSubject);
  const playerNameRef = useRef<string>(playerName);
  const langRef = useRef(lang);
  // Anti-hijack room lock, anti-spoofing tracker, and matchmaking/message rate limiters
  const roomLockedRef = useRef<boolean>(false);
  const examAntiCheatRef = useRef<ExamBattleAntiCheatTracker>(createExamBattleTracker());
  const inboundLimiterRef = useRef<SlidingWindowRateLimiter>(
    new SlidingWindowRateLimiter(18, 3000)
  );
  const roomActionLimiterRef = useRef<SlidingWindowRateLimiter>(
    new SlidingWindowRateLimiter(6, 30_000, 1200)
  );
  const rematchStatusRef = useRef(rematchStatus);

  const examLevelInfo = useMemo(() => computeExamLevelInfo(examStats), [examStats]);
  const examLevelRef = useRef<number>(examLevelInfo.level);

  useEffect(() => {
    selectedExamRef.current = selectedExam;
    selectedSubjectRef.current = selectedSubject;
    playerNameRef.current = playerName;
    langRef.current = lang;
    examLevelRef.current = examLevelInfo.level;
    rematchStatusRef.current = rematchStatus;
  }, [examLevelInfo.level, lang, playerName, rematchStatus, selectedExam, selectedSubject]);

  useEffect(() => {
    onStageChange?.(stage);
  }, [stage, onStageChange]);

  const categoryCoverage = useMemo(
    () => getCategoryCoverageStats(selectedExam, selectedSubject),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedExam, selectedSubject, coverageTick]
  );

  const clearJoinTimeout = useCallback(() => {
    if (joinTimeoutRef.current !== null) {
      window.clearTimeout(joinTimeoutRef.current);
      joinTimeoutRef.current = null;
    }
  }, []);

  const destroyPeer = useCallback(() => {
    clearJoinTimeout();
    if (connRef.current) {
      try {
        connRef.current.close();
      } catch {
        // Ignore close errors
      }
      connRef.current = null;
    }
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // Ignore destroy errors
      }
      peerRef.current = null;
    }
    roomLockedRef.current = false;
    examAntiCheatRef.current = createExamBattleTracker();
    inboundLimiterRef.current.reset();
    setP2pConnected(false);
  }, [clearJoinTimeout]);

  useEffect(() => {
    return () => {
      destroyPeer();
    };
  }, [destroyPeer]);

  const sendPeerMessage = useCallback((msg: ExamBattlePeerMessage) => {
    const conn = connRef.current;
    if (!conn || !conn.open) return;
    try {
      conn.send(msg);
    } catch {
      // Ignore transient WebRTC send errors
    }
  }, []);

  const isBattleRun = activeRunKind !== 'solo';
  const modeCfg = EXAM_MODE_CONFIG[selectedMode];
  const maxPossibleMarks = isBattleRun
    ? EXAM_BATTLE_QUESTION_COUNT * 150
    : modeCfg.questionCount * modeCfg.marksPerCorrect;

  const overallCareerAccuracy = useMemo(() => {
    if (examStats.totalQuestionsAnswered <= 0) return 0;
    return Math.round((examStats.totalCorrect / examStats.totalQuestionsAnswered) * 100);
  }, [examStats.totalCorrect, examStats.totalQuestionsAnswered]);

  const computeSoloMetrics = useCallback(
    (records: AnswerRecord[], totalQs: number) => {
      let correctCount = 0;
      let wrongCount = 0;
      let skippedCount = 0;

      for (const r of records) {
        if (r.selectedIndex === null) {
          skippedCount += 1;
        } else if (r.isCorrect) {
          correctCount += 1;
        } else {
          wrongCount += 1;
        }
      }
      skippedCount += Math.max(0, totalQs - records.length);

      const answeredCount = correctCount + wrongCount;
      const rawScore =
        correctCount * modeCfg.marksPerCorrect -
        (negativeMarking ? wrongCount * modeCfg.negativePenalty : 0);
      const score = Math.max(0, Math.round(rawScore * 100) / 100);
      const accuracy =
        answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

      return { correctCount, wrongCount, skippedCount, answeredCount, score, accuracy };
    },
    [modeCfg.marksPerCorrect, modeCfg.negativePenalty, negativeMarking]
  );

  const computeBattleMetrics = useCallback((records: AnswerRecord[], totalQs: number) => {
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let score = 0;
    let speedBonus = 0;

    for (const r of records) {
      if (r.selectedIndex === null) {
        skippedCount += 1;
      } else if (r.isCorrect) {
        correctCount += 1;
        score += r.battlePoints ?? 100;
        speedBonus += r.speedBonus ?? 0;
      } else {
        wrongCount += 1;
      }
    }
    skippedCount += Math.max(0, totalQs - records.length);

    const answeredCount = correctCount + wrongCount;
    const accuracy =
      answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

    return {
      correctCount,
      wrongCount,
      skippedCount,
      answeredCount,
      score,
      speedBonus,
      accuracy,
    };
  }, []);

  const launchBattleQuiz = useCallback(
    (params: {
      runKind: 'battle-p2p' | 'battle-seed';
      seed: string;
      examId: ExamTargetId;
      subjectId: ExamSubjectId;
      level: number;
      opponentSnapshot: ExamBattleSnapshot;
    }) => {
      const paper = generateExamPaper({
        examId: params.examId,
        subjectId: params.subjectId,
        mode: 'sprint',
        seed: params.seed,
        examLevel: params.level,
        questionCountOverride: EXAM_BATTLE_QUESTION_COUNT,
        avoidSeen: false, // Exact deterministic 10 questions for both players!
      });

      completedRef.current = false;
      questionStartMsRef.current = Date.now();
      setActiveRunKind(params.runKind);
      setSelectedExam(params.examId);
      setSelectedSubject(params.subjectId);
      setActiveRunLevel(params.level);
      setActiveSeed(params.seed);
      setQuestions(paper);
      setCurrentIndex(0);
      setAnswers([]);
      setCurrentSelection(null);
      setRevealed(false);
      setLastBattleGain(null);
      setStreak(0);
      setSecondsLeft(EXAM_BATTLE_DURATION_SECONDS);
      setElapsedSeconds(0);
      setOpponentBattle(params.opponentSnapshot);
      setRematchStatus('idle');
      setStage('playing');
    },
    []
  );

  const wireBattleConnection = useCallback(
    (conn: DataConnection, role: 'host' | 'guest') => {
      connRef.current = conn;
      roomLockedRef.current = true;
      examAntiCheatRef.current = createExamBattleTracker();
      inboundLimiterRef.current.reset();

      conn.on('open', () => {
        if (connRef.current !== conn) return;
        clearJoinTimeout();
        setP2pConnected(true);
        setRoomError(null);

        if (role === 'guest') {
          sendPeerMessage({
            type: 'EXAM_HELLO',
            name: playerNameRef.current || 'Challenger',
          });
        }
      });

      conn.on('data', (raw) => {
        if (connRef.current !== conn) return;
        if (!inboundLimiterRef.current.tryConsume().allowed) return;

        const msg = validateExamBattlePeerMessage(raw, role, examAntiCheatRef.current);
        if (!msg) return;

        switch (msg.type) {
          case 'EXAM_HELLO': {
            const sharedSeed = generateSeedCode();
            const examId = selectedExamRef.current;
            const subjectId = selectedSubjectRef.current;
            const level = examLevelRef.current;

            sendPeerMessage({
              type: 'EXAM_START',
              seed: sharedSeed,
              examId,
              subjectId,
              examLevel: level,
              hostName: playerNameRef.current || 'Host',
            });

            soundEngine.playLevelUp();
            setRoomStatus('connected');
            setHostedRoomCode(null);
            launchBattleQuiz({
              runKind: 'battle-p2p',
              seed: sharedSeed,
              examId,
              subjectId,
              level,
              opponentSnapshot: createEmptyBattleSnapshot(msg.name),
            });
            break;
          }

          case 'EXAM_START': {
            clearJoinTimeout();
            soundEngine.playLevelUp();
            setRoomStatus('connected');
            setHostedRoomCode(null);
            launchBattleQuiz({
              runKind: 'battle-p2p',
              seed: msg.seed,
              examId: msg.examId,
              subjectId: msg.subjectId,
              level: msg.examLevel,
              opponentSnapshot: createEmptyBattleSnapshot(msg.hostName),
            });
            break;
          }

          case 'EXAM_SCORE_UPDATE': {
            setOpponentBattle((prev) => ({
              ...prev,
              score: msg.score,
              correctCount: msg.correctCount,
              wrongCount: msg.wrongCount,
              answeredCount: msg.answeredCount,
              accuracy: msg.accuracy,
              speedBonus: msg.speedBonus,
            }));
            break;
          }

          case 'EXAM_FINISH': {
            setOpponentBattle((prev) => ({
              ...prev,
              score: msg.score,
              correctCount: msg.correctCount,
              wrongCount: msg.wrongCount,
              answeredCount: msg.answeredCount,
              accuracy: msg.accuracy,
              speedBonus: msg.speedBonus,
              timeTakenSec: msg.timeTakenSec,
              finished: true,
            }));
            break;
          }

          case 'EXAM_REMATCH_REQUEST': {
            setRematchStatus('incoming');
            soundEngine.playTick(false);
            break;
          }

          case 'EXAM_REMATCH_ACCEPT': {
            if (rematchStatusRef.current !== 'waiting') return;
            soundEngine.playLevelUp();
            setOpponentBattle((prev) => {
              const resetOpp = createEmptyBattleSnapshot(prev.name);
              launchBattleQuiz({
                runKind: 'battle-p2p',
                seed: msg.seed,
                examId: selectedExamRef.current,
                subjectId: selectedSubjectRef.current,
                level: examLevelRef.current,
                opponentSnapshot: resetOpp,
              });
              return resetOpp;
            });
            break;
          }
        }
      });

      conn.on('close', () => {
        if (connRef.current === conn) setP2pConnected(false);
      });
      conn.on('error', () => {
        if (connRef.current === conn) setP2pConnected(false);
      });
    },
    [clearJoinTimeout, launchBattleQuiz, sendPeerMessage]
  );

  const handleCreateExamRoom = useCallback(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      soundEngine.playWrong();
      setOfflineDialogOpen(true);
      return;
    }
    const limitCheck = roomActionLimiterRef.current.tryConsume();
    if (!limitCheck.allowed) {
      soundEngine.playWrong();
      const waitSec = Math.max(1, Math.ceil(limitCheck.retryAfterMs / 1000));
      setRoomStatus('error');
      setRoomError(
        langRef.current === 'bn'
          ? `অনেক দ্রুত চেষ্টা করা হয়েছে। ${waitSec} সেকেন্ড পর আবার চেষ্টা করুন।`
          : `Too many room requests. Please wait ${waitSec}s and retry.`
      );
      return;
    }
    soundEngine.playTap();
    destroyPeer();
    roomLockedRef.current = false;
    setRoomError(null);
    setRoomStatus('hosting');
    setCopiedRoomCode(false);

    let attempts = 0;
    const tryHost = () => {
      attempts += 1;
      const code = generateRoomCode();
      setHostedRoomCode(code);

      try {
        const peer = new Peer(`${PEER_EXAM_ROOM_PREFIX}${code}`);
        peerRef.current = peer;

        peer.on('open', () => {
          setRoomStatus('hosting');
          setHostedRoomCode(code);
        });

        peer.on('connection', (conn) => {
          // Lock room after first guest connects to prevent room hijacking
          if (roomLockedRef.current) {
            try {
              conn.close();
            } catch {
              // Ignore close error
            }
            return;
          }
          wireBattleConnection(conn, 'host');
        });

        peer.on('error', (err) => {
          if (err.type === 'unavailable-id' && attempts < 3) {
            destroyPeer();
            tryHost();
            return;
          }
          destroyPeer();
          setHostedRoomCode(null);
          setRoomStatus('error');
          setRoomError(
            langRef.current === 'bn'
              ? 'লাইভ রুম তৈরি করা যায়নি। ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।'
              : 'Could not open live room. Check your connection and retry.'
          );
        });
      } catch {
        setHostedRoomCode(null);
        setRoomStatus('error');
        setRoomError(
          langRef.current === 'bn'
            ? 'রুম চালু করা যায়নি। আবার চেষ্টা করুন।'
            : 'Unable to initialize room. Please try again.'
        );
      }
    };

    tryHost();
  }, [destroyPeer, wireBattleConnection]);

  const handleJoinExamRoom = useCallback(
    (codeOverride?: string) => {
      const cleanCode = (codeOverride ?? joinCodeInput).replace(/\D/g, '').slice(0, 4);
      if (cleanCode.length !== 4) return;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        soundEngine.playWrong();
        setOfflineDialogOpen(true);
        return;
      }

      const limitCheck = roomActionLimiterRef.current.tryConsume();
      if (!limitCheck.allowed) {
        soundEngine.playWrong();
        const waitSec = Math.max(1, Math.ceil(limitCheck.retryAfterMs / 1000));
        setRoomStatus('error');
        setRoomError(
          langRef.current === 'bn'
            ? `অনেকবার কোড চেষ্টা করা হয়েছে। ${waitSec} সেকেন্ড অপেক্ষা করুন।`
            : `Too many join attempts. Please wait ${waitSec}s before trying again.`
        );
        return;
      }

      soundEngine.playTap();
      destroyPeer();
      roomLockedRef.current = false;
      setRoomError(null);
      setRoomStatus('joining');

      joinTimeoutRef.current = window.setTimeout(() => {
        destroyPeer();
        setRoomStatus('error');
        setRoomError(
          langRef.current === 'bn'
            ? `রুম #${cleanCode} পাওয়া যায়নি। বন্ধু রুম খোলা রেখেছেন কিনা যাচাই করুন।`
            : `Room #${cleanCode} not found or host is not waiting. Verify the 4-digit code.`
        );
      }, 10000);

      try {
        const guestPeer = new Peer();
        peerRef.current = guestPeer;

        guestPeer.on('open', () => {
          const conn = guestPeer.connect(`${PEER_EXAM_ROOM_PREFIX}${cleanCode}`, {
            reliable: true,
          });
          wireBattleConnection(conn, 'guest');
        });

        guestPeer.on('error', () => {
          clearJoinTimeout();
          destroyPeer();
          setRoomStatus('error');
          setRoomError(
            langRef.current === 'bn'
              ? `রুম #${cleanCode}-এ সংযোগ করা যায়নি।`
              : `Could not connect to Room #${cleanCode}.`
          );
        });
      } catch {
        destroyPeer();
        setRoomStatus('error');
        setRoomError(
          langRef.current === 'bn'
            ? 'সংযোগ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
            : 'Connection failed. Please retry.'
        );
      }
    },
    [clearJoinTimeout, destroyPeer, joinCodeInput, wireBattleConnection]
  );

  const handleCancelExamRoom = useCallback(() => {
    soundEngine.playTap();
    destroyPeer();
    setHostedRoomCode(null);
    setRoomStatus('idle');
    setRoomError(null);
  }, [destroyPeer]);

  const handleStartSoloExam = useCallback(
    (challengeSeed?: string) => {
      soundEngine.playTap();
      destroyPeer();
      const isSeededChallenge = Boolean(challengeSeed);
      const seedToUse = challengeSeed ?? generateSeedCode(8);
      const paper = generateExamPaper({
        examId: selectedExam,
        subjectId: selectedSubject,
        mode: selectedMode,
        seed: seedToUse,
        examLevel: examLevelInfo.level,
        avoidSeen: !isSeededChallenge,
      });

      completedRef.current = false;
      questionStartMsRef.current = Date.now();
      setActiveRunKind('solo');
      setActiveRunLevel(examLevelInfo.level);
      setActiveSeed(seedToUse);
      setQuestions(paper);
      setCurrentIndex(0);
      setAnswers([]);
      setCurrentSelection(null);
      setRevealed(false);
      setLastBattleGain(null);
      setStreak(0);
      setSecondsLeft(EXAM_MODE_CONFIG[selectedMode].durationSeconds);
      setElapsedSeconds(0);
      setStage('playing');
    },
    [
      destroyPeer,
      examLevelInfo.level,
      selectedExam,
      selectedMode,
      selectedSubject,
    ]
  );

  const handleStartSeededBattle = useCallback(
    (incoming?: ExamBattleSeedPayload | null) => {
      soundEngine.playTap();
      destroyPeer();
      const target = incoming ?? incomingBattleSeed;
      if (target) {
        launchBattleQuiz({
          runKind: 'battle-seed',
          seed: target.seed,
          examId: target.examId,
          subjectId: target.subjectId,
          level: target.examLevel,
          opponentSnapshot: {
            name: target.challengerName,
            score: target.challengerScore,
            correctCount: target.challengerCorrect,
            wrongCount: Math.max(0, EXAM_BATTLE_QUESTION_COUNT - target.challengerCorrect),
            answeredCount: EXAM_BATTLE_QUESTION_COUNT,
            accuracy: target.challengerAccuracy,
            speedBonus: target.challengerSpeedBonus,
            timeTakenSec: target.challengerTimeSec,
            finished: true,
          },
        });
        return;
      }

      launchBattleQuiz({
        runKind: 'battle-seed',
        seed: generateSeedCode(),
        examId: selectedExam,
        subjectId: selectedSubject,
        level: examLevelInfo.level,
        opponentSnapshot: createEmptyBattleSnapshot(isBn ? 'বন্ধুকে আমন্ত্রণ করুন' : 'Waiting for Friend'),
      });
    },
    [
      destroyPeer,
      examLevelInfo.level,
      incomingBattleSeed,
      isBn,
      launchBattleQuiz,
      selectedExam,
      selectedSubject,
    ]
  );

  const finalizeExam = useCallback(
    (finalAnswers: AnswerRecord[], finalElapsed: number) => {
      if (completedRef.current) return;
      completedRef.current = true;

      // Mark all served/attempted questions (both curated IDs and procedural hashes) as seen
      const seenSignatures = finalAnswers
        .map((a) => questions[a.questionIndex])
        .filter((q): q is ExamQuestion => Boolean(q))
        .map((q) => getQuestionSignature(q));
      markExamQuestionsSeen(seenSignatures);
      setCoverageTick((t) => t + 1);

      if (activeRunKind !== 'solo') {
        const bSummary = computeBattleMetrics(finalAnswers, questions.length);
        if (activeRunKind === 'battle-p2p' && p2pConnected) {
          sendPeerMessage({
            type: 'EXAM_FINISH',
            score: bSummary.score,
            correctCount: bSummary.correctCount,
            wrongCount: bSummary.wrongCount,
            answeredCount: bSummary.answeredCount,
            accuracy: bSummary.accuracy,
            speedBonus: bSummary.speedBonus,
            timeTakenSec: finalElapsed,
          });
        }

        const earnedXp = Math.max(
          55,
          Math.round(55 + bSummary.correctCount * 10 + (bSummary.accuracy >= 80 ? 35 : 0))
        );

        setAnswers(finalAnswers);
        setElapsedSeconds(finalElapsed);
        setLastXpEarned(earnedXp);
        setReviewFilter('all');
        setCopiedLink(false);
        setStage('result');

        if (bSummary.accuracy >= 70) {
          soundEngine.playVictory();
        } else {
          soundEngine.playRoundComplete();
        }

        onCompleteExam({
          score: bSummary.correctCount * 2,
          correctCount: bSummary.correctCount,
          answeredCount: bSummary.answeredCount,
          accuracy: bSummary.accuracy,
          xpEarned: earnedXp,
          examId: selectedExam,
          isFullMock: false,
        });
        return;
      }

      const summary = computeSoloMetrics(finalAnswers, questions.length);
      const baseXp = selectedMode === 'mock' ? 70 : 40;
      const earnedXp = Math.max(
        35,
        Math.round(baseXp + summary.correctCount * 8 + (summary.accuracy >= 80 ? 30 : 0))
      );

      setAnswers(finalAnswers);
      setElapsedSeconds(finalElapsed);
      setLastXpEarned(earnedXp);
      setReviewFilter('all');
      setCopiedLink(false);
      setStage('result');

      if (summary.accuracy >= 70) {
        soundEngine.playVictory();
      } else {
        soundEngine.playRoundComplete();
      }

      onCompleteExam({
        score: summary.score,
        correctCount: summary.correctCount,
        answeredCount: summary.answeredCount,
        accuracy: summary.accuracy,
        xpEarned: earnedXp,
        examId: selectedExam,
        isFullMock: selectedMode === 'mock',
      });
    },
    [
      activeRunKind,
      computeBattleMetrics,
      computeSoloMetrics,
      onCompleteExam,
      p2pConnected,
      questions,
      selectedExam,
      selectedMode,
      sendPeerMessage,
    ]
  );

  const handleSelectMode = (mode: ExamModeId) => {
    soundEngine.playTap();
    setSelectedMode(mode);
    setNegativeMarking(EXAM_MODE_CONFIG[mode].defaultNegativeMarking);
    setActiveChallenge(null);
  };

  // Countdown timer during active exam
  useEffect(() => {
    if (stage !== 'playing') return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        if (prev <= 11) {
          soundEngine.playTick(true);
        }
        return prev - 1;
      });
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [stage]);

  // Auto-submit cleanly when timer hits 0
  useEffect(() => {
    if (stage === 'playing' && secondsLeft === 0 && !completedRef.current) {
      const totalDur =
        activeRunKind !== 'solo' ? EXAM_BATTLE_DURATION_SECONDS : modeCfg.durationSeconds;
      finalizeExam(answers, totalDur);
    }
  }, [activeRunKind, answers, finalizeExam, modeCfg.durationSeconds, secondsLeft, stage]);

  const activeQuestion = questions[currentIndex] ?? null;

  const handleChooseOption = useCallback(
    (optionIdx: number) => {
      if (stage !== 'playing' || revealed || !activeQuestion) return;

      const isCorrect = optionIdx === activeQuestion.correctIndex;
      const responseMs = Math.max(250, Date.now() - questionStartMsRef.current);
      const battleGain =
        activeRunKind !== 'solo'
          ? calculateExamBattleQuestionScore(isCorrect, responseMs)
          : { points: 0, speedBonus: 0 };

      setCurrentSelection(optionIdx);
      setRevealed(true);
      setLastBattleGain(activeRunKind !== 'solo' ? battleGain : null);

      const nextRecord: AnswerRecord = {
        questionIndex: currentIndex,
        selectedIndex: optionIdx,
        isCorrect,
        battlePoints: battleGain.points,
        speedBonus: battleGain.speedBonus,
      };
      const updatedAnswers = [...answers, nextRecord];
      setAnswers(updatedAnswers);

      // Immediately save unique question hash/signature to zero-repetition history
      markExamQuestionsSeen([getQuestionSignature(activeQuestion)]);
      setCoverageTick((t) => t + 1);

      if (activeRunKind === 'battle-p2p' && p2pConnected) {
        const liveB = computeBattleMetrics(updatedAnswers, questions.length);
        sendPeerMessage({
          type: 'EXAM_SCORE_UPDATE',
          score: liveB.score,
          correctCount: liveB.correctCount,
          wrongCount: liveB.wrongCount,
          answeredCount: liveB.answeredCount,
          accuracy: liveB.accuracy,
          speedBonus: liveB.speedBonus,
        });
      }

      if (isCorrect) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        soundEngine.playCorrect(nextStreak);
      } else {
        setStreak(0);
        soundEngine.playWrong();
      }
    },
    [
      activeQuestion,
      activeRunKind,
      answers,
      computeBattleMetrics,
      currentIndex,
      p2pConnected,
      questions.length,
      revealed,
      sendPeerMessage,
      stage,
      streak,
    ]
  );

  const handleAdvanceNext = useCallback(() => {
    if (stage !== 'playing') return;
    soundEngine.playTap();

    const isLast = currentIndex + 1 >= questions.length;
    if (isLast) {
      finalizeExam(answers, elapsedSeconds);
      return;
    }

    questionStartMsRef.current = Date.now();
    setCurrentIndex((prev) => prev + 1);
    setCurrentSelection(null);
    setRevealed(false);
    setLastBattleGain(null);
  }, [answers, currentIndex, elapsedSeconds, finalizeExam, questions.length, stage]);

  const handleSkipQuestion = useCallback(() => {
    if (stage !== 'playing' || revealed || !activeQuestion) return;
    soundEngine.playTap();

    const skippedRecord: AnswerRecord = {
      questionIndex: currentIndex,
      selectedIndex: null,
      isCorrect: false,
      battlePoints: 0,
      speedBonus: 0,
    };
    const nextAnswers = [...answers, skippedRecord];
    markExamQuestionsSeen([getQuestionSignature(activeQuestion)]);
    setCoverageTick((t) => t + 1);
    setStreak(0);

    if (currentIndex + 1 >= questions.length) {
      finalizeExam(nextAnswers, elapsedSeconds);
    } else {
      questionStartMsRef.current = Date.now();
      setAnswers(nextAnswers);
      setCurrentIndex((prev) => prev + 1);
      setCurrentSelection(null);
      setRevealed(false);
      setLastBattleGain(null);
    }
  }, [
    activeQuestion,
    answers,
    currentIndex,
    elapsedSeconds,
    finalizeExam,
    questions.length,
    revealed,
    stage,
  ]);

  // Keyboard shortcuts during quiz (1-4 / A-D to answer, Enter/Space for Next)
  useEffect(() => {
    if (stage !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!revealed) {
        if (key === '1' || key === 'a') {
          e.preventDefault();
          handleChooseOption(0);
        } else if (key === '2' || key === 'b') {
          e.preventDefault();
          handleChooseOption(1);
        } else if (key === '3' || key === 'c') {
          e.preventDefault();
          handleChooseOption(2);
        } else if (key === '4' || key === 'd') {
          e.preventDefault();
          handleChooseOption(3);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvanceNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvanceNext, handleChooseOption, revealed, stage]);

  const liveSoloSummary = useMemo(
    () => computeSoloMetrics(answers, questions.length || modeCfg.questionCount),
    [answers, computeSoloMetrics, modeCfg.questionCount, questions.length]
  );

  const liveBattleSummary = useMemo(
    () => computeBattleMetrics(answers, questions.length || EXAM_BATTLE_QUESTION_COUNT),
    [answers, computeBattleMetrics, questions.length]
  );

  // Subject breakdown for result screen
  const subjectBreakdown = useMemo(() => {
    const map: Record<CoreSubjectId, { total: number; correct: number }> = {
      gk: { total: 0, correct: 0 },
      math: { total: 0, correct: 0 },
      reasoning: { total: 0, correct: 0 },
      science: { total: 0, correct: 0 },
    };

    questions.forEach((q, idx) => {
      map[q.subject].total += 1;
      const ans = answers.find((a) => a.questionIndex === idx);
      if (ans?.isCorrect) {
        map[q.subject].correct += 1;
      }
    });

    return (['gk', 'math', 'reasoning', 'science'] as CoreSubjectId[])
      .filter((s) => map[s].total > 0)
      .map((s) => ({
        subject: s,
        def: getExamSubjectDef(s),
        total: map[s].total,
        correct: map[s].correct,
        pct: Math.round((map[s].correct / map[s].total) * 100),
      }));
  }, [answers, questions]);

  // Share payloads
  const soloSharePayload: ExamChallengePayload = useMemo(
    () => ({
      examId: selectedExam,
      subjectId: selectedSubject,
      mode: selectedMode,
      negativeMarking,
      seed: activeSeed,
      challengerName: playerName,
      targetScore: liveSoloSummary.score,
      targetAccuracy: liveSoloSummary.accuracy,
    }),
    [
      activeSeed,
      liveSoloSummary.accuracy,
      liveSoloSummary.score,
      negativeMarking,
      playerName,
      selectedExam,
      selectedMode,
      selectedSubject,
    ]
  );

  const battleSeedSharePayload: ExamBattleSeedPayload = useMemo(
    () => ({
      examId: selectedExam,
      subjectId: selectedSubject,
      examLevel: activeRunLevel,
      seed: activeSeed,
      challengerName: playerName,
      challengerScore: liveBattleSummary.score,
      challengerCorrect: liveBattleSummary.correctCount,
      challengerAccuracy: liveBattleSummary.accuracy,
      challengerSpeedBonus: liveBattleSummary.speedBonus,
      challengerTimeSec: elapsedSeconds,
    }),
    [
      activeRunLevel,
      activeSeed,
      elapsedSeconds,
      liveBattleSummary.accuracy,
      liveBattleSummary.correctCount,
      liveBattleSummary.score,
      liveBattleSummary.speedBonus,
      playerName,
      selectedExam,
      selectedSubject,
    ]
  );

  const activeWhatsAppShareUrl = useMemo(() => {
    if (isBattleRun) {
      return buildExamBattleWhatsAppUrl(battleSeedSharePayload, lang);
    }
    return buildExamWhatsAppShareUrl(soloSharePayload, lang);
  }, [battleSeedSharePayload, isBattleRun, lang, soloSharePayload]);

  const handleCopyChallengeLink = async () => {
    soundEngine.playTap();
    const url = isBattleRun
      ? buildExamBattleSeedUrl(battleSeedSharePayload)
      : buildExamChallengeUrl(soloSharePayload);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleRequestBattleRematch = () => {
    soundEngine.playTap();
    if (activeRunKind === 'battle-p2p' && p2pConnected) {
      setRematchStatus('waiting');
      sendPeerMessage({ type: 'EXAM_REMATCH_REQUEST' });
      return;
    }
    setIncomingBattleSeed(null);
    handleStartSeededBattle(null);
  };

  const handleAcceptBattleRematch = () => {
    soundEngine.playLevelUp();
    const nextSeed = generateSeedCode();
    examAntiCheatRef.current.score = 0;
    examAntiCheatRef.current.correctCount = 0;
    examAntiCheatRef.current.wrongCount = 0;
    examAntiCheatRef.current.answeredCount = 0;
    examAntiCheatRef.current.speedBonus = 0;
    examAntiCheatRef.current.finished = false;
    sendPeerMessage({ type: 'EXAM_REMATCH_ACCEPT', seed: nextSeed });
    launchBattleQuiz({
      runKind: 'battle-p2p',
      seed: nextSeed,
      examId: selectedExam,
      subjectId: selectedSubject,
      level: examLevelInfo.level,
      opponentSnapshot: createEmptyBattleSnapshot(opponentBattle.name),
    });
  };

  const handleExitAll = () => {
    destroyPeer();
    onExitHome();
  };

  const selectedExamDef = getExamTargetDef(selectedExam);
  const runLevelTier = useMemo(() => {
    if (activeRunLevel >= 8) {
      return { labelEn: 'Hard', labelBn: 'কঠিন', accent: 'text-rose-300' };
    }
    if (activeRunLevel >= 4) {
      return { labelEn: 'Moderate', labelBn: 'মাঝারি', accent: 'text-amber-300' };
    }
    return { labelEn: 'Basic', labelBn: 'বেসিক', accent: 'text-emerald-300' };
  }, [activeRunLevel]);

  /* ============================================================================
   * STAGE 1: COMPETITIVE EXAM LOBBY (SOLO PRACTICE + 1v1 EXAM BATTLE)
   * ============================================================================ */
  if (stage === 'lobby') {
    return (
      <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#080C14] text-slate-100 pt-safe">
        <div className="mx-auto flex w-full max-w-5xl flex-col px-4 pt-4 pb-nav-safe sm:px-8 sm:pt-7">
          {/* Header Row */}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleExitAll}
              className="flex h-11 items-center gap-2 rounded-xl border border-slate-800 bg-[#0E1524] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4 text-cyan-300" />
              <span>{isBn ? 'হোম' : 'Home'}</span>
            </button>

            <div className="flex items-center gap-2">
              <LanguageToggle />
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-[#0E1524] text-slate-300 hover:border-slate-700 hover:text-white"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-slate-500" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
              </button>
            </div>
          </header>

          {/* Hero Title + Exam Level Badge & Personal Exam Stats */}
          <section className="mt-6 flex flex-col justify-between gap-5 border-b border-slate-800/80 pb-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-semibold text-emerald-300">
                {isBn
                  ? 'SSC GD · অগ্নিবীর GD · কলকাতা পুলিশ · পশ্চিমবঙ্গ পুলিশ'
                  : 'SSC GD · Indian Army Agniveer GD · Kolkata Police · WBP'}
              </p>
              <h1 className="font-display mt-1.5 text-2xl font-extrabold tracking-tight text-slate-50 [text-wrap:balance] sm:text-4xl">
                {isBn ? 'প্রতিযোগিতামূলক পরীক্ষা অ্যারেনা' : 'Competitive Exam Arena'}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300/90">
                {isBn
                  ? 'বাস্তব পরীক্ষার সিলেবাস অনুযায়ী সোলো মক টেস্ট বা ১ বনাম ১ পরীক্ষা যুদ্ধ—পুনরাবৃত্তি-মুক্ত প্রশ্ন ও ধাপে ধাপে সমাধান সহ।'
                  : 'Syllabus-aligned Solo Practice or live 1v1 Exam Battle with zero-repetition tracking, dynamic math/reasoning, and step-by-step solutions.'}
              </p>

              {/* Quiet Unboxed Career Metrics */}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                <span>
                  {isBn ? 'মোট টেস্ট' : 'Tests'}{' '}
                  <strong className="font-mono-tabular font-bold text-slate-100">
                    {examStats.testsCompleted}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isBn ? 'গড় সঠিকতা' : 'Accuracy'}{' '}
                  <strong className="font-mono-tabular font-bold text-emerald-300">
                    {examStats.testsCompleted > 0 ? `${overallCareerAccuracy}%` : '—'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isBn ? 'সেরা স্কোর' : 'Best Score'}{' '}
                  <strong className="font-mono-tabular font-bold text-cyan-300">
                    {examStats.bestScore > 0 ? formatExamScore(examStats.bestScore) : '—'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isBn
                    ? `নতুন প্রশ্ন বাকি: ${categoryCoverage.unseenCount}/${categoryCoverage.totalCurated}`
                    : `Fresh Bank: ${categoryCoverage.unseenCount}/${categoryCoverage.totalCurated} unseen`}
                </span>
              </div>
            </div>

            {/* Exam Level Progression Card (Basic Lv 1-3 -> Moderate Lv 4-7 -> Hard Lv 8+) */}
            <div
              className={`w-full shrink-0 rounded-2xl border p-4 lg:w-72 ${examLevelInfo.tierBorderClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Shield className={`h-4 w-4 ${examLevelInfo.tierAccentClass}`} />
                  <span className="font-display font-mono-tabular text-sm font-extrabold text-slate-50">
                    {isBn
                      ? `এক্সাম লেভেল ${examLevelInfo.level}`
                      : `Exam Level ${examLevelInfo.level}`}
                  </span>
                </div>
                <span className={`text-xs font-bold ${examLevelInfo.tierAccentClass}`}>
                  {isBn ? examLevelInfo.tierLabelBn : examLevelInfo.tierLabelEn}
                </span>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 transition-all duration-300"
                  style={{ width: `${examLevelInfo.progressPct}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300/90">
                <span>
                  {isBn
                    ? 'লে ১–৩ বেসিক · ৪–৭ মাঝারি · ৮+ কঠিন'
                    : 'Lv 1–3 Basic · 4–7 Mod · 8+ Hard'}
                </span>
                <span className="font-mono-tabular text-slate-400">
                  {examLevelInfo.progressPct}%
                </span>
              </div>
            </div>
          </section>

          {/* Solo Practice vs 1v1 Exam Battle Mode Switcher */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-800 bg-[#0E1524] p-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setLobbyTab('solo');
                }}
                className={`flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                  lobbyTab === 'solo'
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                <span>{isBn ? 'সোলো প্র্যাকটিস' : 'Solo Practice'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setLobbyTab('battle');
                }}
                className={`flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                  lobbyTab === 'battle'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Swords className="h-4 w-4" />
                <span>{isBn ? '১ বনাম ১ পরীক্ষা যুদ্ধ' : '1v1 Exam Battle'}</span>
              </button>
            </div>

            <span className="text-xs text-slate-400">
              {lobbyTab === 'battle'
                ? isBn
                  ? 'একই ১০টি প্রশ্নে সঠিকতা + গতি বোনাস লড়াই'
                  : 'Same 10 exam questions · Scored by Accuracy + Speed'
                : isBn
                  ? '৯০% সম্পন্ন না হওয়া পর্যন্ত কোনো প্রশ্ন রিপিট হবে না'
                  : 'Zero-repetition until 90%+ of category is completed'}
            </span>
          </div>

          {/* Incoming Solo Challenge Notice */}
          {activeChallenge && lobbyTab === 'solo' && (
            <section className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-amber-400/45 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Trophy className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <p className="text-sm font-bold text-amber-200">
                    {isBn
                      ? `${activeChallenge.challengerName} আপনাকে পরীক্ষার চ্যালেঞ্জ পাঠিয়েছেন!`
                      : `${activeChallenge.challengerName} challenged you in an Exam Quiz!`}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {isBn
                      ? `লক্ষ্য স্কোর: ${formatExamScore(activeChallenge.targetScore)} (${activeChallenge.targetAccuracy}% সঠিক) · একই প্রশ্ন সেটে খেলুন।`
                      : `Target to beat: ${formatExamScore(activeChallenge.targetScore)} (${activeChallenge.targetAccuracy}% accuracy) on the exact same question set.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleStartSoloExam(activeChallenge.seed)}
                className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
              >
                <span>{isBn ? 'চ্যালেঞ্জ শুরু করুন' : 'Accept Challenge'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          )}

          {/* Incoming 1v1 Exam Battle Synced Seed Notice */}
          {incomingBattleSeed && (
            <section className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-amber-400/50 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Swords className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <p className="text-sm font-bold text-amber-200">
                    {isBn
                      ? `${incomingBattleSeed.challengerName} আপনাকে ১ বনাম ১ পরীক্ষা যুদ্ধে চ্যালেঞ্জ করেছেন!`
                      : `${incomingBattleSeed.challengerName} challenged you to a 1v1 Exam Battle!`}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {isBn
                      ? `লক্ষ্য: ${incomingBattleSeed.challengerScore} পয়েন্ট (${incomingBattleSeed.challengerCorrect}/১০ সঠিক · +${incomingBattleSeed.challengerSpeedBonus} স্পিড বোনাস)`
                      : `Score to beat: ${incomingBattleSeed.challengerScore} pts (${incomingBattleSeed.challengerCorrect}/10 correct · +${incomingBattleSeed.challengerSpeedBonus} speed bonus)`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleStartSeededBattle(incomingBattleSeed)}
                className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
              >
                <Swords className="h-4 w-4" />
                <span>{isBn ? 'একই ১০ প্রশ্নে লড়ুন' : 'Play Exact 10 Questions'}</span>
              </button>
            </section>
          )}

          {/* Step 1: Choose Target Exam */}
          <section className="mt-6">
            <h2 className="font-display text-sm font-bold text-slate-200">
              {isBn ? '১. আপনার লক্ষ্য পরীক্ষা নির্বাচন করুন' : '1. Choose Target Exam'}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {EXAM_TARGETS.map((exam) => {
                const active = selectedExam === exam.id;
                return (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setSelectedExam(exam.id);
                      setActiveChallenge(null);
                    }}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-150 ${
                      active
                        ? 'border-cyan-400/75 bg-cyan-400/10 shadow-[0_0_24px_rgba(6,182,212,0.14)]'
                        : 'border-slate-800/90 bg-[#0E1524] hover:border-slate-700 hover:bg-[#121C30]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`font-display text-sm font-bold ${
                          active ? 'text-white' : 'text-slate-100'
                        }`}
                      >
                        {isBn ? exam.labelBn : exam.labelEn}
                      </span>
                      {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-300" />}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {isBn ? exam.taglineBn : exam.taglineEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Filter Subject */}
          <section className="mt-6">
            <h2 className="font-display text-sm font-bold text-slate-200">
              {isBn ? '২. অনুশীলনের বিষয় বাছাই করুন' : '2. Practice Subject'}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAM_SUBJECTS.map((sub) => {
                const active = selectedSubject === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setSelectedSubject(sub.id);
                      setActiveChallenge(null);
                    }}
                    className={`min-h-11 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-100'
                        : 'border-slate-800 bg-[#0E1524] text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {isBn ? sub.shortBn : sub.shortEn}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {isBn
                ? getExamSubjectDef(selectedSubject).labelBn
                : getExamSubjectDef(selectedSubject).labelEn}
            </p>
          </section>

          {/* Step 3: SOLO PRACTICE OPTIONS vs 1v1 EXAM BATTLE ROOM PANEL */}
          {lobbyTab === 'solo' ? (
            <>
              <section className="mt-6">
                <h2 className="font-display text-sm font-bold text-slate-200">
                  {isBn ? '৩. প্র্যাকটিস মোড ও মার্কিং নিয়ম' : '3. Practice Mode & Scoring'}
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleSelectMode('sprint')}
                    className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all duration-150 ${
                      selectedMode === 'sprint'
                        ? 'border-cyan-400/75 bg-cyan-400/10 shadow-[0_0_24px_rgba(6,182,212,0.14)]'
                        : 'border-slate-800 bg-[#0E1524] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-cyan-300">
                        <Flame className="h-4 w-4" />
                        <span className="font-display text-base font-bold text-slate-50">
                          {isBn ? 'কুইক ১০-প্রশ্নের স্প্রিন্ট' : 'Quick 10-Question Sprint'}
                        </span>
                      </div>
                      {selectedMode === 'sprint' && (
                        <CheckCircle2 className="h-4 w-4 text-cyan-300" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {isBn
                        ? '৫ মিনিটের দ্রুত র‍্যাপিড টেস্ট · ২০ নম্বর (+২ সঠিক উত্তরে) · তাৎক্ষণিক সমাধান'
                        : 'Timed 5-minute rapid test · 20 max marks (+2 per correct) · instant solutions'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMode('mock')}
                    className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all duration-150 ${
                      selectedMode === 'mock'
                        ? 'border-emerald-400/75 bg-emerald-400/10 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                        : 'border-slate-800 bg-[#0E1524] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-300">
                        <GraduationCap className="h-4 w-4" />
                        <span className="font-display text-base font-bold text-slate-50">
                          {isBn ? 'ফুল ২০-প্রশ্নের মক টেস্ট' : 'Full 20-Question Mock Test'}
                        </span>
                      </div>
                      {selectedMode === 'mock' && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {isBn
                        ? '১৫ মিনিটের সম্পূর্ণ পরীক্ষা · ৪০ নম্বর (+২ সঠিক, −০.২৫ নেগেটিভ মার্কিং অপশন)'
                        : '15-minute full exam simulation · 40 max marks (+2 correct, −0.25 negative marking)'}
                    </p>
                  </button>
                </div>

                {/* Negative Marking Toggle Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0E1524] px-4 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-100">
                      {isBn
                        ? 'নেগেটিভ মার্কিং (−০.২৫ প্রতিটি ভুলে)'
                        : 'Exam Negative Marking (−0.25 per wrong answer)'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {isBn
                        ? 'আসল SSC GD, KP ও WBP পরীক্ষার মতো স্কোরিং চালু বা বন্ধ করুন।'
                        : 'Toggle realistic SSC GD, KP & WBP negative deduction on wrong attempts.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={negativeMarking}
                    onClick={() => {
                      soundEngine.playTap();
                      setNegativeMarking((prev) => !prev);
                    }}
                    className={`flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      negativeMarking
                        ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>
                      {negativeMarking
                        ? isBn
                          ? 'চালু (−০.২৫)'
                          : 'ON (−0.25)'
                        : isBn
                          ? 'বন্ধ (০)'
                          : 'OFF (0)'}
                    </span>
                  </button>
                </div>
              </section>

              {/* Launch Actions: Solo Practice + Quick Switch to 1v1 Exam Battle */}
              <div className="mt-7 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                <div className="text-xs text-slate-400">
                  {isBn
                    ? `${selectedExamDef.labelBn} · লেভেল ${examLevelInfo.level} (${examLevelInfo.tierLabelBn}) · ${modeCfg.questionCount}টি প্রশ্ন`
                    : `${selectedExamDef.labelEn} · Level ${examLevelInfo.level} (${examLevelInfo.tierLabelEn}) · ${modeCfg.questionCount} Qs`}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setLobbyTab('battle');
                    }}
                    className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-amber-400/60 bg-amber-400/15 px-5 py-3 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-400/25 sm:flex-initial whitespace-nowrap"
                  >
                    <Swords className="h-4 w-4" />
                    <span>{isBn ? '১ বনাম ১ পরীক্ষা যুদ্ধ' : '1v1 Exam Battle'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartSoloExam()}
                    className="flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-xl bg-emerald-400 px-7 py-3 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.3)] transition-transform duration-150 hover:bg-emerald-300 active:scale-[0.98] sm:flex-initial whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>{isBn ? 'অনুশীলন শুরু করুন' : 'Start Practice'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* 1v1 EXAM BATTLE PANEL (4-DIGIT LIVE ROOM CODE + SYNCED SEED DUEL) */
            <section className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-amber-200">
                  {isBn
                    ? '৩. ১ বনাম ১ পরীক্ষা যুদ্ধ — একই ১০ প্রশ্নে (সঠিকতা + গতি স্কোর)'
                    : '3. 1v1 Exam Battle — Exact Same 10 Questions (Accuracy + Speed)'}
                </h2>
                <span className="font-mono-tabular text-xs text-slate-400">
                  {isBn ? 'সঠিক +১০০ · স্পিড বোনাস +৫০ পর্যন্ত' : '+100 Correct · Up to +50 Speed Bonus'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Card A: Live 4-Digit Room Code (PeerJS) */}
                <div className="flex flex-col justify-between rounded-2xl border border-amber-400/35 bg-[#0E1524] p-5">
                  <div>
                    <div className="flex items-center gap-2 text-amber-300">
                      <Users className="h-4 w-4" />
                      <h3 className="font-display text-base font-bold text-slate-50">
                        {isBn ? 'লাইভ ৪-সংখ্যার রুম কোড (রিয়েল-টাইম)' : 'Live 4-Digit Room Code (Real-Time)'}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {isBn
                        ? 'দুই বন্ধু আলাদা ফোনে একই সাথে ১০টি পরীক্ষামূলক প্রশ্নে লড়ুন এবং লাইভ স্কোর দেখুন।'
                        : 'Compete simultaneously on separate devices with live opponent score sync.'}
                    </p>

                    {hostedRoomCode && roomStatus === 'hosting' ? (
                      <div className="mt-4 rounded-xl border border-cyan-400/45 bg-[#090D16] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-400">
                            {isBn ? 'আপনার রুম কোড' : 'Your Room Code'}
                          </span>
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            {isBn ? 'বন্ধুর অপেক্ষায়...' : 'Waiting for friend...'}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-3">
                          <span className="font-mono-tabular text-3xl font-extrabold tracking-[0.2em] text-amber-300">
                            {hostedRoomCode}
                          </span>

                          <button
                            type="button"
                            onClick={async () => {
                              soundEngine.playTap();
                              try {
                                await navigator.clipboard.writeText(
                                  buildExamRoomInviteUrl(hostedRoomCode)
                                );
                                setCopiedRoomCode(true);
                                window.setTimeout(() => setCopiedRoomCode(false), 2000);
                              } catch {
                                setCopiedRoomCode(false);
                              }
                            }}
                            className="flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 hover:border-cyan-400/60"
                          >
                            {copiedRoomCode ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{copiedRoomCode ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'লিংক কপি' : 'Copy Invite')}</span>
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <a
                            href={buildExamRoomWhatsAppUrl(
                              hostedRoomCode,
                              playerName,
                              selectedExam,
                              lang
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => soundEngine.playTap()}
                            className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-300 whitespace-nowrap"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            <span>{isBn ? 'WhatsApp-এ আমন্ত্রণ' : 'Invite via WhatsApp'}</span>
                          </a>

                          <button
                            type="button"
                            onClick={handleCancelExamRoom}
                            className="flex min-h-10 items-center justify-center rounded-xl border border-slate-700 px-3.5 text-xs font-semibold text-slate-300 hover:text-white"
                          >
                            {isBn ? 'বাতিল' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        <button
                          type="button"
                          onClick={handleCreateExamRoom}
                          disabled={roomStatus === 'joining'}
                          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                        >
                          <Swords className="h-4 w-4" />
                          <span>{isBn ? 'নতুন ৪-সংখ্যার রুম তৈরি করুন' : 'Create 4-Digit Exam Room'}</span>
                        </button>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={joinCodeInput}
                            onChange={(e) =>
                              setJoinCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                            placeholder={isBn ? '৪-সংখ্যার কোড' : '4-digit code'}
                            aria-label={isBn ? '৪-সংখ্যার রুম কোড' : '4-digit room code'}
                            className="font-mono-tabular h-11 min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#090D16] px-3.5 text-center text-sm font-bold tracking-[0.25em] text-slate-100 placeholder:tracking-normal placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={joinCodeInput.length !== 4 || roomStatus === 'joining'}
                            onClick={() => handleJoinExamRoom()}
                            className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-cyan-400/60 bg-cyan-400/15 px-4 text-xs font-bold text-cyan-200 hover:bg-cyan-400/25 disabled:opacity-45 whitespace-nowrap"
                          >
                            {roomStatus === 'joining' ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ArrowRight className="h-4 w-4" />
                            )}
                            <span>{isBn ? 'যোগ দিন' : 'Join Room'}</span>
                          </button>
                        </div>

                        {roomError && (
                          <p className="text-xs font-medium text-rose-300" role="alert">
                            {roomError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card B: Synced Seed 1v1 Exam Battle (Play Now & Challenge Friend) */}
                <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/35 bg-[#0E1524] p-5">
                  <div>
                    <div className="flex items-center gap-2 text-cyan-300">
                      <Zap className="h-4 w-4" />
                      <h3 className="font-display text-base font-bold text-slate-50">
                        {isBn ? 'সিঙ্কড সিড ১ বনাম ১ যুদ্ধ (এখনই খেলুন)' : 'Synced Seed 1v1 Battle (Play Now)'}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {isBn
                        ? 'বন্ধু এখন অনলাইনে না থাকলেও আগে ১০টি প্রশ্নে স্কোর সেট করুন, তারপর WhatsApp-এ সিঙ্কড সিড লিংক পাঠান—বন্ধু একই ১০ প্রশ্নে লড়ে বিজয়ী দেখতে পাবেন!'
                        : 'Play your 10-question accuracy + speed run right now and share a Synced Seed link on WhatsApp—your friend plays the exact same 10 questions for a full Winner vs Opponent scorecard.'}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                      <span>{isBn ? '১০টি সিঙ্কড প্রশ্ন' : '10 Synced Questions'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{isBn ? '৩ মিনিট সময়' : '3 Min Clock'}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isBn
                          ? `লেভেল ${examLevelInfo.level} (${examLevelInfo.tierLabelBn})`
                          : `Lv ${examLevelInfo.level} (${examLevelInfo.tierLabelEn})`}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartSeededBattle(null)}
                    className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 text-xs font-bold text-slate-950 transition-transform hover:bg-cyan-300 active:scale-[0.98]"
                  >
                    <Swords className="h-4 w-4" />
                    <span>
                      {isBn ? '১০ প্রশ্নের ১ বনাম ১ শুরু করুন' : 'Start 10-Q Synced Battle'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
        {offlineDialogOpen && (
          <OfflineMultiplayerDialog
            onClose={() => setOfflineDialogOpen(false)}
            onPlayOfflineMock={() => {
              setLobbyTab('solo');
              handleStartSoloExam();
            }}
            onPlayAIBattle={onOpenMindBattle}
            onPlaySoloDrills={handleExitAll}
          />
        )}
      </div>
    );
  }

  /* ============================================================================
   * STAGE 2: ACTIVE EXAM QUIZ / LIVE 1v1 EXAM BATTLE
   * ============================================================================ */
  if (stage === 'playing' && activeQuestion) {
    const subjectDef = getExamSubjectDef(activeQuestion.subject);
    const questionText = isBn ? activeQuestion.questionBn : activeQuestion.questionEn;
    const optionsList = isBn ? activeQuestion.optionsBn : activeQuestion.optionsEn;
    const explanationText = isBn ? activeQuestion.explanationBn : activeQuestion.explanationEn;
    const progressPct = Math.round(((currentIndex + (revealed ? 1 : 0)) / questions.length) * 100);
    const isUrgent = secondsLeft <= 30;
    const isLastQuestion = currentIndex + 1 >= questions.length;

    const myDisplayScore = isBattleRun ? liveBattleSummary.score : liveSoloSummary.score;
    const showOpponentStrip =
      activeRunKind === 'battle-p2p' ||
      (activeRunKind === 'battle-seed' && incomingBattleSeed !== null);

    return (
      <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#080C14] text-slate-100 pt-safe pb-safe touch-manipulation overscroll-y-none select-none">
        <div className="mx-auto flex w-full max-w-3xl flex-col px-4 pt-4 pb-12 sm:px-6 sm:pt-6">
          {/* Top Exam HUD */}
          <header className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  destroyPeer();
                  setStage('lobby');
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0E1524] px-3 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isBn ? 'বের হন' : 'Quit'}</span>
              </button>

              <div className="font-mono-tabular text-xs font-bold text-slate-200">
                {isBn
                  ? `প্রশ্ন ${currentIndex + 1}/${questions.length}`
                  : `Q ${currentIndex + 1}/${questions.length}`}
              </div>

              <span className={`hidden font-mono-tabular text-xs font-semibold sm:inline ${runLevelTier.accent}`}>
                · {isBn ? `লে ${activeRunLevel} (${runLevelTier.labelBn})` : `Lv ${activeRunLevel} (${runLevelTier.labelEn})`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Countdown Timer */}
              <div
                className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 font-mono-tabular text-xs font-bold ${
                  isUrgent
                    ? 'border-rose-400/70 bg-rose-500/15 text-rose-200'
                    : 'border-slate-800 bg-[#0E1524] text-cyan-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{formatClock(secondsLeft)}</span>
              </div>

              {/* Live Score */}
              <div className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0E1524] px-3 font-mono-tabular text-xs font-bold text-emerald-300">
                <Target className="h-3.5 w-3.5" />
                <span>
                  {isBattleRun
                    ? `${myDisplayScore} pts`
                    : `${formatExamScore(myDisplayScore)}/${maxPossibleMarks}`}
                </span>
              </div>

              <LanguageToggle />

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-[#0E1524] text-slate-300 hover:text-white"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-slate-500" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
              </button>
            </div>
          </header>

          {/* 1v1 Live Split Scoreboard HUD */}
          {showOpponentStrip && (
            <div className="mt-3.5 grid grid-cols-2 gap-3 rounded-2xl border border-amber-400/35 bg-[#0E1524] p-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-bold text-cyan-200">{playerName}</span>
                  <span className="font-mono-tabular font-extrabold text-cyan-300">
                    {liveBattleSummary.score}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((liveBattleSummary.score / 1500) * 100))}%` }}
                  />
                </div>
                <div className="mt-1 font-mono-tabular text-[11px] text-slate-400">
                  {liveBattleSummary.correctCount}/{questions.length} · {liveBattleSummary.accuracy}%
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-bold text-amber-200">{opponentBattle.name}</span>
                  <span className="font-mono-tabular font-extrabold text-amber-300">
                    {opponentBattle.score}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((opponentBattle.score / 1500) * 100))}%` }}
                  />
                </div>
                <div className="mt-1 font-mono-tabular text-[11px] text-slate-400">
                  {activeRunKind === 'battle-p2p'
                    ? `${opponentBattle.correctCount}/${opponentBattle.answeredCount} ${
                        opponentBattle.finished ? (isBn ? '· সম্পন্ন' : '· Done') : (isBn ? '· লাইভ' : '· Live')
                      }`
                    : `${opponentBattle.correctCount}/10 · ${isBn ? 'লক্ষ্য স্কোর' : 'Target'}`}
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Question Card */}
          <main className="mt-5 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`font-semibold ${subjectDef.accentClass}`}>
                  {isBn ? subjectDef.shortBn : subjectDef.shortEn}
                </span>
                <span aria-hidden="true">·</span>
                <span>{isBn ? selectedExamDef.labelBn : selectedExamDef.labelEn}</span>
              </div>
              <span className="font-mono-tabular">
                {isBattleRun
                  ? isBn
                    ? '১ বনাম ১ · +১০০ ও স্পিড'
                    : '1v1 · +100 & Speed'
                  : negativeMarking
                    ? '+2 / −0.25'
                    : '+2 / 0'}
              </span>
            </div>

            <h2 className="font-display mt-4 text-lg leading-snug font-bold text-slate-50 sm:text-xl">
              {questionText}
            </h2>

            {/* 4 Options */}
            <div className="mt-6 grid grid-cols-1 gap-3">
              {optionsList.map((optText, idx) => {
                const isSelected = currentSelection === idx;
                const isRightOption = idx === activeQuestion.correctIndex;

                let stateClasses =
                  'border-slate-800 bg-[#090D16] text-slate-100 hover:border-cyan-400/60 hover:bg-[#111A2D]';
                if (revealed) {
                  if (isRightOption) {
                    stateClasses = 'border-emerald-400/80 bg-emerald-500/15 text-emerald-100';
                  } else if (isSelected && !isRightOption) {
                    stateClasses = 'border-rose-400/80 bg-rose-500/15 text-rose-100';
                  } else {
                    stateClasses = 'border-slate-800/60 bg-[#090D16]/60 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={revealed}
                    onClick={() => handleChooseOption(idx)}
                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all duration-150 active:scale-[0.99] disabled:cursor-default ${stateClasses}`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono-tabular text-xs font-bold ${
                          revealed && isRightOption
                            ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                            : revealed && isSelected && !isRightOption
                              ? 'border-rose-400 bg-rose-400 text-slate-950'
                              : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="leading-snug">{optText}</span>
                    </div>

                    {revealed && isRightOption && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    )}
                    {revealed && isSelected && !isRightOption && (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Step-by-Step Solution Panel */}
            {revealed && (
              <div className="animate-lumen-enter mt-5 rounded-xl border border-cyan-400/35 bg-[#090D16] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      currentSelection === activeQuestion.correctIndex
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {currentSelection === activeQuestion.correctIndex
                      ? isBattleRun && lastBattleGain
                        ? isBn
                          ? `সঠিক উত্তর! +${lastBattleGain.points} পয়েন্ট (+${lastBattleGain.speedBonus} স্পিড বোনাস)`
                          : `Correct! +${lastBattleGain.points} pts (+${lastBattleGain.speedBonus} speed bonus)`
                        : isBn
                          ? 'সঠিক উত্তর! (+২ নম্বর)'
                          : 'Correct Answer! (+2 Marks)'
                      : isBattleRun
                        ? isBn
                          ? `ভুল উত্তর (০ পয়েন্ট) · সঠিক: ${OPTION_LETTERS[activeQuestion.correctIndex]}`
                          : `Incorrect (0 pts) · Correct: ${OPTION_LETTERS[activeQuestion.correctIndex]}`
                        : isBn
                          ? `ভুল উত্তর (${negativeMarking ? '−০.২৫ নম্বর' : '০ নম্বর'}) · সঠিক: ${OPTION_LETTERS[activeQuestion.correctIndex]}`
                          : `Incorrect (${negativeMarking ? '−0.25 Marks' : '0 Marks'}) · Correct: ${OPTION_LETTERS[activeQuestion.correctIndex]}`}
                  </span>
                  <span className="text-[11px] font-semibold text-cyan-300">
                    {isBn ? 'ধাপে ধাপে সমাধান' : 'Step-by-Step Solution'}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">{explanationText}</p>
              </div>
            )}

            {/* Bottom Controls */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              {!revealed ? (
                <>
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:border-slate-600 hover:text-white whitespace-nowrap"
                  >
                    <SkipForward className="h-4 w-4" />
                    <span>{isBn ? 'এড়িয়ে যান (০)' : 'Skip Question (0)'}</span>
                  </button>

                  {!isBattleRun && (
                    <button
                      type="button"
                      onClick={() => finalizeExam(answers, elapsedSeconds)}
                      className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-400 hover:border-slate-700 hover:text-slate-200 whitespace-nowrap"
                    >
                      <span>{isBn ? 'এখনই জমা দিন' : 'Submit Early'}</span>
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleAdvanceNext}
                  className="ml-auto flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-transform hover:bg-cyan-300 active:scale-[0.98] sm:w-auto whitespace-nowrap"
                >
                  <span>
                    {isLastQuestion
                      ? isBattleRun
                        ? isBn
                          ? '১ বনাম ১ ফলাফল দেখুন'
                          : 'View 1v1 Battle Result'
                        : isBn
                          ? 'ফলাফল ও স্কোরকার্ড দেখুন'
                          : 'Finish & View Scorecard'
                      : isBn
                        ? 'পরবর্তী প্রশ্ন'
                        : 'Next Question'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </main>
        </div>
      </div>
    );
  }

  /* ============================================================================
   * STAGE 3: RESULT SCORECARD (SOLO OR 1v1 WINNER VS OPPONENT COMPARISON CARD)
   * ============================================================================ */
  const filteredReviewItems = questions
    .map((q, idx) => ({
      q,
      idx,
      record: answers.find((a) => a.questionIndex === idx) ?? null,
    }))
    .filter((item) => {
      if (reviewFilter === 'wrong') {
        return !item.record || !item.record.isCorrect;
      }
      return true;
    });

  const hasKnownOpponentScore =
    activeRunKind === 'battle-p2p' ||
    (activeRunKind === 'battle-seed' && incomingBattleSeed !== null);

  const myBattleScore = liveBattleSummary.score;
  const oppBattleScore = opponentBattle.score;
  const battleVerdict: 'win' | 'loss' | 'tie' | 'waiting' = !hasKnownOpponentScore
    ? 'waiting'
    : activeRunKind === 'battle-p2p' && !opponentBattle.finished
      ? 'waiting'
      : myBattleScore > oppBattleScore
        ? 'win'
        : myBattleScore < oppBattleScore
          ? 'loss'
          : 'tie';

  const beatSoloChallenge =
    !isBattleRun && activeChallenge !== null && liveSoloSummary.score > activeChallenge.targetScore;
  const tiedSoloChallenge =
    !isBattleRun && activeChallenge !== null && liveSoloSummary.score === activeChallenge.targetScore;

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#080C14] text-slate-100 pt-safe">
      <div className="mx-auto flex w-full max-w-4xl flex-col px-4 pt-4 pb-nav-safe sm:px-8 sm:pt-7">
        {/* Top Row */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleExitAll}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-800 bg-[#0E1524] px-3.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 text-cyan-300" />
            <span>{isBn ? 'হোম ড্যাশবোর্ড' : 'Home Dashboard'}</span>
          </button>

          <div className="flex items-center gap-2">
            <span className={`font-mono-tabular text-xs font-bold ${examLevelInfo.tierAccentClass}`}>
              {isBn
                ? `এক্সাম লেভেল ${examLevelInfo.level} · ${examLevelInfo.tierLabelBn}`
                : `Exam Lv ${examLevelInfo.level} · ${examLevelInfo.tierLabelEn}`}
            </span>
            <LanguageToggle />
          </div>
        </header>

        {/* 1v1 WINNER VS OPPONENT COMPARISON CARD OR SOLO SCORECARD */}
        {isBattleRun ? (
          <section className="mt-5 rounded-2xl border border-amber-400/45 bg-gradient-to-br from-[#161528] via-[#0E1524] to-[#0B1B24] p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-amber-300">
                  {isBn
                    ? `১ বনাম ১ পরীক্ষা যুদ্ধ · ${selectedExamDef.labelBn} · ১০ সিঙ্কড প্রশ্ন`
                    : `1v1 Exam Battle · ${selectedExamDef.labelEn} · 10 Synced Questions`}
                </p>
                <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-50 sm:text-3xl">
                  {battleVerdict === 'win'
                    ? isBn
                      ? '🏆 বিজয়! আপনি জিতেছেন!'
                      : '🏆 Victory! You Won the Exam Battle!'
                    : battleVerdict === 'loss'
                      ? isBn
                        ? `⚔️ ${opponentBattle.name} এগিয়ে আছেন!`
                        : `⚔️ ${opponentBattle.name} Won This Battle`
                      : battleVerdict === 'tie'
                        ? isBn
                          ? '🤝 সমান স্কোরে ড্র!'
                          : '🤝 Dead Heat — It’s a Tie!'
                        : activeRunKind === 'battle-p2p'
                          ? isBn
                            ? '⏳ প্রতিদ্বন্দ্বী শেষ করার অপেক্ষায়...'
                            : '⏳ Waiting for Opponent to Finish...'
                          : isBn
                            ? '⚡ স্কোর লক হয়েছে — এবার বন্ধুকে চ্যালেঞ্জ পাঠান!'
                            : '⚡ Score Locked — Send Synced Seed to Your Friend!'}
                </h1>
                <p className="mt-1 text-xs text-slate-300">
                  {isBn
                    ? `প্রোফাইলে +${lastXpEarned} XP যোগ হয়েছে · বর্তমান এক্সাম লেভেল: ${examLevelInfo.level} (${examLevelInfo.tierLabelBn})`
                    : `+${lastXpEarned} XP credited to Player Profile · Current Exam Level: ${examLevelInfo.level} (${examLevelInfo.tierLabelEn})`}
                </p>
              </div>

              <div className="flex items-center gap-2 font-mono-tabular text-sm font-bold text-amber-300">
                <Award className="h-5 w-5" />
                <span>+{lastXpEarned} XP</span>
              </div>
            </div>

            {/* Side-by-Side Winner vs Opponent Comparison Grid */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Local Player Card */}
              <div
                className={`rounded-2xl border p-5 ${
                  battleVerdict === 'win'
                    ? 'border-emerald-400/70 bg-emerald-500/10'
                    : 'border-cyan-400/40 bg-[#090D16]/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display truncate text-base font-bold text-slate-50">
                    {playerName} ({isBn ? 'আপনি' : 'You'})
                  </span>
                  {battleVerdict === 'win' && (
                    <span className="text-xs font-extrabold text-emerald-300">
                      {isBn ? 'বিজয়ী' : 'WINNER'}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-4xl font-extrabold text-cyan-300">
                    {liveBattleSummary.score}
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-400">pts</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3 text-xs">
                  <div>
                    <span className="text-slate-400">{isBn ? 'সঠিক উত্তর' : 'Correct'}</span>
                    <div className="font-mono-tabular mt-0.5 text-sm font-bold text-slate-100">
                      {liveBattleSummary.correctCount}/10 ({liveBattleSummary.accuracy}%)
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">{isBn ? 'স্পিড বোনাস' : 'Speed Bonus'}</span>
                    <div className="font-mono-tabular mt-0.5 text-sm font-bold text-amber-300">
                      +{liveBattleSummary.speedBonus} pts
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">{isBn ? 'সময়' : 'Time Taken'}</span>
                    <div className="font-mono-tabular mt-0.5 text-sm font-bold text-slate-200">
                      {formatClock(elapsedSeconds)}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">{isBn ? 'ভুল/বাকি' : 'Missed'}</span>
                    <div className="font-mono-tabular mt-0.5 text-sm font-bold text-rose-300">
                      {liveBattleSummary.wrongCount + liveBattleSummary.skippedCount}
                    </div>
                  </div>
                </div>
              </div>

              {/* Opponent Card */}
              <div
                className={`rounded-2xl border p-5 ${
                  battleVerdict === 'loss'
                    ? 'border-amber-400/70 bg-amber-500/10'
                    : 'border-slate-800 bg-[#090D16]/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display truncate text-base font-bold text-slate-50">
                    {hasKnownOpponentScore
                      ? opponentBattle.name
                      : isBn
                        ? 'প্রতিদ্বন্দ্বীর অপেক্ষায়'
                        : 'Awaiting Opponent'}
                  </span>
                  {battleVerdict === 'loss' && (
                    <span className="text-xs font-extrabold text-amber-300">
                      {isBn ? 'বিজয়ী' : 'WINNER'}
                    </span>
                  )}
                </div>

                {hasKnownOpponentScore ? (
                  <>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="font-mono-tabular text-4xl font-extrabold text-amber-300">
                        {opponentBattle.score}
                      </span>
                      <span className="font-mono-tabular text-xs text-slate-400">pts</span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3 text-xs">
                      <div>
                        <span className="text-slate-400">{isBn ? 'সঠিক উত্তর' : 'Correct'}</span>
                        <div className="font-mono-tabular mt-0.5 text-sm font-bold text-slate-100">
                          {opponentBattle.correctCount}/10 ({opponentBattle.accuracy}%)
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">{isBn ? 'স্পিড বোনাস' : 'Speed Bonus'}</span>
                        <div className="font-mono-tabular mt-0.5 text-sm font-bold text-amber-300">
                          +{opponentBattle.speedBonus} pts
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">{isBn ? 'সময়' : 'Time Taken'}</span>
                        <div className="font-mono-tabular mt-0.5 text-sm font-bold text-slate-200">
                          {opponentBattle.finished
                            ? formatClock(opponentBattle.timeTakenSec)
                            : isBn
                              ? 'খেলছেন...'
                              : 'Playing...'}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">{isBn ? 'স্ট্যাটাস' : 'Status'}</span>
                        <div className="mt-0.5 text-sm font-bold text-cyan-300">
                          {opponentBattle.finished
                            ? isBn
                              ? 'সম্পন্ন'
                              : 'Finished'
                            : `${opponentBattle.answeredCount}/10`}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 space-y-2 text-xs leading-relaxed text-slate-400">
                    <p>
                      {isBn
                        ? 'নিচের WhatsApp বাটনে ক্লিক করে এই ১০টি সিঙ্কড প্রশ্নের লিংক বন্ধুকে পাঠান। বন্ধু খেললেই এই তুলনা কার্ডে চূড়ান্ত বিজয়ী দেখা যাবে!'
                        : 'Tap the WhatsApp button below to send this exact 10-question Synced Seed to your friend. Once they finish, both scores compare side-by-side!'}
                    </p>
                    <p className="font-mono-tabular text-cyan-300">
                      {isBn ? `সিঙ্কড সিড: ${activeSeed}` : `Synced Seed: ${activeSeed}`}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Incoming Live Rematch Prompt */}
            {rematchStatus === 'incoming' && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-3">
                <span className="text-xs font-bold text-emerald-200">
                  {isBn
                    ? `${opponentBattle.name} রিম্যাচ খেলতে চান!`
                    : `${opponentBattle.name} requested a live rematch!`}
                </span>
                <button
                  type="button"
                  onClick={handleAcceptBattleRematch}
                  className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
                >
                  {isBn ? 'রিম্যাচ গ্রহণ করুন' : 'Accept Rematch'}
                </button>
              </div>
            )}

            {/* Battle Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-5">
              <a
                href={activeWhatsAppShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => soundEngine.playTap()}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition-transform hover:bg-emerald-300 active:scale-[0.98] whitespace-nowrap"
              >
                <Share2 className="h-4 w-4" />
                <span>
                  {isBn
                    ? 'বন্ধুকে ১ বনাম ১ চ্যালেঞ্জ পাঠান (WhatsApp)'
                    : 'Share 1v1 Battle on WhatsApp'}
                </span>
              </a>

              <button
                type="button"
                onClick={handleCopyChallengeLink}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 whitespace-nowrap"
              >
                {copiedLink ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>
                  {copiedLink
                    ? isBn
                      ? 'লিংক কপি হয়েছে!'
                      : 'Link Copied!'
                    : isBn
                      ? 'সিড লিংক কপি'
                      : 'Copy Synced Link'}
                </span>
              </button>

              <button
                type="button"
                disabled={rematchStatus === 'waiting'}
                onClick={handleRequestBattleRematch}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {rematchStatus === 'waiting'
                    ? isBn
                      ? 'অপেক্ষায়...'
                      : 'Waiting...'
                    : isBn
                      ? 'রিম্যাচ খেলুন'
                      : 'Play Rematch'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  destroyPeer();
                  setStage('lobby');
                }}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0E1524] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap"
              >
                <span>{isBn ? 'লবিতে ফিরুন' : 'Back to Exam Lobby'}</span>
              </button>
            </div>
          </section>
        ) : (
          /* SOLO SCORECARD */
          <section className="mt-5 rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-[#0F1B30] via-[#0E1524] to-[#0B1721] p-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <p className="text-xs font-semibold text-emerald-300">
                  {isBn
                    ? `${selectedExamDef.labelBn} · লেভেল ${activeRunLevel} (${runLevelTier.labelBn}) · ${selectedMode === 'mock' ? '২০-প্রশ্নের মক টেস্ট' : '১০-প্রশ্নের স্প্রিন্ট'}`
                    : `${selectedExamDef.labelEn} · Level ${activeRunLevel} (${runLevelTier.labelEn}) · ${selectedMode === 'mock' ? '20-Question Mock Test' : '10-Question Sprint'}`}
                </p>
                <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-50 sm:text-3xl">
                  {isBn ? 'পরীক্ষা সম্পন্ন হয়েছে!' : 'Exam Practice Complete!'}
                </h1>
                <p className="mt-1.5 text-sm text-slate-300">
                  {isBn
                    ? `আপনার প্রোফাইলে +${lastXpEarned} XP যোগ করা হয়েছে এবং সেরা স্কোর সংরক্ষিত হয়েছে।`
                    : `+${lastXpEarned} XP credited to your Player Profile and stats saved locally.`}
                </p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-mono-tabular text-4xl font-extrabold text-cyan-300 sm:text-5xl">
                  {formatExamScore(liveSoloSummary.score)}
                </span>
                <span className="font-mono-tabular text-base font-semibold text-slate-400">
                  / {maxPossibleMarks}
                </span>
              </div>
            </div>

            {activeChallenge && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm">
                <div className="flex items-center gap-2 font-bold text-amber-200">
                  <Trophy className="h-4 w-4" />
                  <span>
                    {beatSoloChallenge
                      ? isBn
                        ? `অভিনন্দন! আপনি ${activeChallenge.challengerName}-কে হারিয়েছেন!`
                        : `Victory! You beat ${activeChallenge.challengerName}'s score!`
                      : tiedSoloChallenge
                        ? isBn
                          ? `ড্র হয়েছে! ${activeChallenge.challengerName}-এর সমান স্কোর।`
                          : `It's a Tie with ${activeChallenge.challengerName}!`
                        : isBn
                          ? `${activeChallenge.challengerName} এগিয়ে আছেন (${formatExamScore(activeChallenge.targetScore)}) — আবার চেষ্টা করুন!`
                          : `${activeChallenge.challengerName} leads with ${formatExamScore(activeChallenge.targetScore)} — try again!`}
                  </span>
                </div>
                <span className="font-mono-tabular text-xs text-slate-300">
                  {playerName}: {formatExamScore(liveSoloSummary.score)} vs{' '}
                  {activeChallenge.challengerName}: {formatExamScore(activeChallenge.targetScore)}
                </span>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-5 sm:grid-cols-5">
              <div>
                <div className="text-xs text-slate-400">{isBn ? 'সঠিকতা' : 'Accuracy'}</div>
                <div className="font-mono-tabular mt-1 text-xl font-bold text-emerald-300">
                  {liveSoloSummary.accuracy}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{isBn ? 'সঠিক' : 'Correct'}</div>
                <div className="font-mono-tabular mt-1 text-xl font-bold text-slate-50">
                  {liveSoloSummary.correctCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{isBn ? 'ভুল' : 'Wrong'}</div>
                <div className="font-mono-tabular mt-1 text-xl font-bold text-rose-300">
                  {liveSoloSummary.wrongCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{isBn ? 'সময়' : 'Time Taken'}</div>
                <div className="font-mono-tabular mt-1 text-xl font-bold text-slate-100">
                  {formatClock(elapsedSeconds)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{isBn ? 'অর্জিত XP' : 'Profile XP'}</div>
                <div className="font-mono-tabular mt-1 flex items-center gap-1 text-xl font-bold text-amber-300">
                  <Award className="h-4 w-4" />
                  <span>+{lastXpEarned}</span>
                </div>
              </div>
            </div>

            {subjectBreakdown.length > 0 && (
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-5 sm:grid-cols-2">
                {subjectBreakdown.map((item) => (
                  <div key={item.subject} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">
                        {isBn ? item.def.shortBn : item.def.shortEn}
                      </span>
                      <span className="font-mono-tabular text-slate-400">
                        {item.correct}/{item.total} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-cyan-400"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-5">
              <a
                href={activeWhatsAppShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => soundEngine.playTap()}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition-transform hover:bg-emerald-300 active:scale-[0.98] whitespace-nowrap"
              >
                <Share2 className="h-4 w-4" />
                <span>
                  {isBn
                    ? 'বন্ধুকে পরীক্ষা চ্যালেঞ্জ পাঠান (WhatsApp)'
                    : 'Challenge Friend in Exam Quiz'}
                </span>
              </a>

              <button
                type="button"
                onClick={handleCopyChallengeLink}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white whitespace-nowrap"
              >
                {copiedLink ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>
                  {copiedLink
                    ? isBn
                      ? 'লিংক কপি হয়েছে!'
                      : 'Link Copied!'
                    : isBn
                      ? 'লিংক কপি করুন'
                      : 'Copy Quiz Link'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveChallenge(null);
                  handleStartSoloExam();
                }}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isBn ? 'নতুন র‍্যান্ডম টেস্ট' : 'New Random Test'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setStage('lobby');
                }}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0E1524] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
              >
                <span>{isBn ? 'পরীক্ষা পরিবর্তন' : 'Change Exam / Mode'}</span>
              </button>
            </div>
          </section>
        )}

        {/* Detailed Step-by-Step Solution Review */}
        <section className="mt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-100">
              {isBn ? 'বিস্তারিত সমাধান ও ব্যাখ্যা' : 'Answer Key & Step-by-Step Solutions'}
            </h2>

            <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0E1524] p-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setReviewFilter('all');
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  reviewFilter === 'all'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {isBn ? `সব (${questions.length})` : `All (${questions.length})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setReviewFilter('wrong');
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  reviewFilter === 'wrong'
                    ? 'bg-rose-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {isBn
                  ? `ভুল/বাকি (${
                      isBattleRun
                        ? liveBattleSummary.wrongCount + liveBattleSummary.skippedCount
                        : liveSoloSummary.wrongCount + liveSoloSummary.skippedCount
                    })`
                  : `Missed (${
                      isBattleRun
                        ? liveBattleSummary.wrongCount + liveBattleSummary.skippedCount
                        : liveSoloSummary.wrongCount + liveSoloSummary.skippedCount
                    })`}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {filteredReviewItems.length === 0 ? (
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5 text-center text-sm font-medium text-emerald-200">
                {isBn
                  ? 'অসাধারণ! এই টেস্টে আপনার একটিও ভুল বা বাকি প্রশ্ন নেই!'
                  : 'Perfect run! You have zero missed or wrong questions in this test.'}
              </div>
            ) : (
              filteredReviewItems.map(({ q, idx, record }) => {
                const qText = isBn ? q.questionBn : q.questionEn;
                const opts = isBn ? q.optionsBn : q.optionsEn;
                const exp = isBn ? q.explanationBn : q.explanationEn;
                const subDef = getExamSubjectDef(q.subject);
                const isCorrect = Boolean(record?.isCorrect);
                const isSkipped = !record || record.selectedIndex === null;

                return (
                  <article
                    key={`${q.id}-${idx}`}
                    className="rounded-2xl border border-slate-800/90 bg-[#0E1524] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="font-mono-tabular font-bold text-slate-200">
                          Q{idx + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={subDef.accentClass}>
                          {isBn ? subDef.shortBn : subDef.shortEn}
                        </span>
                      </div>

                      <span
                        className={`font-semibold ${
                          isCorrect
                            ? 'text-emerald-300'
                            : isSkipped
                              ? 'text-slate-400'
                              : 'text-rose-300'
                        }`}
                      >
                        {isCorrect
                          ? isBattleRun
                            ? `+${record?.battlePoints ?? 100} pts`
                            : isBn
                              ? 'সঠিক (+২)'
                              : 'Correct (+2)'
                          : isSkipped
                            ? isBn
                              ? 'এড়িয়ে যাওয়া (০)'
                              : 'Skipped (0)'
                            : isBattleRun
                              ? isBn
                                ? 'ভুল (০)'
                                : 'Wrong (0)'
                              : isBn
                                ? `ভুল (${negativeMarking ? '−০.২৫' : '০'})`
                                : `Wrong (${negativeMarking ? '−0.25' : '0'})`}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-semibold text-slate-100">{qText}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                      {!isSkipped && record && record.selectedIndex !== null && !isCorrect && (
                        <span className="text-rose-300">
                          {isBn ? 'আপনার উত্তর:' : 'Your answer:'}{' '}
                          <strong>
                            {OPTION_LETTERS[record.selectedIndex]}. {opts[record.selectedIndex]}
                          </strong>
                        </span>
                      )}
                      <span className="text-emerald-300">
                        {isBn ? 'সঠিক উত্তর:' : 'Correct answer:'}{' '}
                        <strong>
                          {OPTION_LETTERS[q.correctIndex]}. {opts[q.correctIndex]}
                        </strong>
                      </span>
                    </div>

                    <p className="mt-2.5 border-t border-slate-800/80 pt-2.5 text-xs leading-relaxed text-slate-300">
                      <strong className="text-cyan-300">
                        {isBn ? 'সমাধান:' : 'Solution:'}
                      </strong>{' '}
                      {exp}
                    </p>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
