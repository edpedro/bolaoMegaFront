export type Role = 'USER' | 'ADMIN';

export type PaymentStatus = 'PENDING' | 'PAID' | 'CANCELLED';

export type GameOrigin = 'USER' | 'AI';

export type AiGenerationStatus =
  | 'NOT_STARTED'
  | 'PENDING'
  | 'PROCESSING'
  | 'DONE'
  | 'FAILED';

export interface AuthUser {
  id: string;
  name: string;
  role: Role;
}

export interface AuthenticatedUser extends AuthUser {
  isActive: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RegisteredUser extends AuthUser {
  createdAt: string;
}

export interface RegisterPayload {
  name: string;
  cpf: string;
}

export interface CpfStatusResponse {
  registered: boolean;
}

export interface LastContest {
  contestNumber: number;
  drawDate: string;
  numbers: number[];
  prizeEstimated: string;
  checkedGames: number;
  gamesWithHits: number;
  quina: number;
  sena: number;
}

export interface DashboardGame {
  id: string;
  participationId: string;
  targetContestNumber: number;
  origin: GameOrigin;
  numbers: number[];
  paymentStatus: PaymentStatus;
  createdAt: string;
  hits: number | null;
  hitNumbers: number[];
  resultLabel: ResultLabel | null;
}

export interface MyDashboard {
  totalParticipants: number;
  totalCombinations: number;
  myGamesCount: number;
  awaitingPayment: number;
  confirmedGames: number;
  prizePerParticipant: number;
  paidParticipantsCount: number;
  lastContest: LastContest | null;
  games: DashboardGame[];
  canCreateManualGame: boolean;
  aiGameGenerated: boolean;
  pendingManualGameParticipationId: string | null;
}

export interface ApiErrorPayload {
  statusCode?: number;
  code?: string;
  message?: string | string[];
  details?: unknown;
  traceId?: string;
  timestamp?: string;
  path?: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export type ParticipationStatusView = PaymentStatus | 'NONE';

export type ResultLabel = 'QUADRA' | 'QUINA' | 'SENA' | null;

export interface PublicParticipant {
  id: string;
  name: string;
  gamesCount: number;
  participationsCount: number;
  participationStatus: ParticipationStatusView;
  createdAt: string;
}

export interface GameCombination {
  id: string;
  numbers: number[];
  normalizedCombination: string;
  origin: GameOrigin;
  algorithmVersion: string | null;
}

export interface GameResultView {
  contestId: string;
  contestNumber: number;
  hits: number;
  hitNumbers: number[];
  checkedAt: string;
  resultLabel: ResultLabel;
}

export interface ParticipationGameView extends GameCombination {
  createdAt: string;
  result: GameResultView | null;
}

export interface ParticipationView {
  id: string;
  targetContestNumber: number;
  amountCents: number;
  paymentStatus: PaymentStatus;
  aiGenerationStatus: AiGenerationStatus;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  manualGame: ParticipationGameView | null;
  aiGame: ParticipationGameView | null;
  games: ParticipationGameView[];
}

export interface CreatedParticipation extends ParticipationView {
  manualGame: ParticipationGameView;
}

export interface GameView {
  id: string;
  participationId: string;
  targetContestNumber: number;
  origin: GameOrigin;
  numbers: number[];
  normalizedCombination: string;
  algorithmVersion: string | null;
  createdAt: string;
  paymentStatus: PaymentStatus;
  aiGenerationStatus: AiGenerationStatus;
  participant: { id: string; name: string };
  manualGame: GameCombination | null;
  aiGame: GameCombination | null;
  hits: number | null;
  hitNumbers: number[];
  resultLabel: ResultLabel;
  result: GameResultView | null;
}

export interface PaymentSettings {
  amountCents: number;
  pixKey: string;
  receiverName: string;
  receiverCity: string;
  qrCodeImage: string | null;
  pixCopyPaste: string;
  updatedAt: string;
}

export interface ParticipationPayment {
  participationId: string;
  targetContestNumber: number;
  amountCents: number;
  paymentStatus: PaymentStatus;
  aiGenerationStatus: AiGenerationStatus;
  createdAt: string;
  paidAt: string | null;
  paidByAdminId: string | null;
  cancelledAt: string | null;
  manualNumbers: number[];
  aiGame: {
    id: string;
    numbers: number[];
    algorithmVersion: string | null;
  } | null;
  pix: PaymentSettings | null;
}

export interface Contest {
  id: string;
  contestNumber: number;
  drawDate: string;
  numbers: number[];
  prizeEstimated: string;
  status: string;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
  resultsCount: number;
}

export interface ContestStatusBadgeProps {
  status: string;
}

export interface CreateContestPayload {
  contestNumber: number;
  drawDate: string;
  numbers: number[];
  prizeEstimated?: number;
  status?: string;
}

export interface UpdateContestPayload {
  drawDate?: string;
  numbers?: number[];
  prizeEstimated?: number;
  status?: string;
  reason: string;
}

export interface ResultsSummary {
  checkedGames: number;
  byHits: Record<string, number>;
  quadra: number;
  quina: number;
  sena: number;
}

export interface ContestResultItem {
  gameId: string;
  participationId: string;
  participant: { id: string; name: string };
  origin: GameOrigin;
  numbers: number[];
  normalizedCombination: string;
  hits: number;
  hitNumbers: number[];
  resultLabel: ResultLabel;
  checkedAt: string;
}

export interface ContestResults {
  contest: Contest;
  summary: ResultsSummary;
  data: ContestResultItem[];
  meta: PaginationMeta;
}

export interface FrequencyRank {
  number: number;
  frequency: number;
  percentage: number;
}

export interface NumberStatistic {
  number: number;
  totalFrequency: number;
  frequencyPercentage: number;
  lastAppearance: string | null;
  lastContestNumber: number | null;
  drawsSinceLastAppearance: number | null;
}

export interface StatisticsResult {
  window: string;
  contestsAnalyzed: number;
  latestContestNumber: number | null;
  totalNumbersDrawn: number;
  generatedAt: string;
  mostFrequent: FrequencyRank[];
  leastFrequent: FrequencyRank[];
  numbers: NumberStatistic[];
  distributions: {
    evenOdd: {
      even: number;
      odd: number;
      evenPercentage: number;
      oddPercentage: number;
    };
    lowHigh: {
      low: number;
      high: number;
      lowPercentage: number;
      highPercentage: number;
    };
    byDecade: Record<string, number>;
  };
}

export interface DashboardPeriodPoint {
  date: string;
  count: number;
}

export interface NumberDistributionItem {
  number: number;
  count: number;
  percentage: number;
}

export interface AdminDashboard {
  generatedAt: string;
  totalParticipants: number;
  totalParticipations: number;
  pendingParticipations: number;
  paidParticipations: number;
  cancelledParticipations: number;
  pendingAmountCents: number;
  collectedAmountCents: number;
  manualGames: number;
  aiGames: number;
  lastContest: LastContest | null;
  participationsByPeriod: DashboardPeriodPoint[];
  paymentsByStatus: Record<PaymentStatus, number>;
  gamesByOrigin: Record<GameOrigin, number>;
  numberDistribution: NumberDistributionItem[];
}

export interface AdminUserSummary extends PublicParticipant {
  cpfMasked: string;
  role: Role;
  isActive: boolean;
  manualGameCreatedAt: string | null;
  aiGameGeneratedAt: string | null;
}

export interface ReleaseManualGameResult {
  userId: string;
  alreadyReleased: boolean;
  removedDeletedManualGames: number;
  manualGameCreatedAt: string | null;
  aiGameGeneratedAt: string | null;
}

export interface AdminUserParticipationGame {
  id: string;
  numbers: number[];
  normalizedCombination: string;
  origin: GameOrigin;
  algorithmVersion: string | null;
}

export interface AdminUserParticipation {
  id: string;
  targetContestNumber: number;
  amountCents: number;
  paymentStatus: PaymentStatus;
  aiGenerationStatus: AiGenerationStatus;
  createdAt: string;
  paidAt: string | null;
  games: AdminUserParticipationGame[];
}

export interface AdminUserDetail extends AdminUserSummary {
  updatedAt: string;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  participations: AdminUserParticipation[];
}

export interface AdminPaymentListItem {
  participationId: string;
  participantId: string;
  participantName: string;
  targetContestNumber: number;
  amountCents: number;
  paymentStatus: PaymentStatus;
  aiGenerationStatus: AiGenerationStatus;
  createdAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  manualNumbers: number[];
  aiNumbers: number[] | null;
}

export interface AiGameSummary {
  id: string;
  numbers: number[];
  normalizedCombination: string;
  origin: GameOrigin;
  algorithmVersion: string | null;
  createdAt: string;
}

export interface DeleteGameResult {
  gameId: string;
  deletedAt: string | null;
  alreadyDeleted: boolean;
}

export interface ConfirmPaymentResult {
  participationId: string;
  paymentStatus: PaymentStatus;
  paidAt: string | null;
  paidByAdminId: string | null;
  alreadyConfirmed: boolean;
  aiGenerationStatus: AiGenerationStatus;
  aiGame: AiGameSummary | null;
  aiError: string | null;
}

export interface CancelParticipationResult {
  participationId: string;
  paymentStatus: PaymentStatus;
  cancelledAt: string | null;
  alreadyCancelled: boolean;
}

export interface AiGenerationOutcome {
  aiGenerationStatus: AiGenerationStatus;
  aiGame: AiGameSummary | null;
  error: string | null;
}

export interface PixSettingsAdmin extends PaymentSettings {
  updatedById: string | null;
}

export interface PixSettingsPayload {
  pixKey: string;
  receiverName: string;
  receiverCity: string;
  qrCodeImage?: string;
  pixCopyPaste: string;
  amountCents: number;
}

export interface BolaoSettings {
  currentContestNumber: number | null;
  updatedAt: string | null;
  updatedById: string | null;
}

export interface ContestCheckResult {
  contest: Contest;
  checkedGames: number;
  resultsSummary: ResultsSummary;
}

export interface ContestDeletionResult {
  id: string;
  contestNumber: number;
  status: string;
  removedResults: number;
  deletedAt: string;
}

export interface MegaSenaImportSummary {
  source: 'upload' | 'url';
  totalRecords: number;
  imported: number;
  updated: number;
  duplicates: number;
  errors: string[];
  importedContests: number[];
}

export interface AdminNumberStatistic {
  number: number;
  totalFrequency: number;
  frequencyPercentage: number;
  lastContestNumber: number | null;
  lastAppearance: string | null;
}

export interface AdminStatistics {
  generatedAt: string;
  contestsAnalyzed: number;
  latestContestNumber: number | null;
  windows: Record<string, StatisticsResult>;
  numberDistribution: AdminNumberStatistic[];
}

export interface AdminAiGame {
  id: string;
  participationId: string;
  participantId: string;
  participantName: string;
  targetContestNumber: number;
  paymentStatus: PaymentStatus;
  aiGenerationStatus: AiGenerationStatus;
  numbers: number[];
  normalizedCombination: string;
  algorithmVersion: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  userId: string | null;
  user: { id: string; name: string } | null;
  metadata: unknown;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}
