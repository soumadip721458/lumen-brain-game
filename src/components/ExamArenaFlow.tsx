import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Globe,
  GraduationCap,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  SkipForward,
  Swords,
  Target,
  Trash2,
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
  EXAM_BATTLE_DURATION_SECONDS,
  EXAM_BATTLE_QUESTION_COUNT,
  EXAM_MODE_CONFIG,
  EXAM_SUBJECTS,
  EXAM_TARGETS,
  ExamBattleSeedPayload,
  ExamBattleSnapshot,
  ExamChallengePayload,
  ExamModeId,
  ExamQuestion,
  ExamSubjectId,
  ExamTargetId,
  GK_TOPICS,
  GkTopicId,
  GroupExamPeerMessage,
  GroupParticipantSnapshot,
  GroupRoomFormat,
  GroupSubjectScore,
  LiveCurrentAffairsCache,
  MATH_CHAPTERS,
  MAX_GROUP_ROOM_PARTICIPANTS,
  MathChapterId,
  OfficialSectionSubject,
  PEER_EXAM_ROOM_PREFIX,
  buildExamBattleSeedUrl,
  buildExamBattleWhatsAppUrl,
  buildExamChallengeUrl,
  buildExamRoomInviteUrl,
  buildExamRoomWhatsAppUrl,
  buildExamWhatsAppShareUrl,
  calculateExamBattleQuestionScore,
  computeExamLevelInfo,
  computeSubjectWiseBreakdown,
  fetchAndCacheLiveCurrentAffairs,
  generateExamPaper,
  generateOfficialExamPaper,
  getCachedLiveCurrentAffairs,
  getCategoryCoverageStats,
  getExamSubjectDef,
  getExamTargetDef,
  getGkTopicDef,
  getMathChapterDef,
  getOfficialExamPattern,
  getQuestionSignature,
  markExamQuestionsSeen,
  sortGroupLeaderboard,
  validateGroupExamPeerMessage,
} from '../utils/examBank';
import { generateSeedCode } from '../utils/rng';
import {
  SlidingWindowRateLimiter,
  secureRandomToken,
} from '../utils/security';
import { soundEngine } from '../utils/sound';
import { GroupExamLeaderboard, SubjectWiseScorecard } from './ExamGroupLeaderboard';
import { ExamQuestionPalette } from './ExamQuestionPalette';
import { LanguageToggle } from './LanguageToggle';
import { OfflineMultiplayerDialog } from './OfflineMultiplayerDialog';

export type ExamArenaStage = 'lobby' | 'playing' | 'result';
type LobbyModeTab = 'solo' | 'battle';
type ActiveRunKind = 'solo' | 'group-p2p' | 'battle-seed';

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

