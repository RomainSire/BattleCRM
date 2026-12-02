// Pure domain rules shared by the API and the SPA, without I/O (spec stack §5.3).
export {
  normalizeEmail,
  normalizeLinkedInUrl,
  normalizeName,
  normalizePhone,
} from './normalize.ts';
export {
  findDuplicates,
  organizationsMatching,
  type ContactCandidate,
  type ContactIdentity,
} from './duplicates.ts';
export { targetOf, type OrganizationType, type Target } from './target.ts';
export { contactsMatching, type SearchableContact } from './search.ts';
export {
  addDays,
  daysBetween,
  funnelEntriesInWeek,
  localDay,
  mondayOf,
  nextMondayAfter,
} from './days.ts';
export {
  byUrgency,
  contactAgenda,
  hasNoNextStep,
  isFollowUpDueIn,
  type AgendaContact,
  type AgendaRow,
  type ContactAgenda,
  type NextStepFacts,
} from './agenda.ts';
export {
  allySignal,
  CHECK_IN_SOON_DAYS,
  nextCheckInOn,
  type AllyContact,
  type AllySignal,
} from './ally.ts';
export {
  activityGoalReached,
  activityOn,
  followUpSignal,
  isFollowUpDue,
  type FollowUpSignal,
} from './follow-up.ts';
export {
  canNoteInteraction,
  hasFollowUps,
  isPoolOrArchived,
  statusChangeCancelsFollowUp,
} from './status.ts';
export { funnelOf, isInFunnel, nextStageOf, stageMove, stageToEnter } from './funnel.ts';
export {
  cadenceFollowUpOn,
  firstFollowUpOn,
  firstNameOf,
  personalized,
  shiftedFollowUpOn,
} from './positioning.ts';
export { chooseAssignment, type AssignmentCandidate } from './assignment.ts';
export { pickAtRandom } from './pick.ts';
export { isWindowElapsed, responseWindowEndsOn, type TrialWindow } from './trial.ts';
export {
  BATTLE_MINIMUM_FINISHED,
  BATTLE_MINIMUM_SUCCESSES,
  DEFAULT_BATTLE_HORIZON,
  DEFAULT_BATTLE_THRESHOLD,
  evaluateWinRule,
  finishedTrials,
  startedTrials,
  type TrialCounts,
  type WinRule,
  type WinRuleCounts,
  type WinRuleState,
} from './win-rule.ts';
export {
  VERDICTS,
  archivedBy,
  judgeVerdict,
  proposedVerdict,
  titleHolderAfter,
  type Verdict,
} from './verdict.ts';