function createInitialParticipant(
  id: string,
  name: string,
  isHost: boolean,
  totalQuestions: number,
  maxMarks: number
): GroupParticipantSnapshot {
  return {
    id,
    name: name.trim() || (isHost ? 'Host' : 'Candidate'),
    isHost,
    score: 0,
    maxMarks,
    correctCount: 0,
    wrongCount: 0,
    answeredCount: 0,
    totalQuestions,
    accuracy: 0,
    speedBonus: 0,
    timeTakenSec: 0,
    finished: false,
    subjectScores: [],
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
    () => initialBattleSeed?.examId ?? initialChallenge?.examId ?? 'agniveer-gd'
  );
  const [selectedSubject, setSelectedSubject] = useState<ExamSubjectId>(
    () => initialBattleSeed?.subjectId ?? initialChallenge?.subjectId ?? 'all'
  );
  const [selectedMathChapter, setSelectedMathChapter] = useState<MathChapterId>('all');
  const [selectedGkTopic, setSelectedGkTopic] = useState<GkTopicId>('all');
  const [liveCaCache, setLiveCaCache] = useState<LiveCurrentAffairsCache>(() =>
    getCachedLiveCurrentAffairs()
  );
  const [syncingLiveCa, setSyncingLiveCa] = useState<boolean>(false);
  const [selectedMode, setSelectedMode] = useState<ExamModeId>(
    () => initialChallenge?.mode ?? 'official'
  );
  const [negativeMarking, setNegativeMarking] = useState<boolean>(() =>
    initialChallenge
      ? initialChallenge.negativeMarking
      : EXAM_MODE_CONFIG.official.defaultNegativeMarking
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
  const [secondsLeft, setSecondsLeft] = useState<number>(3600);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // CBT Official Full Mock state (Question Palette, Mark for Review, Editable Selections)
  const [cbtSelections, setCbtSelections] = useState<Map<number, number>>(() => new Map());
  const [markedForReview, setMarkedForReview] = useState<Set<number>>(() => new Set());
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState<boolean>(false);
  const [liveLeaderboardOpen, setLiveLeaderboardOpen] = useState<boolean>(false);

  // Multi-Player Group Exam Room (PeerJS Star Topology, 2–30 candidates)
  const localParticipantIdRef = useRef<string>(
    `p-${secureRandomToken('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 8)}`
  );
  const [groupRoomFormat, setGroupRoomFormat] = useState<GroupRoomFormat>('official');
  const [activeGroupFormat, setActiveGroupFormat] = useState<GroupRoomFormat>('official');
  const [hostedRoomCode, setHostedRoomCode] = useState<string | null>(null);
  const [joinedRoomCode, setJoinedRoomCode] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState<string>(initialRoomCode ?? '');
  const [roomRole, setRoomRole] = useState<'none' | 'host' | 'guest'>('none');
  const [roomStatus, setRoomStatus] = useState<
    'idle' | 'hosting' | 'joining' | 'waiting-guest' | 'connected' | 'error'
  >('idle');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [p2pConnected, setP2pConnected] = useState<boolean>(false);
  const [groupParticipants, setGroupParticipants] = useState<GroupParticipantSnapshot[]>([]);
  const [opponentBattle, setOpponentBattle] = useState<ExamBattleSnapshot>(() =>
    createEmptyBattleSnapshot('Opponent')
  );
  const [copiedRoomCode, setCopiedRoomCode] = useState<boolean>(false);

  // Result state
  const [lastXpEarned, setLastXpEarned] = useState<number>(0);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [reviewSectionFilter, setReviewSectionFilter] = useState<'all' | OfficialSectionSubject>('all');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [coverageTick, setCoverageTick] = useState<number>(0);

  // Refs
  const completedRef = useRef<boolean>(false);
  const questionStartMsRef = useRef<number>(Date.now());
  const peerRef = useRef<Peer | null>(null);
  const guestConnRef = useRef<DataConnection | null>(null);
  const hostConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const hostPeerLimitersRef = useRef<Map<string, SlidingWindowRateLimiter>>(new Map());
  const groupParticipantsRef = useRef<Map<string, GroupParticipantSnapshot>>(new Map());
  const roomStartedRef = useRef<boolean>(false);
  const groupSharedSeedRef = useRef<string>('');
  const joinTimeoutRef = useRef<number | null>(null);
  const selectedExamRef = useRef<ExamTargetId>(selectedExam);
  const selectedSubjectRef = useRef<ExamSubjectId>(selectedSubject);
  const groupRoomFormatRef = useRef<GroupRoomFormat>(groupRoomFormat);
  const negativeMarkingRef = useRef<boolean>(negativeMarking);
  const hostedRoomCodeRef = useRef<string | null>(hostedRoomCode);
  const roomRoleRef = useRef<'none' | 'host' | 'guest'>(roomRole);
  const playerNameRef = useRef<string>(playerName);
  const langRef = useRef(lang);
  const inboundLimiterRef = useRef<SlidingWindowRateLimiter>(
    new SlidingWindowRateLimiter(30, 3000)
  );
  const roomActionLimiterRef = useRef<SlidingWindowRateLimiter>(
    new SlidingWindowRateLimiter(6, 30_000, 1200)
  );

  const examLevelInfo = useMemo(() => computeExamLevelInfo(examStats), [examStats]);
  const examLevelRef = useRef<number>(examLevelInfo.level);

  useEffect(() => {
    selectedExamRef.current = selectedExam;
    selectedSubjectRef.current = selectedSubject;
    groupRoomFormatRef.current = groupRoomFormat;
    negativeMarkingRef.current = negativeMarking;
    hostedRoomCodeRef.current = hostedRoomCode;
    roomRoleRef.current = roomRole;
    playerNameRef.current = playerName;
    langRef.current = lang;
    examLevelRef.current = examLevelInfo.level;
  }, [
    examLevelInfo.level,
    groupRoomFormat,
    hostedRoomCode,
    lang,
    negativeMarking,
    playerName,
    roomRole,
    selectedExam,
    selectedSubject,
  ]);

  useEffect(() => {
    onStageChange?.(stage);
  }, [stage, onStageChange]);

  // Offline-first hybrid sync: when online & Current Affairs (2026) is open, silently refresh cache
  useEffect(() => {
    if (selectedSubject !== 'gk' || selectedGkTopic !== 'current-affairs-2026') return;
    let active = true;
    setSyncingLiveCa(true);
    void fetchAndCacheLiveCurrentAffairs(false)
      .then((res) => {
        if (!active) return;
        setLiveCaCache(res.cache);
        if (res.updated) {
          setCoverageTick((t) => t + 1);
        }
      })
      .finally(() => {
        if (active) setSyncingLiveCa(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSubject, selectedGkTopic]);

  const handleRefreshLiveCurrentAffairs = useCallback(() => {
    if (syncingLiveCa) return;
    soundEngine.playTap();
    setSyncingLiveCa(true);
    void fetchAndCacheLiveCurrentAffairs(true)
      .then((res) => {
        setLiveCaCache(res.cache);
        if (res.updated) {
          setCoverageTick((t) => t + 1);
        }
      })
      .finally(() => {
        setSyncingLiveCa(false);
      });
  }, [syncingLiveCa]);

  const categoryCoverage = useMemo(
    () =>
      getCategoryCoverageStats(
        selectedExam,
        selectedSubject,
        selectedSubject === 'gk' ? selectedGkTopic : 'all'
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedExam, selectedSubject, selectedGkTopic, coverageTick]
  );

  const clearJoinTimeout = useCallback(() => {
    if (joinTimeoutRef.current !== null) {
      window.clearTimeout(joinTimeoutRef.current);
      joinTimeoutRef.current = null;
    }
  }, []);

  const destroyPeer = useCallback(() => {
    clearJoinTimeout();
    if (guestConnRef.current) {
      try {
        guestConnRef.current.close();
      } catch {
        // Ignore close errors
      }
      guestConnRef.current = null;
    }
    hostConnsRef.current.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore close errors
      }
    });
    hostConnsRef.current.clear();
    hostPeerLimitersRef.current.clear();
    groupParticipantsRef.current.clear();
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // Ignore destroy errors
      }
      peerRef.current = null;
    }
    roomStartedRef.current = false;
    groupSharedSeedRef.current = '';
    inboundLimiterRef.current.reset();
    setP2pConnected(false);
    setRoomRole('none');
    setHostedRoomCode(null);
    setJoinedRoomCode(null);
    setGroupParticipants([]);
  }, [clearJoinTimeout]);

  useEffect(() => {
    return () => {
      destroyPeer();
    };
  }, [destroyPeer]);

  const broadcastFromHost = useCallback((msg: GroupExamPeerMessage) => {
    hostConnsRef.current.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          // Ignore transient send error
        }
      }
    });
  }, []);

  const sendToHost = useCallback((msg: GroupExamPeerMessage) => {
    const conn = guestConnRef.current;
    if (!conn || !conn.open) return;
    try {
      conn.send(msg);
    } catch {
      // Ignore transient send error
    }
  }, []);

  const syncHostRosterState = useCallback(
    (broadcastType: 'GROUP_ROSTER' | 'GROUP_LEADERBOARD') => {
      const sorted = sortGroupLeaderboard(Array.from(groupParticipantsRef.current.values()));
      setGroupParticipants(sorted);
      if (broadcastType === 'GROUP_LEADERBOARD') {
        broadcastFromHost({
          type: 'GROUP_LEADERBOARD',
          participants: sorted,
        });
      } else {
        broadcastFromHost({
          type: 'GROUP_ROSTER',
          roomCode: hostedRoomCodeRef.current ?? '',
          examId: selectedExamRef.current,
          subjectId: selectedSubjectRef.current,
          roomFormat: groupRoomFormatRef.current,
          examLevel: examLevelRef.current,
          negativeMarking: negativeMarkingRef.current,
          started: roomStartedRef.current,
          participants: sorted,
        });
      }
    },
    [broadcastFromHost]
  );

  // Active exam scoring configuration
  const officialPattern = useMemo(() => getOfficialExamPattern(selectedExam), [selectedExam]);
  const isGroupRun = activeRunKind === 'group-p2p';
  const isSeededBattleRun = activeRunKind === 'battle-seed';
  const isOfficialRun =
    (activeRunKind === 'solo' && selectedMode === 'official') ||
    (activeRunKind === 'group-p2p' && activeGroupFormat === 'official');
  const isRapidSpeedScoring =
    activeRunKind === 'battle-seed' ||
    (activeRunKind === 'group-p2p' && activeGroupFormat === 'rapid');

  const modeCfg = EXAM_MODE_CONFIG[selectedMode];
  const activeMarksPerCorrect = isOfficialRun
    ? officialPattern.marksPerCorrect
    : modeCfg.marksPerCorrect;
  const activeNegativePenalty = isOfficialRun
    ? officialPattern.negativePenalty
    : modeCfg.negativePenalty;
  const activeDurationSeconds = isOfficialRun
    ? officialPattern.durationSeconds
    : isRapidSpeedScoring
      ? EXAM_BATTLE_DURATION_SECONDS
      : modeCfg.durationSeconds;
  const maxPossibleMarks = isRapidSpeedScoring
    ? EXAM_BATTLE_QUESTION_COUNT * 150
    : isOfficialRun
      ? officialPattern.totalMarks
      : modeCfg.questionCount * modeCfg.marksPerCorrect;

  const overallCareerAccuracy = useMemo(() => {
    if (examStats.totalQuestionsAnswered <= 0) return 0;
    return Math.round((examStats.totalCorrect / examStats.totalQuestionsAnswered) * 100);
  }, [examStats.totalCorrect, examStats.totalQuestionsAnswered]);

  const computeSoloMetrics = useCallback(
    (
      records: AnswerRecord[],
      totalQs: number,
      marksPerQ = activeMarksPerCorrect,
      negPen = activeNegativePenalty
    ) => {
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
        correctCount * marksPerQ - (negativeMarking ? wrongCount * negPen : 0);
      const score = Math.max(0, Math.round(rawScore * 100) / 100);
      const accuracy =
        answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

      return { correctCount, wrongCount, skippedCount, answeredCount, score, accuracy };
    },
    [activeMarksPerCorrect, activeNegativePenalty, negativeMarking]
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

  const buildRecordsFromCbtSelections = useCallback(
    (selMap: ReadonlyMap<number, number>, qs: ExamQuestion[]): AnswerRecord[] => {
      return qs.map((q, idx) => {
        const chosen = selMap.get(idx);
        if (chosen === undefined) {
          return { questionIndex: idx, selectedIndex: null, isCorrect: false };
        }
        return {
          questionIndex: idx,
          selectedIndex: chosen,
          isCorrect: chosen === q.correctIndex,
        };
      });
    },
    []
  );

  const publishGroupProgress = useCallback(
    (payload: {
      score: number;
      maxMarks: number;
      correctCount: number;
      wrongCount: number;
      answeredCount: number;
      totalQuestions: number;
      accuracy: number;
      speedBonus: number;
      timeTakenSec: number;
      finished: boolean;
      subjectScores: GroupSubjectScore[];
    }) => {
      const myId = localParticipantIdRef.current;
      if (roomRoleRef.current === 'host') {
        const existing = groupParticipantsRef.current.get(myId);
        const updated: GroupParticipantSnapshot = {
          id: myId,
          name: existing?.name ?? (playerNameRef.current || 'Host'),
          isHost: true,
          ...payload,
        };
        groupParticipantsRef.current.set(myId, updated);
        syncHostRosterState('GROUP_LEADERBOARD');
      } else if (roomRoleRef.current === 'guest') {
        sendToHost({
          type: 'GROUP_PROGRESS',
          participantId: myId,
          ...payload,
        });
      }
    },
    [sendToHost, syncHostRosterState]
  );

  const launchGroupExamPaper = useCallback(
    (params: {
      seed: string;
      examId: ExamTargetId;
      subjectId: ExamSubjectId;
      roomFormat: GroupRoomFormat;
      level: number;
      useNegativeMarking: boolean;
      initialParticipants: GroupParticipantSnapshot[];
    }) => {
      const pattern = getOfficialExamPattern(params.examId);
      const paper =
        params.roomFormat === 'official'
          ? generateOfficialExamPaper({
              examId: params.examId,
              seed: params.seed,
              examLevel: params.level,
              avoidSeen: false, // 100% identical deterministic paper for all 2-30 candidates!
            })
          : generateExamPaper({
              examId: params.examId,
              subjectId: params.subjectId,
              mode: 'sprint',
              seed: params.seed,
              examLevel: params.level,
              questionCountOverride: EXAM_BATTLE_QUESTION_COUNT,
              avoidSeen: false,
            });

      completedRef.current = false;
      questionStartMsRef.current = Date.now();
      setActiveRunKind('group-p2p');
      setActiveGroupFormat(params.roomFormat);
      setSelectedExam(params.examId);
      setSelectedSubject(params.subjectId);
      setNegativeMarking(params.useNegativeMarking);
      setActiveRunLevel(params.level);
      setActiveSeed(params.seed);
      setQuestions(paper);
      setCurrentIndex(0);
      setAnswers([]);
      setCbtSelections(new Map());
      setMarkedForReview(new Set());
      setPaletteOpen(false);
      setSubmitConfirmOpen(false);
      setLiveLeaderboardOpen(false);
      setCurrentSelection(null);
      setRevealed(false);
      setLastBattleGain(null);
      setStreak(0);
      setSecondsLeft(
        params.roomFormat === 'official' ? pattern.durationSeconds : EXAM_BATTLE_DURATION_SECONDS
      );
      setElapsedSeconds(0);
      setGroupParticipants(sortGroupLeaderboard(params.initialParticipants));
      setRoomStatus('connected');
      setStage('playing');
    },
    []
  );

  const launchBattleQuiz = useCallback(
    (params: {
      runKind: 'battle-seed';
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
        avoidSeen: false,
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
      setCbtSelections(new Map());
      setMarkedForReview(new Set());
      setPaletteOpen(false);
      setSubmitConfirmOpen(false);
      setCurrentSelection(null);
      setRevealed(false);
      setLastBattleGain(null);
      setStreak(0);
      setSecondsLeft(EXAM_BATTLE_DURATION_SECONDS);
      setElapsedSeconds(0);
      setOpponentBattle(params.opponentSnapshot);
      setStage('playing');
    },
    []
  );

  // Wire a guest connection on the HOST side (supports 2 to 30 concurrent guests!)
  const wireHostGuestConnection = useCallback(
    (conn: DataConnection) => {
      const connKey = conn.peer || `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const limiter = new SlidingWindowRateLimiter(30, 3000);
      hostPeerLimitersRef.current.set(connKey, limiter);
      hostConnsRef.current.set(connKey, conn);

      let boundParticipantId: string | null = null;

      conn.on('data', (raw) => {
        if (!limiter.tryConsume().allowed) return;
        const msg = validateGroupExamPeerMessage(raw, 'host');
        if (!msg) return;

        if (msg.type === 'GROUP_HELLO') {
          if (
            !groupParticipantsRef.current.has(msg.participantId) &&
            groupParticipantsRef.current.size >= MAX_GROUP_ROOM_PARTICIPANTS
          ) {
            try {
              conn.send({ type: 'GROUP_ROOM_FULL' } satisfies GroupExamPeerMessage);
              conn.close();
            } catch {
              // Ignore
            }
            return;
          }

          boundParticipantId = msg.participantId;
          const pattern = getOfficialExamPattern(selectedExamRef.current);
          const totalQs =
            groupRoomFormatRef.current === 'official'
              ? pattern.totalQuestions
              : EXAM_BATTLE_QUESTION_COUNT;
          const maxM =
            groupRoomFormatRef.current === 'official'
              ? pattern.totalMarks
              : EXAM_BATTLE_QUESTION_COUNT * 150;

          // Idempotent add/update so reconnects never duplicate a participant
          if (!groupParticipantsRef.current.has(msg.participantId)) {
            groupParticipantsRef.current.set(
              msg.participantId,
              createInitialParticipant(msg.participantId, msg.name, false, totalQs, maxM)
            );
            soundEngine.playTick(false);
          }

          setP2pConnected(true);
          syncHostRosterState('GROUP_ROSTER');

          // Late-joiner support: if Host already started the exam, send GROUP_START with exact same seed!
          if (roomStartedRef.current && groupSharedSeedRef.current) {
            const sorted = sortGroupLeaderboard(Array.from(groupParticipantsRef.current.values()));
            try {
              conn.send({
                type: 'GROUP_START',
                seed: groupSharedSeedRef.current,
                examId: selectedExamRef.current,
                subjectId: selectedSubjectRef.current,
                roomFormat: groupRoomFormatRef.current,
                examLevel: examLevelRef.current,
                negativeMarking: negativeMarkingRef.current,
                participants: sorted,
              } satisfies GroupExamPeerMessage);
            } catch {
              // Ignore send error
            }
          }
          return;
        }

        if (msg.type === 'GROUP_PROGRESS') {
          const targetId = boundParticipantId ?? msg.participantId;
          const existing = groupParticipantsRef.current.get(targetId);
          if (!existing) return;

          groupParticipantsRef.current.set(targetId, {
            ...existing,
            score: msg.score,
            maxMarks: msg.maxMarks,
            correctCount: msg.correctCount,
            wrongCount: msg.wrongCount,
            answeredCount: msg.answeredCount,
            totalQuestions: msg.totalQuestions,
            accuracy: msg.accuracy,
            speedBonus: msg.speedBonus,
            timeTakenSec: msg.timeTakenSec,
            finished: msg.finished,
            subjectScores: msg.subjectScores,
          });
          syncHostRosterState('GROUP_LEADERBOARD');
        }
      });

      const cleanupConn = () => {
        hostConnsRef.current.delete(connKey);
        hostPeerLimitersRef.current.delete(connKey);
        // Only remove from waiting lobby if exam hasn't started yet; keep scores on leaderboard once started
        if (boundParticipantId && !roomStartedRef.current) {
          groupParticipantsRef.current.delete(boundParticipantId);
          syncHostRosterState('GROUP_ROSTER');
        }
      };

      conn.on('close', cleanupConn);
      conn.on('error', cleanupConn);
    },
    [syncHostRosterState]
  );

  // Wire connection on GUEST side
  const wireGuestConnection = useCallback(
    (conn: DataConnection, roomCode: string) => {
      guestConnRef.current = conn;
      inboundLimiterRef.current.reset();

      conn.on('open', () => {
        if (guestConnRef.current !== conn) return;
        clearJoinTimeout();
        setP2pConnected(true);
        setJoinedRoomCode(roomCode);
        setRoomStatus('waiting-guest');
        setRoomError(null);

        sendToHost({
          type: 'GROUP_HELLO',
          participantId: localParticipantIdRef.current,
          name: playerNameRef.current || 'Candidate',
        });
      });

      conn.on('data', (raw) => {
        if (guestConnRef.current !== conn) return;
        if (!inboundLimiterRef.current.tryConsume().allowed) return;
        const msg = validateGroupExamPeerMessage(raw, 'guest');
        if (!msg) return;

        if (msg.type === 'GROUP_ROOM_FULL') {
          destroyPeer();
          setRoomStatus('error');
          setRoomError(
            langRef.current === 'bn'
              ? 'এই রুমটি পূর্ণ হয়ে গেছে (সর্বোচ্চ ৩০ জন)।'
              : 'This Group Exam Room is full (max 30 candidates).'
          );
          return;
        }

        if (msg.type === 'GROUP_ROSTER') {
          setSelectedExam(msg.examId);
          setSelectedSubject(msg.subjectId);
          setGroupRoomFormat(msg.roomFormat);
          setNegativeMarking(msg.negativeMarking);
          setGroupParticipants(sortGroupLeaderboard(msg.participants));
          return;
        }

        if (msg.type === 'GROUP_START') {
          clearJoinTimeout();
          soundEngine.playLevelUp();
          launchGroupExamPaper({
            seed: msg.seed,
            examId: msg.examId,
            subjectId: msg.subjectId,
            roomFormat: msg.roomFormat,
            level: msg.examLevel,
            useNegativeMarking: msg.negativeMarking,
            initialParticipants: msg.participants,
          });
          return;
        }

        if (msg.type === 'GROUP_LEADERBOARD') {
          setGroupParticipants(sortGroupLeaderboard(msg.participants));
        }
      });

      conn.on('close', () => {
        if (guestConnRef.current === conn) {
          setP2pConnected(false);
        }
      });
      conn.on('error', () => {
        if (guestConnRef.current === conn) {
          setP2pConnected(false);
        }
      });
    },
    [clearJoinTimeout, destroyPeer, launchGroupExamPaper, sendToHost]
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
    setRoomError(null);
    setRoomRole('host');
    roomRoleRef.current = 'host';
    setRoomStatus('hosting');
    setCopiedRoomCode(false);

    const pattern = getOfficialExamPattern(selectedExamRef.current);
    const totalQs =
      groupRoomFormatRef.current === 'official'
        ? pattern.totalQuestions
        : EXAM_BATTLE_QUESTION_COUNT;
    const maxM =
      groupRoomFormatRef.current === 'official'
        ? pattern.totalMarks
        : EXAM_BATTLE_QUESTION_COUNT * 150;
    const hostSelf = createInitialParticipant(
      localParticipantIdRef.current,
      playerNameRef.current || 'Host',
      true,
      totalQs,
      maxM
    );
    groupParticipantsRef.current.set(hostSelf.id, hostSelf);
    setGroupParticipants([hostSelf]);

    let attempts = 0;
    const tryHost = () => {
      attempts += 1;
      const code = generateRoomCode();
      setHostedRoomCode(code);
      hostedRoomCodeRef.current = code;

      try {
        const peer = new Peer(`${PEER_EXAM_ROOM_PREFIX}${code}`);
        peerRef.current = peer;

        peer.on('open', () => {
          setRoomStatus('hosting');
          setHostedRoomCode(code);
          hostedRoomCodeRef.current = code;
        });

        peer.on('connection', (conn) => {
          wireHostGuestConnection(conn);
        });

        peer.on('error', (err) => {
          if (err.type === 'unavailable-id' && attempts < 3) {
            try {
              peer.destroy();
            } catch {
              // ignore
            }
            tryHost();
            return;
          }
          destroyPeer();
          setRoomStatus('error');
          setRoomError(
            langRef.current === 'bn'
              ? 'লাইভ গ্রুপ রুম তৈরি করা যায়নি। ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।'
              : 'Could not open live Group Exam Room. Check your connection and retry.'
          );
        });
      } catch {
        destroyPeer();
        setRoomStatus('error');
        setRoomError(
          langRef.current === 'bn'
            ? 'রুম চালু করা যায়নি। আবার চেষ্টা করুন।'
            : 'Unable to initialize room. Please try again.'
        );
      }
    };

    tryHost();
  }, [destroyPeer, wireHostGuestConnection]);

  const handleHostStartGroupExam = useCallback(() => {
    if (roomRoleRef.current !== 'host') return;
    soundEngine.playLevelUp();

    const sharedSeed = generateSeedCode(8);
    groupSharedSeedRef.current = sharedSeed;
    roomStartedRef.current = true;

    const pattern = getOfficialExamPattern(selectedExamRef.current);
    const totalQs =
      groupRoomFormatRef.current === 'official'
        ? pattern.totalQuestions
        : EXAM_BATTLE_QUESTION_COUNT;
    const maxM =
      groupRoomFormatRef.current === 'official'
        ? pattern.totalMarks
        : EXAM_BATTLE_QUESTION_COUNT * 150;

    // Reset all participant stats cleanly for the new exam paper
    groupParticipantsRef.current.forEach((p, id) => {
      groupParticipantsRef.current.set(
        id,
        createInitialParticipant(p.id, p.name, p.isHost, totalQs, maxM)
      );
    });

    const sorted = sortGroupLeaderboard(Array.from(groupParticipantsRef.current.values()));
    const useNeg =
      groupRoomFormatRef.current === 'official' ? true : negativeMarkingRef.current;

    broadcastFromHost({
      type: 'GROUP_START',
      seed: sharedSeed,
      examId: selectedExamRef.current,
      subjectId: selectedSubjectRef.current,
      roomFormat: groupRoomFormatRef.current,
      examLevel: examLevelRef.current,
      negativeMarking: useNeg,
      participants: sorted,
    });

    launchGroupExamPaper({
      seed: sharedSeed,
      examId: selectedExamRef.current,
      subjectId: selectedSubjectRef.current,
      roomFormat: groupRoomFormatRef.current,
      level: examLevelRef.current,
      useNegativeMarking: useNeg,
      initialParticipants: sorted,
    });
  }, [broadcastFromHost, launchGroupExamPaper]);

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
      setRoomRole('guest');
      roomRoleRef.current = 'guest';
      setRoomError(null);
      setRoomStatus('joining');

      joinTimeoutRef.current = window.setTimeout(() => {
        destroyPeer();
        setRoomStatus('error');
        setRoomError(
          langRef.current === 'bn'
            ? `রুম #${cleanCode} পাওয়া যায়নি। হোস্ট রুম খোলা রেখেছেন কিনা যাচাই করুন।`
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
          wireGuestConnection(conn, cleanCode);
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
    [clearJoinTimeout, destroyPeer, joinCodeInput, wireGuestConnection]
  );

  // When host changes exam/format in waiting lobby, update connected guests automatically
  useEffect(() => {
    if (roomRole === 'host' && roomStatus === 'hosting' && !roomStartedRef.current) {
      const pattern = getOfficialExamPattern(selectedExam);
      const totalQs =
        groupRoomFormat === 'official' ? pattern.totalQuestions : EXAM_BATTLE_QUESTION_COUNT;
      const maxM =
        groupRoomFormat === 'official' ? pattern.totalMarks : EXAM_BATTLE_QUESTION_COUNT * 150;
      groupParticipantsRef.current.forEach((p, id) => {
        groupParticipantsRef.current.set(id, { ...p, totalQuestions: totalQs, maxMarks: maxM });
      });
      syncHostRosterState('GROUP_ROSTER');
    }
  }, [groupRoomFormat, roomRole, roomStatus, selectedExam, selectedSubject, syncHostRosterState]);

  const handleCancelExamRoom = useCallback(() => {
    soundEngine.playTap();
    destroyPeer();
    setRoomStatus('idle');
    setRoomError(null);
  }, [destroyPeer]);

  const handleStartSoloExam = useCallback(
    (challengeSeed?: string) => {
      soundEngine.playTap();
      destroyPeer();
      const isSeededChallenge = Boolean(challengeSeed);
      const seedToUse = challengeSeed ?? generateSeedCode(8);

      const isOfficial = selectedMode === 'official';
      const pattern = getOfficialExamPattern(selectedExam);
      const paper = isOfficial
        ? generateOfficialExamPaper({
            examId: selectedExam,
            seed: seedToUse,
            examLevel: examLevelInfo.level,
            avoidSeen: !isSeededChallenge,
          })
        : generateExamPaper({
            examId: selectedExam,
            subjectId: selectedSubject,
            mathChapterId: selectedSubject === 'math' ? selectedMathChapter : 'all',
            gkTopicId: selectedSubject === 'gk' ? selectedGkTopic : 'all',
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
      setCbtSelections(new Map());
      setMarkedForReview(new Set());
      setPaletteOpen(false);
      setSubmitConfirmOpen(false);
      setCurrentSelection(null);
      setRevealed(false);
      setLastBattleGain(null);
      setStreak(0);
      setSecondsLeft(
        isOfficial ? pattern.durationSeconds : EXAM_MODE_CONFIG[selectedMode].durationSeconds
      );
      setElapsedSeconds(0);
      setStage('playing');
    },
    [
      destroyPeer,
      examLevelInfo.level,
      selectedExam,
      selectedGkTopic,
      selectedMathChapter,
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
        opponentSnapshot: createEmptyBattleSnapshot(
          isBn ? 'বন্ধুকে আমন্ত্রণ করুন' : 'Waiting for Friend'
        ),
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
      setSubmitConfirmOpen(false);

      // Mark all served/attempted questions as seen in zero-repetition history
      const seenSignatures = finalAnswers
        .filter((a) => a.selectedIndex !== null)
        .map((a) => questions[a.questionIndex])
        .filter((q): q is ExamQuestion => Boolean(q))
        .map((q) => getQuestionSignature(q));
      if (seenSignatures.length > 0) {
        markExamQuestionsSeen(seenSignatures);
        setCoverageTick((t) => t + 1);
      }

      // Case A: Rapid Speed Battle (Seeded 1v1 or Group Rapid 10-Q)
      if (isRapidSpeedScoring) {
        const bSummary = computeBattleMetrics(finalAnswers, questions.length);
        if (activeRunKind === 'group-p2p') {
          publishGroupProgress({
            score: bSummary.score,
            maxMarks: questions.length * 150,
            correctCount: bSummary.correctCount,
            wrongCount: bSummary.wrongCount,
            answeredCount: bSummary.answeredCount,
            totalQuestions: questions.length,
            accuracy: bSummary.accuracy,
            speedBonus: bSummary.speedBonus,
            timeTakenSec: finalElapsed,
            finished: true,
            subjectScores: [],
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
        setReviewSectionFilter('all');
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

      // Case B: Official Full Exam Mock (Solo or Multi-Player Group Room) or Solo Sprint/20-Q
      const summary = computeSoloMetrics(
        finalAnswers,
        questions.length,
        activeMarksPerCorrect,
        activeNegativePenalty
      );

      if (activeRunKind === 'group-p2p') {
        const selMap = new Map<number, number>();
        finalAnswers.forEach((r) => {
          if (r.selectedIndex !== null) selMap.set(r.questionIndex, r.selectedIndex);
        });
        const breakdown = computeSubjectWiseBreakdown({
          questions,
          selections: selMap,
          marksPerCorrect: activeMarksPerCorrect,
          negativePenalty: activeNegativePenalty,
          negativeMarking,
          officialPattern,
        });
        const subjectScores: GroupSubjectScore[] = breakdown.map((b) => ({
          subject: b.subject,
          marks: b.marks,
          maxMarks: b.maxMarks,
          correct: b.correctCount,
          total: b.totalQuestions,
        }));

        publishGroupProgress({
          score: summary.score,
          maxMarks: maxPossibleMarks,
          correctCount: summary.correctCount,
          wrongCount: summary.wrongCount,
          answeredCount: summary.answeredCount,
          totalQuestions: questions.length,
          accuracy: summary.accuracy,
          speedBonus: 0,
          timeTakenSec: finalElapsed,
          finished: true,
          subjectScores,
        });
      }

      const baseXp = isOfficialRun ? 120 : selectedMode === 'mock' ? 70 : 40;
      const earnedXp = Math.min(
        450,
        Math.max(
          35,
          Math.round(baseXp + summary.correctCount * (isOfficialRun ? 4 : 8) + (summary.accuracy >= 75 ? 40 : 0))
        )
      );

      setAnswers(finalAnswers);
      setElapsedSeconds(finalElapsed);
      setLastXpEarned(earnedXp);
      setReviewFilter('all');
      setReviewSectionFilter('all');
      setCopiedLink(false);
      setStage('result');

      if (summary.accuracy >= 65) {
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
        isFullMock: isOfficialRun || selectedMode === 'mock',
      });
    },
    [
      activeMarksPerCorrect,
      activeNegativePenalty,
      activeRunKind,
      computeBattleMetrics,
      computeSoloMetrics,
      isOfficialRun,
      isRapidSpeedScoring,
      maxPossibleMarks,
      negativeMarking,
      officialPattern,
      onCompleteExam,
      publishGroupProgress,
      questions,
      selectedExam,
      selectedMode,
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
      const finalRecs = isOfficialRun
        ? buildRecordsFromCbtSelections(cbtSelections, questions)
        : answers;
      finalizeExam(finalRecs, activeDurationSeconds);
    }
  }, [
    activeDurationSeconds,
    answers,
    buildRecordsFromCbtSelections,
    cbtSelections,
    finalizeExam,
    isOfficialRun,
    questions,
    secondsLeft,
    stage,
  ]);

  const activeQuestion = questions[currentIndex] ?? null;

  // CBT Official Mock: select/change answer without spoiling solution, sync live group progress
  const handleSelectCbtOption = useCallback(
    (optionIdx: number) => {
      if (stage !== 'playing' || !activeQuestion || !isOfficialRun) return;
      soundEngine.playTap();

      const nextMap = new Map(cbtSelections);
      nextMap.set(currentIndex, optionIdx);
      setCbtSelections(nextMap);

      if (activeRunKind === 'group-p2p') {
        const recs = buildRecordsFromCbtSelections(nextMap, questions);
        const liveSum = computeSoloMetrics(
          recs,
          questions.length,
          activeMarksPerCorrect,
          activeNegativePenalty
        );
        const breakdown = computeSubjectWiseBreakdown({
          questions,
          selections: nextMap,
          marksPerCorrect: activeMarksPerCorrect,
          negativePenalty: activeNegativePenalty,
          negativeMarking,
          officialPattern,
        });
        publishGroupProgress({
          score: liveSum.score,
          maxMarks: maxPossibleMarks,
          correctCount: liveSum.correctCount,
          wrongCount: liveSum.wrongCount,
          answeredCount: liveSum.answeredCount,
          totalQuestions: questions.length,
          accuracy: liveSum.accuracy,
          speedBonus: 0,
          timeTakenSec: elapsedSeconds,
          finished: false,
          subjectScores: breakdown.map((b) => ({
            subject: b.subject,
            marks: b.marks,
            maxMarks: b.maxMarks,
            correct: b.correctCount,
            total: b.totalQuestions,
          })),
        });
      }
    },
    [
      activeMarksPerCorrect,
      activeNegativePenalty,
      activeQuestion,
      activeRunKind,
      buildRecordsFromCbtSelections,
      cbtSelections,
      computeSoloMetrics,
      currentIndex,
      elapsedSeconds,
      isOfficialRun,
      maxPossibleMarks,
      negativeMarking,
      officialPattern,
      publishGroupProgress,
      questions,
      stage,
    ]
  );

  const handleClearCbtResponse = useCallback(() => {
    if (!isOfficialRun || !cbtSelections.has(currentIndex)) return;
    soundEngine.playTap();
    const nextMap = new Map(cbtSelections);
    nextMap.delete(currentIndex);
    setCbtSelections(nextMap);
  }, [cbtSelections, currentIndex, isOfficialRun]);

  const handleToggleMarkForReview = useCallback(() => {
    if (!isOfficialRun) return;
    soundEngine.playTap();
    setMarkedForReview((prev) => {
      const next = new Set(prev);
      if (next.has(currentIndex)) {
        next.delete(currentIndex);
      } else {
        next.add(currentIndex);
      }
      return next;
    });
  }, [currentIndex, isOfficialRun]);

  const handleJumpToQuestion = useCallback((idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    soundEngine.playTap();
    setCurrentIndex(idx);
    setPaletteOpen(false);
  }, [questions.length]);

  // Standard Sprint / 20-Q / Rapid Speed Battle instant-reveal choice handler
  const handleChooseOption = useCallback(
    (optionIdx: number) => {
      if (isOfficialRun) {
        handleSelectCbtOption(optionIdx);
        return;
      }
      if (stage !== 'playing' || revealed || !activeQuestion) return;

      const isCorrect = optionIdx === activeQuestion.correctIndex;
      const responseMs = Math.max(250, Date.now() - questionStartMsRef.current);
      const battleGain = isRapidSpeedScoring
        ? calculateExamBattleQuestionScore(isCorrect, responseMs)
        : { points: 0, speedBonus: 0 };

      setCurrentSelection(optionIdx);
      setRevealed(true);
      setLastBattleGain(isRapidSpeedScoring ? battleGain : null);

      const nextRecord: AnswerRecord = {
        questionIndex: currentIndex,
        selectedIndex: optionIdx,
        isCorrect,
        battlePoints: battleGain.points,
        speedBonus: battleGain.speedBonus,
      };
      const updatedAnswers = [...answers, nextRecord];
      setAnswers(updatedAnswers);

      markExamQuestionsSeen([getQuestionSignature(activeQuestion)]);
      setCoverageTick((t) => t + 1);

      if (activeRunKind === 'group-p2p' && isRapidSpeedScoring) {
        const liveB = computeBattleMetrics(updatedAnswers, questions.length);
        publishGroupProgress({
          score: liveB.score,
          maxMarks: questions.length * 150,
          correctCount: liveB.correctCount,
          wrongCount: liveB.wrongCount,
          answeredCount: liveB.answeredCount,
          totalQuestions: questions.length,
          accuracy: liveB.accuracy,
          speedBonus: liveB.speedBonus,
          timeTakenSec: elapsedSeconds,
          finished: false,
          subjectScores: [],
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
      elapsedSeconds,
      handleSelectCbtOption,
      isOfficialRun,
      isRapidSpeedScoring,
      publishGroupProgress,
      questions.length,
      revealed,
      stage,
      streak,
    ]
  );

  const handleAdvanceNext = useCallback(() => {
    if (stage !== 'playing') return;
    soundEngine.playTap();

    const isLast = currentIndex + 1 >= questions.length;
    if (isOfficialRun) {
      if (isLast) {
        setSubmitConfirmOpen(true);
      } else {
        setCurrentIndex((prev) => prev + 1);
      }
      return;
    }

    if (isLast) {
      finalizeExam(answers, elapsedSeconds);
      return;
    }

    questionStartMsRef.current = Date.now();
    setCurrentIndex((prev) => prev + 1);
    setCurrentSelection(null);
    setRevealed(false);
    setLastBattleGain(null);
  }, [answers, currentIndex, elapsedSeconds, finalizeExam, isOfficialRun, questions.length, stage]);

  const handleSkipQuestion = useCallback(() => {
    if (stage !== 'playing' || revealed || !activeQuestion || isOfficialRun) return;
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
    isOfficialRun,
    questions.length,
    revealed,
    stage,
  ]);

  // Keyboard shortcuts during quiz (1-4 / A-D to answer, Enter/Space for Next)
  useEffect(() => {
    if (stage !== 'playing' || submitConfirmOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (isOfficialRun || !revealed) {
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
        } else if (isOfficialRun && e.key === 'ArrowRight') {
          e.preventDefault();
          handleAdvanceNext();
        } else if (isOfficialRun && e.key === 'ArrowLeft' && currentIndex > 0) {
          e.preventDefault();
          setCurrentIndex((prev) => Math.max(0, prev - 1));
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvanceNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentIndex, handleAdvanceNext, handleChooseOption, isOfficialRun, revealed, stage, submitConfirmOpen]);

  const effectiveRecords = useMemo(() => {
    if (isOfficialRun && stage === 'playing') {
      return buildRecordsFromCbtSelections(cbtSelections, questions);
    }
    return answers;
  }, [answers, buildRecordsFromCbtSelections, cbtSelections, isOfficialRun, questions, stage]);

  const liveSoloSummary = useMemo(
    () =>
      computeSoloMetrics(
        effectiveRecords,
        questions.length || (isOfficialRun ? officialPattern.totalQuestions : modeCfg.questionCount),
        activeMarksPerCorrect,
        activeNegativePenalty
      ),
    [
      activeMarksPerCorrect,
      activeNegativePenalty,
      computeSoloMetrics,
      effectiveRecords,
      isOfficialRun,
      modeCfg.questionCount,
      officialPattern.totalQuestions,
      questions.length,
    ]
  );

  const liveBattleSummary = useMemo(
    () => computeBattleMetrics(answers, questions.length || EXAM_BATTLE_QUESTION_COUNT),
    [answers, computeBattleMetrics, questions.length]
  );

  // Detailed Subject-Wise Scorecard breakdown for Result Screen
  const detailedSubjectBreakdown = useMemo(() => {
    const selMap = new Map<number, number>();
    answers.forEach((a) => {
      if (a.selectedIndex !== null) selMap.set(a.questionIndex, a.selectedIndex);
    });
    return computeSubjectWiseBreakdown({
      questions,
      selections: selMap,
      marksPerCorrect: activeMarksPerCorrect,
      negativePenalty: activeNegativePenalty,
      negativeMarking,
      officialPattern: isOfficialRun ? officialPattern : null,
    });
  }, [
    activeMarksPerCorrect,
    activeNegativePenalty,
    answers,
    isOfficialRun,
    negativeMarking,
    officialPattern,
    questions,
  ]);

  const myGroupRank = useMemo(() => {
    const idx = groupParticipants.findIndex((p) => p.id === localParticipantIdRef.current);
    return idx >= 0 ? idx + 1 : 1;
  }, [groupParticipants]);

  // Share payloads
  const soloSharePayload: ExamChallengePayload = useMemo(
    () => ({
      examId: selectedExam,
      subjectId: selectedMode === 'official' ? 'all' : selectedSubject,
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
    if (isSeededBattleRun) {
      return buildExamBattleWhatsAppUrl(battleSeedSharePayload, lang);
    }
    return buildExamWhatsAppShareUrl(soloSharePayload, lang);
  }, [battleSeedSharePayload, isSeededBattleRun, lang, soloSharePayload]);

  const handleCopyChallengeLink = async () => {
    soundEngine.playTap();
    const url = isSeededBattleRun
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

  const handleExitAll = () => {
    destroyPeer();
    onExitHome();
  };

  const selectedExamDef = getExamTargetDef(selectedExam);
  const selectedMathChapterDef = getMathChapterDef(selectedMathChapter);
  const selectedGkTopicDef = getGkTopicDef(selectedGkTopic);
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

          {/* Solo Practice vs Multi-Player Group Exam Room Switcher */}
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
                <span>{isBn ? 'সোলো প্র্যাকটিস ও মক' : 'Solo Practice & Mock'}</span>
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
                <Users className="h-4 w-4" />
                <span>{isBn ? 'গ্রুপ পরীক্ষা রুম (২–২০+)' : 'Group Exam Room (2–20+)'}</span>
              </button>
            </div>

            <span className="text-xs text-slate-400">
              {lobbyTab === 'battle'
                ? groupRoomFormat === 'official'
                  ? isBn
                    ? `একই ${officialPattern.totalQuestions} প্রশ্নের আসল পেপারে একসাথে লাইভ র‍্যাঙ্কিং`
                    : `Live multi-student rank on the exact same ${officialPattern.totalQuestions}-Q official paper`
                  : isBn
                    ? 'একই ১০টি প্রশ্নে সঠিকতা + গতি বোনাস লাইভ লড়াই'
                    : 'Exact same 10 questions · Live Accuracy + Speed ranking'
                : selectedMode === 'official'
                  ? isBn
                    ? `${officialPattern.totalQuestions} প্রশ্ন · ${officialPattern.totalMarks} নম্বর · CBT প্রশ্ন প্যালেট ও বিভাগীয় স্কোরকার্ড`
                    : `${officialPattern.totalQuestions} Qs · ${officialPattern.totalMarks} Marks · CBT Palette & Subject Scorecard`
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
                const examPat = getOfficialExamPattern(exam.id);
                return (
                  <button
                    key={exam.id}
                    type="button"
                    disabled={roomRole === 'guest'}
                    onClick={() => {
                      soundEngine.playTap();
                      setSelectedExam(exam.id);
                      setActiveChallenge(null);
                    }}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-150 disabled:opacity-65 ${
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
                    <p className="mt-1.5 font-mono-tabular text-[11px] font-semibold text-cyan-300/90">
                      {isBn
                        ? `পূর্ণাঙ্গ মক: ${examPat.totalQuestions} প্রশ্ন · ${examPat.totalMarks} নম্বর`
                        : `Full Mock: ${examPat.totalQuestions} Qs · ${examPat.totalMarks} Marks`}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Filter Subject (Or Official Unified Pattern Blueprint) */}
          {(lobbyTab === 'solo' && selectedMode === 'official') ||
          (lobbyTab === 'battle' && groupRoomFormat === 'official') ? (
            <section className="mt-6">
              <div className="rounded-2xl border border-emerald-400/35 bg-[#0D1626] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-emerald-300">
                      {isBn
                        ? `২. আসল পরীক্ষার প্রশ্নপত্র বিন্যাস — ${officialPattern.titleBn}`
                        : `2. Official Exam Paper Blueprint — ${officialPattern.titleEn}`}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {isBn
                        ? `আসল পরীক্ষার ক্রম অনুযায়ী একীভূত ${officialPattern.totalQuestions} প্রশ্নের (${officialPattern.totalMarks} নম্বর) পূর্ণাঙ্গ পেপার`
                        : `Unified ${officialPattern.totalQuestions}-question (${officialPattern.totalMarks}-mark) paper in exact official exam section order`}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-cyan-300">
                    {isBn
                      ? `+${officialPattern.marksPerCorrect} সঠিক · −${officialPattern.negativePenalty} ভুল · ${Math.round(officialPattern.durationSeconds / 60)} মিনিট`
                      : `+${officialPattern.marksPerCorrect} Correct · −${officialPattern.negativePenalty} Wrong · ${Math.round(officialPattern.durationSeconds / 60)} Mins`}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {officialPattern.sections.map((sec) => (
                    <div
                      key={sec.code}
                      className="rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${sec.accentClass}`}>
                          {isBn ? `বিভাগ ${sec.code}` : `Section ${sec.code}`}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-bold text-slate-200">
                          {sec.questionCount} Qs · {sec.questionCount * officialPattern.marksPerCorrect}M
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-300">
                        {isBn ? sec.labelBn : sec.labelEn}
                      </p>
                    </div>
                  ))}
                </div>

                {lobbyTab === 'solo' && (
                  <p className="mt-2.5 text-[11px] text-slate-400">
                    {isBn
                      ? 'একটি নির্দিষ্ট বিষয় বা অধ্যায় (যেমন: শুধুমাত্র গণিত অধ্যায় বা GK টপিক) অনুশীলনের জন্য নিচে কুইক ১০-প্রশ্ন বা ২০-প্রশ্নের মোড বাছাই করুন।'
                      : 'Need single-subject, Math chapter-wise, or GK topic-wise drills? Select Quick 10-Q Sprint or 20-Q Practice below.'}
                  </p>
                )}
              </div>
            </section>
          ) : (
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
                      disabled={roomRole === 'guest'}
                      onClick={() => {
                        soundEngine.playTap();
                        setSelectedSubject(sub.id as ExamSubjectId);
                        setActiveChallenge(null);
                      }}
                      className={`min-h-11 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-65 ${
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

              {/* Chapter-Wise Math Practice Selector (shown when Mathematics is active) */}
              {selectedSubject === 'math' && (
                <div className="mt-4 rounded-2xl border border-amber-400/30 bg-[#0D1422] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xs font-bold uppercase tracking-wide text-amber-300 sm:text-sm">
                        {isBn
                          ? 'অধ্যায়-ভিত্তিক গণিত অনুশীলন (Chapter-Wise Math)'
                          : 'Chapter-Wise Math Practice'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {selectedMathChapter === 'all'
                          ? isBn
                            ? '১৭টি অধ্যায় থেকেই সমানভাবে প্রশ্ন মিক্স করে দেওয়া হবে।'
                            : 'Mixes questions evenly across all 17 chapters with step-by-step short tricks.'
                          : isBn
                            ? `শুধুমাত্র "${selectedMathChapterDef.labelBn}" অধ্যায় থেকে সব প্রশ্ন তৈরি হবে।`
                            : `All Sprint / Mock questions will be strictly from "${selectedMathChapterDef.labelEn}".`}
                      </p>
                    </div>
                    {selectedMathChapter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setSelectedMathChapter('all');
                        }}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:border-amber-400/50 hover:text-amber-200 whitespace-nowrap"
                      >
                        {isBn ? 'সব অধ্যায় রিসেট' : 'Reset to All'}
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {MATH_CHAPTERS.map((chapter) => {
                      const isChapterActive = selectedMathChapter === chapter.id;
                      const isAll = chapter.id === 'all';
                      return (
                        <button
                          key={chapter.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setSelectedMathChapter(chapter.id);
                            setActiveChallenge(null);
                          }}
                          className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all duration-150 active:scale-[0.99] ${
                            isChapterActive
                              ? isAll
                                ? 'border-emerald-400/80 bg-emerald-400/15 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.16)]'
                                : 'border-amber-400/80 bg-amber-400/15 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.16)]'
                              : 'border-slate-800/90 bg-[#090F1B] text-slate-300 hover:border-slate-700 hover:bg-[#111A2E] hover:text-white'
                          }`}
                        >
                          <span className="leading-snug">
                            {isBn ? chapter.labelBn : chapter.labelEn}
                          </span>
                          {isChapterActive && (
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                isAll ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Topic-Wise GK Practice Selector (shown when General Knowledge is active) */}
              {selectedSubject === 'gk' && (
                <div className="mt-4 rounded-2xl border border-cyan-400/30 bg-[#0D1422] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xs font-bold uppercase tracking-wide text-cyan-300 sm:text-sm">
                        {isBn
                          ? 'টপিক-ভিত্তিক সাধারণ জ্ঞান অনুশীলন (Topic-Wise GK)'
                          : 'Topic-Wise GK Practice'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {selectedGkTopic === 'all'
                          ? isBn
                            ? '১৬টি GK টপিক (২০২৬ কারেন্ট অ্যাফেয়ার্স সহ) থেকেই সমানভাবে বাছাই করা প্রশ্ন ও বিস্তারিত ব্যাখ্যা দেওয়া হবে।'
                            : 'Mixes questions evenly across all 16 GK topics (including Current Affairs 2026) with detailed explanations.'
                          : isBn
                            ? `শুধুমাত্র "${selectedGkTopicDef.labelBn}" টপিক থেকে সব প্রশ্ন আসবে।`
                            : `All Sprint / Mock questions will be strictly from "${selectedGkTopicDef.labelEn}".`}
                      </p>
                    </div>
                    {selectedGkTopic !== 'all' && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setSelectedGkTopic('all');
                        }}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 whitespace-nowrap"
                      >
                        {isBn ? 'সব টপিক রিসেট' : 'Reset to All'}
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {GK_TOPICS.map((topic) => {
                      const isTopicActive = selectedGkTopic === topic.id;
                      const isAll = topic.id === 'all';
                      const isCurrentAffairs = topic.id === 'current-affairs-2026';
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setSelectedGkTopic(topic.id);
                            setActiveChallenge(null);
                          }}
                          className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all duration-150 active:scale-[0.99] ${
                            isTopicActive
                              ? isAll
                                ? 'border-emerald-400/80 bg-emerald-400/15 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.16)]'
                                : isCurrentAffairs
                                  ? 'border-amber-400/80 bg-amber-400/15 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.16)]'
                                  : 'border-cyan-400/80 bg-cyan-400/15 text-cyan-100 shadow-[0_0_16px_rgba(6,182,212,0.16)]'
                              : 'border-slate-800/90 bg-[#090F1B] text-slate-300 hover:border-slate-700 hover:bg-[#111A2E] hover:text-white'
                          }`}
                        >
                          <span className="leading-snug">
                            {isBn ? topic.labelBn : topic.labelEn}
                          </span>
                          {isTopicActive && (
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                isAll
                                  ? 'text-emerald-300'
                                  : isCurrentAffairs
                                    ? 'text-amber-300'
                                    : 'text-cyan-300'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Current Affairs (2026) Offline-First Hybrid Panel */}
                  {selectedGkTopic === 'current-affairs-2026' && (
                    <div className="mt-3.5 rounded-xl border border-amber-400/30 bg-[#090F1B] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 shrink-0 text-amber-300" />
                          <span className="text-xs font-bold text-amber-200">
                            {isBn
                              ? '২০২৬ অফলাইন ব্যাংক (৩৬+ প্রশ্ন) ও দৈনিক আপডেট'
                              : '2026 Offline Bank (36 Qs) + Daily Live Feed'}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={syncingLiveCa}
                          onClick={handleRefreshLiveCurrentAffairs}
                          className="flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-amber-400/60 hover:text-amber-200 disabled:opacity-60 whitespace-nowrap"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${syncingLiveCa ? 'animate-spin text-amber-300' : ''}`}
                          />
                          <span>
                            {syncingLiveCa
                              ? isBn
                                ? 'আপডেট হচ্ছে...'
                                : 'Syncing...'
                              : isBn
                                ? 'লাইভ আপডেট'
                                : 'Refresh Feed'}
                          </span>
                        </button>
                      </div>

                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                        {isBn
                          ? `নিয়োগ, খেলাধুলা, পুরস্কার, প্রতিরক্ষা মহড়া, ISRO ও ২০২৬–২৭ বাজেট অফলাইনেই প্রস্তুত।${
                              liveCaCache.questions.length > 0
                                ? ` +${liveCaCache.questions.length}টি ক্যাশড লাইভ GK প্রশ্ন যুক্ত হয়েছে।`
                                : ''
                            }`
                          : `National appointments, 2026 sports winners, awards, defence exercises, ISRO & Union Budget 2026–27 work 100% offline.${
                              liveCaCache.questions.length > 0
                                ? ` +${liveCaCache.questions.length} cached live GK questions blended in.`
                                : ''
                            }`}
                      </p>

                      {liveCaCache.headlines.length > 0 && (
                        <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                          <p className="text-[11px] font-semibold text-cyan-300">
                            {isBn
                              ? 'সাম্প্রতিক বিশ্ব ও জাতীয় শিরোনাম (ক্যাশড):'
                              : 'Recent Headlines (Cached for Offline Reading):'}
                          </p>
                          <ul className="mt-1.5 space-y-1.5">
                            {liveCaCache.headlines.slice(0, 4).map((headline) => (
                              <li
                                key={headline.id}
                                className="flex items-start gap-2 text-[11px] leading-snug text-slate-300"
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-300"
                                />
                                <span>{headline.text}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Step 3: SOLO PRACTICE MODES vs MULTI-PLAYER GROUP EXAM ROOM PANEL */}
          {lobbyTab === 'solo' ? (
            <>
              <section className="mt-6">
                <h2 className="font-display text-sm font-bold text-slate-200">
                  {isBn ? '৩. প্র্যাকটিস মোড ও মার্কিং নিয়ম' : '3. Practice Mode & Scoring'}
                </h2>

                {/* Top Featured Mode: Full Official Exam Mock Test (Real Pattern) */}
                <div className="mt-3 space-y-3">
                  <button
                    type="button"
                    onClick={() => handleSelectMode('official')}
                    className={`flex w-full flex-col items-start rounded-2xl border p-5 text-left transition-all duration-150 ${
                      selectedMode === 'official'
                        ? 'border-amber-400/80 bg-gradient-to-br from-amber-500/15 via-[#101829] to-emerald-500/10 shadow-[0_0_28px_rgba(245,158,11,0.16)]'
                        : 'border-slate-800 bg-[#0E1524] hover:border-amber-400/45'
                    }`}
                  >
                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-amber-300">
                        <Award className="h-5 w-5" />
                        <span className="font-display text-base font-extrabold text-slate-50 sm:text-lg">
                          {isBn
                            ? 'পূর্ণাঙ্গ আসল পরীক্ষা মক টেস্ট (১০০ নম্বর)'
                            : 'Full Exam Mock (Real Pattern)'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-emerald-300">
                          {officialPattern.totalQuestions} Qs · {officialPattern.totalMarks}{' '}
                          {isBn ? 'নম্বর' : 'Marks'} ·{' '}
                          {Math.round(officialPattern.durationSeconds / 60)}{' '}
                          {isBn ? 'মিনিট' : 'Mins'}
                        </span>
                        {selectedMode === 'official' && (
                          <CheckCircle2 className="h-5 w-5 text-amber-300" />
                        )}
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {isBn
                        ? `${officialPattern.titleBn}: আসল পরীক্ষার বিভাগ অনুযায়ী একীভূত প্রশ্নপত্র, প্রশ্ন প্যালেট (Q1–Q${officialPattern.totalQuestions}), রিভিউ মার্ক ও বিষয়-ভিত্তিক স্কোরকার্ড।`
                        : `${officialPattern.titleEn}: Unified exam paper in official section order with CBT Question Palette (Q1–Q${officialPattern.totalQuestions}), Mark for Review, and full Subject-Wise Scorecard.`}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {officialPattern.sections.map((sec) => (
                        <span
                          key={sec.code}
                          className="rounded-lg border border-slate-800 bg-[#080C14]/85 px-2.5 py-1 font-mono-tabular text-[11px] font-semibold text-slate-200"
                        >
                          <span className={sec.accentClass}>
                            {isBn ? `বিভাগ ${sec.code}` : `Sec ${sec.code}`}:{' '}
                            {isBn ? sec.shortBn : sec.shortEn}
                          </span>{' '}
                          ({sec.questionCount}Q · {sec.questionCount * officialPattern.marksPerCorrect}M)
                        </span>
                      ))}
                    </div>
                  </button>

                  {/* Quick Sprint & 20-Q Practice Mock */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleSelectMode('sprint')}
                      className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-150 ${
                        selectedMode === 'sprint'
                          ? 'border-cyan-400/75 bg-cyan-400/10 shadow-[0_0_24px_rgba(6,182,212,0.14)]'
                          : 'border-slate-800 bg-[#0E1524] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-cyan-300">
                          <Flame className="h-4 w-4" />
                          <span className="font-display text-sm font-bold text-slate-50 sm:text-base">
                            {isBn ? 'কুইক ১০-প্রশ্নের স্প্রিন্ট' : 'Quick 10-Question Sprint'}
                          </span>
                        </div>
                        {selectedMode === 'sprint' && (
                          <CheckCircle2 className="h-4 w-4 text-cyan-300" />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {isBn
                          ? '৫ মিনিটের দ্রুত র‍্যাপিড টেস্ট · ২০ নম্বর · বিষয় বা অধ্যায়-ভিত্তিক অনুশীলন ও তাৎক্ষণিক সমাধান'
                          : '5-minute rapid drill · 20 marks · subject/chapter-wise practice with instant solutions'}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectMode('mock')}
                      className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-150 ${
                        selectedMode === 'mock'
                          ? 'border-emerald-400/75 bg-emerald-400/10 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                          : 'border-slate-800 bg-[#0E1524] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-emerald-300">
                          <GraduationCap className="h-4 w-4" />
                          <span className="font-display text-sm font-bold text-slate-50 sm:text-base">
                            {isBn ? '২০-প্রশ্নের প্র্যাকটিস মক' : '20-Question Practice Mock'}
                          </span>
                        </div>
                        {selectedMode === 'mock' && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {isBn
                          ? '১৫ মিনিটের প্র্যাকটিস মক · ৪০ নম্বর · নির্দিষ্ট অধ্যায় বা GK টপিক প্র্যাকটিস'
                          : '15-minute practice mock · 40 marks · supports single Math chapter or GK topic'}
                      </p>
                    </button>
                  </div>
                </div>

                {/* Negative Marking Toggle Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0E1524] px-4 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-100">
                      {isBn
                        ? `নেগেটিভ মার্কিং (−${activeNegativePenalty} প্রতিটি ভুলে)`
                        : `Exam Negative Marking (−${activeNegativePenalty} per wrong answer)`}
                    </p>
                    <p className="text-xs text-slate-400">
                      {isBn
                        ? 'আসল অগ্নিবীর GD (−০.৫), SSC GD, KP ও WBP (−০.২৫) পরীক্ষার মতো স্কোরিং চালু বা বন্ধ করুন।'
                        : 'Toggle authentic Agniveer GD (−0.5), SSC GD, KP & WBP (−0.25) negative marking.'}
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
                          ? `চালু (−${activeNegativePenalty})`
                          : `ON (−${activeNegativePenalty})`
                        : isBn
                          ? 'বন্ধ (০)'
                          : 'OFF (0)'}
                    </span>
                  </button>
                </div>
              </section>

              {/* Launch Actions: Solo Practice + Quick Switch to Group Exam Room */}
              <div className="mt-7 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                <div className="text-xs text-slate-400">
                  {selectedMode === 'official'
                    ? isBn
                      ? `${officialPattern.titleBn} · ${officialPattern.totalQuestions} প্রশ্ন · ${officialPattern.totalMarks} নম্বর · ${Math.round(officialPattern.durationSeconds / 60)} মিনিট`
                      : `${officialPattern.titleEn} · ${officialPattern.totalQuestions} Qs · ${officialPattern.totalMarks} Marks · ${Math.round(officialPattern.durationSeconds / 60)} Mins`
                    : isBn
                      ? `${selectedExamDef.labelBn}${
                          selectedSubject === 'math'
                            ? ` · ${selectedMathChapterDef.labelBn}`
                            : selectedSubject === 'gk'
                              ? ` · ${selectedGkTopicDef.labelBn}`
                              : ''
                        } · লেভেল ${examLevelInfo.level} (${examLevelInfo.tierLabelBn}) · ${modeCfg.questionCount}টি প্রশ্ন`
                      : `${selectedExamDef.labelEn}${
                          selectedSubject === 'math'
                            ? ` · ${selectedMathChapterDef.labelEn}`
                            : selectedSubject === 'gk'
                              ? ` · ${selectedGkTopicDef.labelEn}`
                              : ''
                        } · Level ${examLevelInfo.level} (${examLevelInfo.tierLabelEn}) · ${modeCfg.questionCount} Qs`}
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
                    <Users className="h-4 w-4" />
                    <span>{isBn ? 'গ্রুপ পরীক্ষা রুম' : 'Group Exam Room'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartSoloExam()}
                    className="flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-xl bg-emerald-400 px-7 py-3 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.3)] transition-transform duration-150 hover:bg-emerald-300 active:scale-[0.98] sm:flex-initial whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>
                      {selectedMode === 'official'
                        ? isBn
                          ? 'পূর্ণাঙ্গ মক শুরু করুন'
                          : 'Start Official Mock'
                        : isBn
                          ? 'অনুশীলন শুরু করুন'
                          : 'Start Practice'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* MULTI-PLAYER GROUP EXAM ROOM PANEL (2–30 CANDIDATES + SYNCED SEED 1v1) */
            <section className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-amber-200">
                  {isBn
                    ? '৩. মাল্টি-প্লেয়ার গ্রুপ পরীক্ষা রুম (২ থেকে ৩০ জন একসাথে)'
                    : '3. Multi-Player Group Exam Room (2 to 30 Candidates)'}
                </h2>
                <span className="font-mono-tabular text-xs text-slate-400">
                  {isBn ? 'একই প্রশ্নপত্র · লাইভ লিডারবোর্ড' : 'Exact Same Paper · Live Leaderboard'}
                </span>
              </div>

              {/* Group Paper Format Toggle (Full Official Mock vs Rapid 10-Q) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={roomRole === 'guest'}
                  onClick={() => {
                    soundEngine.playTap();
                    setGroupRoomFormat('official');
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all disabled:opacity-65 ${
                    groupRoomFormat === 'official'
                      ? 'border-amber-400/75 bg-amber-400/10'
                      : 'border-slate-800 bg-[#0E1524] hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-slate-50">
                      {isBn
                        ? `পূর্ণাঙ্গ আসল মক (${officialPattern.totalQuestions}Q · ${officialPattern.totalMarks}M)`
                        : `Full Official Mock (${officialPattern.totalQuestions}Q · ${officialPattern.totalMarks}M)`}
                    </span>
                    {groupRoomFormat === 'official' && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-300" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {isBn
                      ? 'সব পরীক্ষার্থী একই আসল পেপারে (GK+বিজ্ঞান+গণিত+রিজনিং) পরীক্ষা দেবেন এবং ১০০/১৬০ নম্বরে র‍্যাঙ্ক দেখবেন।'
                      : 'All candidates take the exact same official section paper with live Rank 1, 2, 3 leaderboard.'}
                  </p>
                </button>

                <button
                  type="button"
                  disabled={roomRole === 'guest'}
                  onClick={() => {
                    soundEngine.playTap();
                    setGroupRoomFormat('rapid');
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all disabled:opacity-65 ${
                    groupRoomFormat === 'rapid'
                      ? 'border-cyan-400/75 bg-cyan-400/10'
                      : 'border-slate-800 bg-[#0E1524] hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-slate-50">
                      {isBn ? 'দ্রুত ১০-প্রশ্নের স্পিড যুদ্ধ' : 'Rapid 10-Q Speed Battle'}
                    </span>
                    {groupRoomFormat === 'rapid' && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-300" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {isBn
                      ? '৩ মিনিটে ১০টি প্রশ্নে সঠিকতা (+১০০) ও স্পিড বোনাস (+৫০) নিয়ে দ্রুত গ্রুপ লড়াই।'
                      : 'Fast 3-minute 10-question clash scored by accuracy (+100) + speed bonus (+50).'}
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Card A: Multi-Player Live 4-Digit Group Exam Room */}
                <div className="flex flex-col justify-between rounded-2xl border border-amber-400/35 bg-[#0E1524] p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-amber-300">
                        <Users className="h-4 w-4" />
                        <h3 className="font-display text-base font-bold text-slate-50">
                          {isBn ? 'লাইভ গ্রুপ পরীক্ষা রুম (৪-সংখ্যার কোড)' : 'Live Group Exam Room (4-Digit Code)'}
                        </h3>
                      </div>
                      <span className="font-mono-tabular text-[11px] font-semibold text-cyan-300">
                        {isBn ? `সর্বোচ্চ ${MAX_GROUP_ROOM_PARTICIPANTS} জন` : `Up to ${MAX_GROUP_ROOM_PARTICIPANTS}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {isBn
                        ? 'একজন হোস্ট রুম কোড বা লিংক শেয়ার করুন, ২–৩০ জন বন্ধু যোগ দিন, তারপর হোস্ট "পরীক্ষা শুরু করুন" চাপলেই সবার ফোনে একই প্রশ্নপত্র চালু হবে।'
                        : 'Share one 4-digit room code or link with 2–30 classmates. When Host taps Start, everyone receives the exact same question paper with live rank tracking.'}
                    </p>

                    {roomRole === 'host' && hostedRoomCode && roomStatus === 'hosting' ? (
                      <div className="mt-4 rounded-xl border border-cyan-400/45 bg-[#090D16] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-400">
                            {isBn ? 'গ্রুপ রুম কোড (হোস্ট)' : 'Group Room Code (Host)'}
                          </span>
                          <span className="font-mono-tabular text-xs font-bold text-emerald-300">
                            {groupParticipants.length}/{MAX_GROUP_ROOM_PARTICIPANTS}{' '}
                            {isBn ? 'যুক্ত হয়েছে' : 'joined'}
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
                            <span>
                              {copiedRoomCode
                                ? isBn
                                  ? 'কপি হয়েছে'
                                  : 'Copied'
                                : isBn
                                  ? 'লিংক কপি'
                                  : 'Copy Link'}
                            </span>
                          </button>
                        </div>

                        {/* Live Joined Candidates Roster */}
                        <div className="mt-3 rounded-lg border border-slate-800 bg-[#0E1524] p-2.5">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>
                              {isBn ? 'যুক্ত পরীক্ষার্থীদের তালিকা:' : 'Joined Candidates:'}
                            </span>
                            <span className="flex items-center gap-1 text-cyan-300">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              {isBn ? 'আরও বন্ধু যোগ দিতে পারেন' : 'Open for invites'}
                            </span>
                          </div>
                          <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                            {groupParticipants.map((p) => (
                              <span
                                key={p.id}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                                  p.isHost
                                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                                    : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                                }`}
                              >
                                {p.name}
                                {p.isHost ? (isBn ? ' (হোস্ট)' : ' (Host)') : ''}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Start Exam for All Button */}
                        <button
                          type="button"
                          onClick={handleHostStartGroupExam}
                          className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.28)] transition-transform hover:bg-emerald-300 active:scale-[0.98]"
                        >
                          <Play className="h-4 w-4 fill-slate-950" />
                          <span>
                            {isBn
                              ? `সবার জন্য পরীক্ষা শুরু করুন (${groupParticipants.length} জন)`
                              : `Start Exam for All (${groupParticipants.length} ${
                                  groupParticipants.length === 1 ? 'Candidate' : 'Candidates'
                                })`}
                          </span>
                        </button>

                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <a
                            href={buildExamRoomWhatsAppUrl(
                              hostedRoomCode,
                              playerName,
                              selectedExam,
                              lang,
                              groupRoomFormat
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => soundEngine.playTap()}
                            className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 whitespace-nowrap"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            <span>{isBn ? 'WhatsApp গ্রুপে পাঠান' : 'Invite via WhatsApp'}</span>
                          </a>

                          <button
                            type="button"
                            onClick={handleCancelExamRoom}
                            className="flex min-h-10 items-center justify-center rounded-xl border border-slate-700 px-3.5 text-xs font-semibold text-slate-300 hover:text-white"
                          >
                            {isBn ? 'বাতিল' : 'Close'}
                          </button>
                        </div>
                      </div>
                    ) : roomRole === 'guest' && roomStatus === 'waiting-guest' && joinedRoomCode ? (
                      <div className="mt-4 rounded-xl border border-emerald-400/45 bg-[#090D16] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-sm font-extrabold text-emerald-300">
                            {isBn ? `রুম #${joinedRoomCode}-এ যুক্ত!` : `Joined Room #${joinedRoomCode}!`}
                          </span>
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            {isBn ? 'হোস্ট শুরু করার অপেক্ষায়...' : 'Waiting for Host...'}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-300">
                          {groupRoomFormat === 'official'
                            ? isBn
                              ? `নির্ধারিত পেপার: ${officialPattern.titleBn} (${officialPattern.totalQuestions} প্রশ্ন · ${officialPattern.totalMarks} নম্বর)`
                              : `Paper: ${officialPattern.titleEn} (${officialPattern.totalQuestions} Qs · ${officialPattern.totalMarks} Marks)`
                            : isBn
                              ? `নির্ধারিত পেপার: ${selectedExamDef.labelBn} · দ্রুত ১০ প্রশ্নের যুদ্ধ`
                              : `Paper: ${selectedExamDef.labelEn} · Rapid 10-Q Speed Battle`}
                        </p>

                        <div className="mt-3 rounded-lg border border-slate-800 bg-[#0E1524] p-2.5">
                          <p className="text-[11px] text-slate-400">
                            {isBn
                              ? `রুমের পরীক্ষার্থীরা (${groupParticipants.length} জন):`
                              : `Candidates in Room (${groupParticipants.length}):`}
                          </p>
                          <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                            {groupParticipants.map((p) => (
                              <span
                                key={p.id}
                                className={`inline-flex items-center rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                                  p.id === localParticipantIdRef.current
                                    ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-100'
                                    : 'border-slate-700 bg-slate-900 text-slate-200'
                                }`}
                              >
                                {p.name}
                                {p.isHost ? (isBn ? ' (হোস্ট)' : ' (Host)') : ''}
                              </span>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleCancelExamRoom}
                          className="mt-3 flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-700 px-3.5 text-xs font-semibold text-slate-300 hover:text-white"
                        >
                          {isBn ? 'রুম থেকে বের হন' : 'Leave Room'}
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        <button
                          type="button"
                          onClick={handleCreateExamRoom}
                          disabled={roomStatus === 'joining'}
                          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                        >
                          <Users className="h-4 w-4" />
                          <span>
                            {isBn
                              ? 'নতুন গ্রুপ পরীক্ষা রুম তৈরি করুন'
                              : 'Create Group Exam Room (4-Digit Code)'}
                          </span>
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
   * STAGE 2: ACTIVE EXAM QUIZ / OFFICIAL CBT MOCK / LIVE GROUP EXAM
   * ============================================================================ */
  if (stage === 'playing' && activeQuestion) {
    const subjectDef = getExamSubjectDef(activeQuestion.subject);
    const questionText = isBn ? activeQuestion.questionBn : activeQuestion.questionEn;
    const optionsList = isBn ? activeQuestion.optionsBn : activeQuestion.optionsEn;
    const explanationText = isBn ? activeQuestion.explanationBn : activeQuestion.explanationEn;
    const progressPct = isOfficialRun
      ? Math.round((cbtSelections.size / Math.max(1, questions.length)) * 100)
      : Math.round(((currentIndex + (revealed ? 1 : 0)) / Math.max(1, questions.length)) * 100);
    const isUrgent = secondsLeft <= (isOfficialRun ? 120 : 30);
    const isLastQuestion = currentIndex + 1 >= questions.length;
    const cbtChosenIdx = cbtSelections.get(currentIndex);
    const isCurrentMarked = markedForReview.has(currentIndex);
    const activeRoomCodeDisplay = hostedRoomCode ?? joinedRoomCode;

    const myDisplayScore = isRapidSpeedScoring ? liveBattleSummary.score : liveSoloSummary.score;
    const showSeededOpponentStrip = isSeededBattleRun && incomingBattleSeed !== null;

    return (
      <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#080C14] text-slate-100 pt-safe pb-safe touch-manipulation overscroll-y-none select-none">
        <div className="mx-auto flex w-full max-w-3xl flex-col px-4 pt-4 pb-16 sm:px-6 sm:pt-6">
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

              {!isOfficialRun && (
                <span className={`hidden font-mono-tabular text-xs font-semibold sm:inline ${runLevelTier.accent}`}>
                  · {isBn ? `লে ${activeRunLevel} (${runLevelTier.labelBn})` : `Lv ${activeRunLevel} (${runLevelTier.labelEn})`}
                </span>
              )}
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

              {/* Live Score or CBT Answered Pill */}
              <div className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0E1524] px-3 font-mono-tabular text-xs font-bold text-emerald-300">
                {isOfficialRun ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {cbtSelections.size}/{questions.length}
                    </span>
                  </>
                ) : (
                  <>
                    <Target className="h-3.5 w-3.5" />
                    <span>
                      {isRapidSpeedScoring
                        ? `${myDisplayScore} pts`
                        : `${formatExamScore(myDisplayScore)}/${maxPossibleMarks}`}
                    </span>
                  </>
                )}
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

          {/* Live Group Exam Room Rank Strip + Expandable Live Leaderboard */}
          {isGroupRun && (
            <div className="mt-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/40 bg-[#0E1524] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                    <Trophy className="h-3.5 w-3.5" />
                    {isBn
                      ? `র‍্যাঙ্ক #${myGroupRank}/${Math.max(1, groupParticipants.length)}`
                      : `Rank #${myGroupRank}/${Math.max(1, groupParticipants.length)}`}
                  </span>
                  {activeRoomCodeDisplay && (
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      · {isBn ? `রুম #${activeRoomCodeDisplay}` : `Room #${activeRoomCodeDisplay}`}
                    </span>
                  )}
                  {groupParticipants[0] && (
                    <span className="hidden text-[11px] text-slate-300 sm:inline">
                      · {isBn ? 'শীর্ষে:' : 'Leader:'}{' '}
                      <strong className="text-cyan-300">{groupParticipants[0].name}</strong> (
                      {formatExamScore(groupParticipants[0].score)}
                      {activeGroupFormat === 'official'
                        ? `/${groupParticipants[0].maxMarks}`
                        : ' pts'}
                      )
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setLiveLeaderboardOpen((prev) => !prev);
                  }}
                  className="flex min-h-8 items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-400/25 whitespace-nowrap"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    {liveLeaderboardOpen
                      ? isBn
                        ? 'লিডারবোর্ড লুকান'
                        : 'Hide Ranks'
                      : isBn
                        ? `লাইভ র‍্যাঙ্ক (${groupParticipants.length})`
                        : `Live Ranks (${groupParticipants.length})`}
                  </span>
                </button>
              </div>

              {liveLeaderboardOpen && (
                <GroupExamLeaderboard
                  participants={groupParticipants}
                  localParticipantId={localParticipantIdRef.current}
                  isOfficialFormat={activeGroupFormat === 'official'}
                  compact
                  isBn={isBn}
                />
              )}
            </div>
          )}

          {/* 1v1 Seeded Battle Opponent Target Strip */}
          {showSeededOpponentStrip && (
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
                  {opponentBattle.correctCount}/10 · {isBn ? 'লক্ষ্য স্কোর' : 'Target'}
                </div>
              </div>
            </div>
          )}

          {/* Official CBT Section Tabs & Expandable Question Palette (Q1..Q50/Q80/Q100) */}
          {isOfficialRun && (
            <ExamQuestionPalette
              pattern={officialPattern}
              questions={questions}
              currentIndex={currentIndex}
              selections={cbtSelections}
              markedForReview={markedForReview}
              paletteOpen={paletteOpen}
              isBn={isBn}
              onTogglePalette={() => {
                soundEngine.playTap();
                setPaletteOpen((prev) => !prev);
              }}
              onJumpToQuestion={handleJumpToQuestion}
            />
          )}

          {/* Progress Bar */}
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Question Card */}
          <main className="mt-4 rounded-2xl border border-slate-800/90 bg-[#0E1524] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                {activeQuestion.sectionCode && (
                  <>
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {isBn ? `বিভাগ ${activeQuestion.sectionCode}` : `Sec ${activeQuestion.sectionCode}`}
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span className={`font-semibold ${subjectDef.accentClass}`}>
                  {isBn ? subjectDef.shortBn : subjectDef.shortEn}
                </span>
                {selectedSubject === 'math' && selectedMathChapter !== 'all' && !isOfficialRun && !isRapidSpeedScoring && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-amber-300">
                      {isBn ? selectedMathChapterDef.labelBn : selectedMathChapterDef.labelEn}
                    </span>
                  </>
                )}
                {selectedSubject === 'gk' && selectedGkTopic !== 'all' && !isOfficialRun && !isRapidSpeedScoring && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-cyan-300">
                      {isBn ? selectedGkTopicDef.labelBn : selectedGkTopicDef.labelEn}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{isBn ? selectedExamDef.labelBn : selectedExamDef.labelEn}</span>
              </div>
              <span className="font-mono-tabular">
                {isRapidSpeedScoring
                  ? isBn
                    ? '+১০০ ও স্পিড বোনাস'
                    : '+100 & Speed'
                  : negativeMarking
                    ? `+${activeMarksPerCorrect} / −${activeNegativePenalty}`
                    : `+${activeMarksPerCorrect} / 0`}
              </span>
            </div>

            <div className="mt-4 flex items-start justify-between gap-3">
              <h2 className="font-display text-lg leading-snug font-bold text-slate-50 sm:text-xl">
                {questionText}
              </h2>
              {isOfficialRun && isCurrentMarked && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-violet-400/50 bg-violet-500/15 px-2 py-1 text-[10px] font-bold text-violet-200">
                  <Bookmark className="h-3 w-3 fill-violet-300" />
                  {isBn ? 'রিভিউ' : 'Review'}
                </span>
              )}
            </div>

            {/* 4 Options */}
            <div className="mt-6 grid grid-cols-1 gap-3">
              {optionsList.map((optText, idx) => {
                const isSelected = isOfficialRun ? cbtChosenIdx === idx : currentSelection === idx;
                const isRightOption = idx === activeQuestion.correctIndex;

                let stateClasses =
                  'border-slate-800 bg-[#090D16] text-slate-100 hover:border-cyan-400/60 hover:bg-[#111A2D]';
                if (isOfficialRun) {
                  if (isSelected) {
                    stateClasses =
                      'border-cyan-400/85 bg-cyan-500/15 text-cyan-50 shadow-[0_0_18px_rgba(6,182,212,0.16)]';
                  }
                } else if (revealed) {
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
                    disabled={!isOfficialRun && revealed}
                    onClick={() => handleChooseOption(idx)}
                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all duration-150 active:scale-[0.99] disabled:cursor-default ${stateClasses}`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono-tabular text-xs font-bold ${
                          isOfficialRun && isSelected
                            ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                            : !isOfficialRun && revealed && isRightOption
                              ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                              : !isOfficialRun && revealed && isSelected && !isRightOption
                                ? 'border-rose-400 bg-rose-400 text-slate-950'
                                : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="leading-snug">{optText}</span>
                    </div>

                    {isOfficialRun && isSelected && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-cyan-300" />
                    )}
                    {!isOfficialRun && revealed && isRightOption && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    )}
                    {!isOfficialRun && revealed && isSelected && !isRightOption && (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Step-by-Step Solution Panel (Non-CBT Practice & Rapid Speed Modes) */}
            {!isOfficialRun && revealed && (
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
                      ? isRapidSpeedScoring && lastBattleGain
                        ? isBn
                          ? `সঠিক উত্তর! +${lastBattleGain.points} পয়েন্ট (+${lastBattleGain.speedBonus} স্পিড বোনাস)`
                          : `Correct! +${lastBattleGain.points} pts (+${lastBattleGain.speedBonus} speed bonus)`
                        : isBn
                          ? `সঠিক উত্তর! (+${activeMarksPerCorrect} নম্বর)`
                          : `Correct Answer! (+${activeMarksPerCorrect} Marks)`
                      : isRapidSpeedScoring
                        ? isBn
                          ? `ভুল উত্তর (০ পয়েন্ট) · সঠিক: ${OPTION_LETTERS[activeQuestion.correctIndex]}`
                          : `Incorrect (0 pts) · Correct: ${OPTION_LETTERS[activeQuestion.correctIndex]}`
                        : isBn
                          ? `ভুল উত্তর (${negativeMarking ? `−${activeNegativePenalty} নম্বর` : '০ নম্বর'}) · সঠিক: ${OPTION_LETTERS[activeQuestion.correctIndex]}`
                          : `Incorrect (${negativeMarking ? `−${activeNegativePenalty} Marks` : '0 Marks'}) · Correct: ${OPTION_LETTERS[activeQuestion.correctIndex]}`}
                  </span>
                  <span className="text-[11px] font-semibold text-cyan-300">
                    {isBn ? 'ধাপে ধাপে সমাধান' : 'Step-by-Step Solution'}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">{explanationText}</p>
              </div>
            )}

            {/* Bottom Controls */}
            {isOfficialRun ? (
              <div className="mt-6 space-y-3 border-t border-slate-800/80 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => {
                        soundEngine.playTap();
                        setCurrentIndex((prev) => Math.max(0, prev - 1));
                      }}
                      className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#090D16] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-40 whitespace-nowrap"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>{isBn ? 'পূর্ববর্তী' : 'Prev'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleMarkForReview}
                      className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isCurrentMarked
                          ? 'border-violet-400/75 bg-violet-500/20 text-violet-100'
                          : 'border-slate-700 bg-[#090D16] text-slate-300 hover:border-violet-400/50 hover:text-violet-200'
                      }`}
                    >
                      <Bookmark
                        className={`h-4 w-4 ${isCurrentMarked ? 'fill-violet-300 text-violet-300' : ''}`}
                      />
                      <span>{isBn ? 'রিভিউ মার্ক' : 'Mark Review'}</span>
                    </button>

                    {cbtChosenIdx !== undefined && (
                      <button
                        type="button"
                        onClick={handleClearCbtResponse}
                        className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2 text-xs font-semibold text-slate-400 hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{isBn ? 'মুছুন' : 'Clear'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isLastQuestion && (
                      <button
                        type="button"
                        onClick={handleAdvanceNext}
                        className="flex min-h-11 items-center gap-1.5 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition-transform hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
                      >
                        <span>{isBn ? 'পরবর্তী প্রশ্ন' : 'Save & Next'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setSubmitConfirmOpen(true);
                      }}
                      className="flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.25)] transition-transform hover:bg-emerald-300 active:scale-[0.98] whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{isBn ? 'পরীক্ষা জমা দিন' : 'Submit Exam'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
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

                    {!isRapidSpeedScoring && (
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
                        ? isGroupRun
                          ? isBn
                            ? 'গ্রুপ লিডারবোর্ড দেখুন'
                            : 'View Group Leaderboard'
                          : isSeededBattleRun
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
            )}
          </main>
        </div>

        {/* Inline CBT Submit Confirmation Modal (No window.confirm) */}
        {isOfficialRun && submitConfirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-2xl border border-cyan-400/40 bg-[#0E1524] p-6 shadow-2xl">
              <h3 className="font-display text-lg font-extrabold text-slate-50">
                {isBn ? 'পরীক্ষা চূড়ান্তভাবে জমা দেবেন?' : 'Submit Official Mock Exam?'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {isBn
                  ? 'জমা দেওয়ার পর আপনার পূর্ণাঙ্গ বিষয়-ভিত্তিক স্কোরকার্ড ও প্রতিটি প্রশ্নের সমাধান দেখতে পাবেন।'
                  : 'Once submitted, your complete Subject-Wise Scorecard and step-by-step answer key will be generated.'}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl border border-slate-800 bg-[#090D16] p-3 text-center">
                <div>
                  <div className="font-mono-tabular text-lg font-extrabold text-emerald-300">
                    {cbtSelections.size}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isBn ? 'উত্তর দেওয়া' : 'Answered'}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-lg font-extrabold text-violet-300">
                    {markedForReview.size}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isBn ? 'রিভিউ মার্ক' : 'Review'}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-lg font-extrabold text-slate-300">
                    {Math.max(0, questions.length - cbtSelections.size)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isBn ? 'বাকি আছে' : 'Unanswered'}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setSubmitConfirmOpen(false);
                  }}
                  className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-200 hover:text-white"
                >
                  {isBn ? 'পরীক্ষায় ফিরুন' : 'Continue Test'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    finalizeExam(buildRecordsFromCbtSelections(cbtSelections, questions), elapsedSeconds);
                  }}
                  className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-extrabold text-slate-950 hover:bg-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isBn ? 'জমা নিশ্চিত করুন' : 'Confirm Submit'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ============================================================================
   * STAGE 3: RESULT SCORECARD (GROUP LEADERBOARD / 1v1 DUEL / OFFICIAL SCORECARD)
   * ============================================================================ */
  const availableReviewSubjects = Array.from(
    new Set(questions.map((q) => q.subject))
  ) as OfficialSectionSubject[];
  const activeReviewSection =
    reviewSectionFilter !== 'all' && availableReviewSubjects.includes(reviewSectionFilter)
      ? reviewSectionFilter
      : 'all';

  const filteredReviewItems = questions
    .map((q, idx) => ({
      q,
      idx,
      record: answers.find((a) => a.questionIndex === idx) ?? null,
    }))
    .filter((item) => {
      if (activeReviewSection !== 'all' && item.q.subject !== activeReviewSection) {
        return false;
      }
      if (reviewFilter === 'wrong') {
        return !item.record || !item.record.isCorrect;
      }
      return true;
    });

  const hasKnownOpponentScore = isSeededBattleRun && incomingBattleSeed !== null;

  const myBattleScore = liveBattleSummary.score;
  const oppBattleScore = opponentBattle.score;
  const battleVerdict: 'win' | 'loss' | 'tie' | 'waiting' = !hasKnownOpponentScore
    ? 'waiting'
    : myBattleScore > oppBattleScore
      ? 'win'
      : myBattleScore < oppBattleScore
        ? 'loss'
        : 'tie';

  const beatSoloChallenge =
    activeRunKind === 'solo' &&
    activeChallenge !== null &&
    liveSoloSummary.score > activeChallenge.targetScore;
  const tiedSoloChallenge =
    activeRunKind === 'solo' &&
    activeChallenge !== null &&
    liveSoloSummary.score === activeChallenge.targetScore;

  const missedCountTotal = isRapidSpeedScoring
    ? liveBattleSummary.wrongCount + liveBattleSummary.skippedCount
    : liveSoloSummary.wrongCount + liveSoloSummary.skippedCount;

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

        {/* RESULT HERO: GROUP EXAM LEADERBOARD vs 1v1 SEEDED BATTLE vs SOLO SCORECARD */}
        {isGroupRun ? (
          <>
            <section className="mt-5 rounded-2xl border border-amber-400/45 bg-gradient-to-br from-[#161528] via-[#0E1524] to-[#0B1B24] p-6">
              <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                <div>
                  <p className="text-xs font-semibold text-amber-300">
                    {isBn
                      ? `গ্রুপ পরীক্ষা রুম #${hostedRoomCode ?? joinedRoomCode ?? ''} · ${
                          activeGroupFormat === 'official'
                            ? officialPattern.titleBn
                            : `${selectedExamDef.labelBn} · দ্রুত ১০ প্রশ্ন`
                        }`
                      : `Group Exam Room #${hostedRoomCode ?? joinedRoomCode ?? ''} · ${
                          activeGroupFormat === 'official'
                            ? officialPattern.titleEn
                            : `${selectedExamDef.labelEn} · Rapid 10-Q`
                        }`}
                  </p>
                  <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-50 sm:text-3xl">
                    {myGroupRank === 1
                      ? isBn
                        ? `🏆 র‍্যাঙ্ক #১! আপনি গ্রুপে শীর্ষে আছেন!`
                        : `🏆 Rank #1! You Lead the Exam Room!`
                      : isBn
                        ? `র‍্যাঙ্ক #${myGroupRank} (${groupParticipants.length} জনের মধ্যে)`
                        : `Finished Rank #${myGroupRank} of ${groupParticipants.length}`}
                  </h1>
                  <p className="mt-1 text-xs text-slate-300">
                    {isBn
                      ? `প্রোফাইলে +${lastXpEarned} XP যোগ হয়েছে · অন্য বন্ধুরা জমা দেওয়ার সাথে সাথে নিচের লিডারবোর্ড লাইভ আপডেট হবে।`
                      : `+${lastXpEarned} XP credited to your Profile · Leaderboard updates live as other candidates submit.`}
                  </p>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="font-mono-tabular text-4xl font-extrabold text-cyan-300 sm:text-5xl">
                    {activeGroupFormat === 'official'
                      ? formatExamScore(liveSoloSummary.score)
                      : liveBattleSummary.score}
                  </span>
                  <span className="font-mono-tabular text-base font-semibold text-slate-400">
                    {activeGroupFormat === 'official' ? `/ ${maxPossibleMarks}` : 'pts'}
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-4 sm:grid-cols-5">
                <div>
                  <div className="text-xs text-slate-400">{isBn ? 'সঠিকতা' : 'Accuracy'}</div>
                  <div className="font-mono-tabular mt-1 text-xl font-bold text-emerald-300">
                    {activeGroupFormat === 'official'
                      ? liveSoloSummary.accuracy
                      : liveBattleSummary.accuracy}
                    %
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">{isBn ? 'সঠিক' : 'Correct'}</div>
                  <div className="font-mono-tabular mt-1 text-xl font-bold text-slate-50">
                    {activeGroupFormat === 'official'
                      ? liveSoloSummary.correctCount
                      : liveBattleSummary.correctCount}
                    /{questions.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">{isBn ? 'ভুল' : 'Wrong'}</div>
                  <div className="font-mono-tabular mt-1 text-xl font-bold text-rose-300">
                    {activeGroupFormat === 'official'
                      ? liveSoloSummary.wrongCount
                      : liveBattleSummary.wrongCount}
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

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-4">
                {roomRole === 'host' && (
                  <button
                    type="button"
                    onClick={handleHostStartGroupExam}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>
                      {isBn
                        ? `সবার জন্য নতুন পেপার শুরু (${groupParticipants.length} জন)`
                        : `Start New Group Paper (${groupParticipants.length})`}
                    </span>
                  </button>
                )}

                {roomRole === 'guest' && p2pConnected && (
                  <span className="text-xs font-medium text-cyan-300">
                    {isBn
                      ? 'হোস্ট নতুন টেস্ট শুরু করলে স্বয়ংক্রিয়ভাবে আপনার ফোনে চালু হবে।'
                      : 'Stay here — if Host starts a fresh test, it launches automatically.'}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    destroyPeer();
                    setStage('lobby');
                  }}
                  className="ml-auto flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0E1524] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap"
                >
                  <span>{isBn ? 'লবিতে ফিরুন' : 'Back to Exam Lobby'}</span>
                </button>
              </div>
            </section>

            {/* Full Live Multi-Player Group Leaderboard */}
            <GroupExamLeaderboard
              participants={groupParticipants}
              localParticipantId={localParticipantIdRef.current}
              isOfficialFormat={activeGroupFormat === 'official'}
              isBn={isBn}
            />

            {/* Subject-Wise Breakdown Scorecard for Official Group Paper */}
            {activeGroupFormat === 'official' && (
              <SubjectWiseScorecard
                breakdown={detailedSubjectBreakdown}
                totalScore={liveSoloSummary.score}
                totalMaxMarks={maxPossibleMarks}
                isBn={isBn}
              />
            )}
          </>
        ) : isSeededBattleRun ? (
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
                          {formatClock(opponentBattle.timeTakenSec)}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">{isBn ? 'স্ট্যাটাস' : 'Status'}</span>
                        <div className="mt-0.5 text-sm font-bold text-cyan-300">
                          {isBn ? 'সম্পন্ন' : 'Finished'}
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
                onClick={() => {
                  setIncomingBattleSeed(null);
                  handleStartSeededBattle(null);
                }}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isBn ? 'নতুন ১ বনাম ১ খেলুন' : 'New 1v1 Battle'}</span>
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
          /* SOLO SCORECARD (OFFICIAL FULL MOCK / 20-Q / 10-Q SPRINT) */
          <>
            <section className="mt-5 rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-[#0F1B30] via-[#0E1524] to-[#0B1721] p-6">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="text-xs font-semibold text-emerald-300">
                    {selectedMode === 'official'
                      ? isBn
                        ? `${officialPattern.titleBn} · পূর্ণাঙ্গ আসল পরীক্ষা মক (${officialPattern.totalQuestions}Q)`
                        : `${officialPattern.titleEn} · Official Pattern Full Mock (${officialPattern.totalQuestions}Q)`
                      : isBn
                        ? `${selectedExamDef.labelBn} · লেভেল ${activeRunLevel} (${runLevelTier.labelBn}) · ${selectedMode === 'mock' ? '২০-প্রশ্নের মক টেস্ট' : '১০-প্রশ্নের স্প্রিন্ট'}`
                        : `${selectedExamDef.labelEn} · Level ${activeRunLevel} (${runLevelTier.labelEn}) · ${selectedMode === 'mock' ? '20-Question Mock Test' : '10-Question Sprint'}`}
                  </p>
                  <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-50 sm:text-3xl">
                    {selectedMode === 'official'
                      ? isBn
                        ? 'পূর্ণাঙ্গ মক টেস্ট সম্পন্ন হয়েছে!'
                        : 'Official Exam Mock Complete!'
                      : isBn
                        ? 'পরীক্ষা সম্পন্ন হয়েছে!'
                        : 'Exam Practice Complete!'}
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
                    {liveSoloSummary.correctCount}/{questions.length}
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

            {/* Subject-Wise Breakdown Scorecard */}
            <SubjectWiseScorecard
              breakdown={detailedSubjectBreakdown}
              totalScore={liveSoloSummary.score}
              totalMaxMarks={maxPossibleMarks}
              isBn={isBn}
            />
          </>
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
                {isBn ? `ভুল/বাকি (${missedCountTotal})` : `Missed (${missedCountTotal})`}
              </button>
            </div>
          </div>

          {/* Section Filter Tabs when Paper Has Multiple Subjects */}
          {availableReviewSubjects.length > 1 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setReviewSectionFilter('all');
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeReviewSection === 'all'
                    ? 'border-emerald-400/75 bg-emerald-400/15 text-emerald-100'
                    : 'border-slate-800 bg-[#0E1524] text-slate-400 hover:text-white'
                }`}
              >
                {isBn ? 'সব বিভাগ' : 'All Sections'}
              </button>
              {availableReviewSubjects.map((subj) => {
                const sDef = getExamSubjectDef(subj);
                const active = activeReviewSection === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setReviewSectionFilter(subj);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-cyan-400/75 bg-cyan-400/15 text-cyan-100'
                        : 'border-slate-800 bg-[#0E1524] text-slate-400 hover:text-white'
                    }`}
                  >
                    {isBn ? sDef.shortBn : sDef.shortEn}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-4 space-y-3">
            {filteredReviewItems.length === 0 ? (
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5 text-center text-sm font-medium text-emerald-200">
                {isBn
                  ? 'অসাধারণ! এই বিভাগে আপনার একটিও ভুল বা বাকি প্রশ্ন নেই!'
                  : 'Perfect run! You have zero missed or wrong questions in this filter.'}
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
                        {q.sectionCode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular font-semibold text-amber-300">
                              {isBn ? `বিভাগ ${q.sectionCode}` : `Sec ${q.sectionCode}`}
                            </span>
                          </>
                        )}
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
                          ? isRapidSpeedScoring
                            ? `+${record?.battlePoints ?? 100} pts`
                            : isBn
                              ? `সঠিক (+${activeMarksPerCorrect})`
                              : `Correct (+${activeMarksPerCorrect})`
                          : isSkipped
                            ? isBn
                              ? 'এড়িয়ে যাওয়া (০)'
                              : 'Skipped (0)'
                            : isRapidSpeedScoring
                              ? isBn
                                ? 'ভুল (০)'
                                : 'Wrong (0)'
                              : isBn
                                ? `ভুল (${negativeMarking ? `−${activeNegativePenalty}` : '০'})`
                                : `Wrong (${negativeMarking ? `−${activeNegativePenalty}` : '0'})`}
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
