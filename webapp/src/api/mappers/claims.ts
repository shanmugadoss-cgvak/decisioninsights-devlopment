import type {
  ClaimDocumentDto,
  ClaimFileDto,
  ClaimantHistoryDto,
  CompleteDecisionDto,
  DecisionDraftDto,
  FlagDto,
  IssueAnalysisDto,
  NoteDto,
  ReflectionStateDto,
  RqQuestionDto,
  TurnDto,
} from '@/types/api/claims';
import type {
  ClaimDocument,
  ClaimFile,
  ClaimantHistory,
  CompleteResult,
  DecisionDraft,
  Flag,
  IssueAnalysis,
  Note,
  QualityRating,
  ReflectionState,
  RqQuestion,
  Turn,
} from '@/types/models';

/** API → UI models (docs/07 §4). The only place that knows the claim file DTO names. */
export function toClaimFile(dto: ClaimFileDto): ClaimFile {
  const quality = (value: QualityRating | null) =>
    value ? { score: value.score, label: value.label } : null;
  return {
    claimId: dto.claim_id,
    status: dto.status,
    readOnly: dto.read_only,
    claimantId: dto.claimant.id,
    claimantName: dto.claimant.name,
    weekEnding: dto.week_ending,
    filedAt: dto.filed_at,
    glance: {
      reportedCircumstance: dto.glance.reported_circumstance,
      conversationQuality: quality(dto.glance.conversation_quality),
      documentQuality: quality(dto.glance.document_quality),
      criticalFacts: dto.glance.critical_facts,
      unresolvedFacts: dto.glance.unresolved_facts,
      documentsRequired: dto.glance.documents_required,
      documentsReceived: dto.glance.documents_received,
    },
    readiness: {
      overallPercent: dto.readiness.overall_percent,
      issues: dto.readiness.issues.map((issue) => ({
        area: issue.area,
        label: issue.label,
        facts: issue.facts,
        documents: issue.documents,
        questions: issue.questions,
        percent: issue.percent,
      })),
    },
    issueCount: dto.issues.length,
    decidedCount: dto.issues.filter((issue) => issue.decision !== 'pending').length,
    issues: dto.issues.map((issue) => ({
      area: issue.area,
      label: issue.label,
      shortLabel: issue.short_label,
      decision: issue.decision,
      claimantAnswer: issue.claimant_answer,
      aiFinding: issue.ai_finding,
      subtype: issue.subtype,
      recommendation: issue.recommendation,
      confidence: issue.confidence,
      facts: issue.facts,
      conclusion: {
        headline: issue.conclusion.headline,
        text: issue.conclusion.text,
        reason: issue.conclusion.reason,
        keyFindings: issue.conclusion.key_findings,
      },
      conversationTurnIds: issue.conversation_turn_ids,
      documentIds: issue.document_ids,
    })),
    conclusion: { headline: dto.conclusion.headline, paragraphs: dto.conclusion.paragraphs },
    timeline: dto.timeline.map((event) => ({
      id: event.id,
      from: event.from,
      to: event.to,
      text: event.text,
      collectedAt: event.collected_at,
      source: event.source,
    })),
    evidence: dto.evidence,
  };
}

export function toRqQuestion(dto: RqQuestionDto): RqQuestion {
  return {
    id: dto.id,
    text: dto.text,
    origin: dto.origin,
    followUp: dto.follow_up,
    state: dto.state,
    answer: dto.answer && {
      text: dto.answer.text,
      at: dto.answer.at,
      by: dto.answer.by,
      onBehalfOf: dto.answer.on_behalf_of,
      source: dto.answer.source,
      documents: dto.answer.documents,
    },
  };
}

export function toReflectionState(dto: ReflectionStateDto): ReflectionState {
  return {
    status: dto.status,
    locked: dto.decision_locked,
    lastAudit: dto.last_audit,
    maxRounds: dto.max_rounds,
    currentRound: dto.current_round,
    sentAt: dto.sent_at,
    deadlineAt: dto.deadline_at,
    callWindowEndsAt: dto.call_window_ends_at,
    callBackBy: dto.call_back_by,
    maxCallAttempts: dto.max_call_attempts,
    suggested: dto.suggested.map(toRqQuestion),
    rounds: dto.rounds.map((round) => ({
      round: round.round,
      channel: round.channel,
      sentAt: round.sent_at,
      questions: round.questions.map(toRqQuestion),
    })),
    contactAttempts: dto.contact_attempts.map((attempt) => ({
      type: attempt.type,
      outcome: attempt.outcome,
      messageLeft: attempt.message_left,
      note: attempt.note,
      at: attempt.at,
    })),
    howProceeded: dto.how_proceeded,
    responsesViewed: dto.responses_viewed,
    closeReason: dto.close_reason,
  };
}

export function toFlag(dto: FlagDto): Flag {
  return {
    id: dto.id,
    severity: dto.severity,
    title: dto.title,
    text: dto.text,
    state: dto.state,
    resolution: dto.resolution
      ? {
          note: dto.resolution.note,
          byName: dto.resolution.by.name,
          byInitials: dto.resolution.by.initials,
          at: dto.resolution.at,
        }
      : null,
  };
}

export function toTurn(dto: TurnDto): Turn {
  return {
    id: dto.id,
    sender: dto.sender,
    text: dto.text,
    at: dto.at,
    highlights: dto.highlights,
    facts: dto.facts,
  };
}

export function toClaimDocument(dto: ClaimDocumentDto): ClaimDocument {
  return {
    id: dto.id,
    fileName: dto.file_name,
    mimeType: dto.mime_type,
    sizeBytes: dto.size_bytes,
    receivedAt: dto.received_at,
    kind: dto.kind,
  };
}

export function toNote(dto: NoteDto): Note {
  return {
    id: dto.id,
    tag: dto.tag,
    text: dto.text,
    authorName: dto.author.name,
    authorInitials: dto.author.initials,
    createdAt: dto.created_at,
  };
}

/** One issue's analysis (PLACEHOLDER, G6). */
export function toIssueAnalysis(dto: IssueAnalysisDto): IssueAnalysis {
  return {
    area: dto.area,
    confidence: dto.confidence,
    facts: dto.facts.map((fact) => ({
      ref: fact.ref,
      question: fact.question,
      value: fact.value,
      status: fact.status,
      note: fact.note,
      confidence: fact.confidence,
      sources: fact.sources,
      messageIds: fact.message_ids,
      evidenceIds: fact.evidence_ids,
      stances: fact.stances.map((item) => ({ evidenceId: item.evidence_id, stance: item.stance })),
      policyIds: fact.policy_ids,
    })),
    findings: dto.findings.map((finding) => ({
      id: finding.id,
      number: finding.number,
      title: finding.title,
      factRefs: finding.fact_refs,
      leadFactRef: finding.lead_fact_ref,
      policyId: finding.policy_id,
      evidenceIds: finding.evidence_ids,
      confidence: finding.confidence,
      reasoning: finding.reasoning,
    })),
    messages: dto.messages,
    evidence: dto.evidence.map((item) => ({
      id: item.id,
      source: item.source,
      fileName: item.file_name,
      location: item.location,
      missing: item.missing,
      datedAt: item.dated_at,
      dateFlag: item.date_flag,
      text: item.text,
      highlights: item.highlights,
    })),
    policies: dto.policies,
  };
}

/** Claimant history (PLACEHOLDER, G9). */
export function toClaimantHistory(dto: ClaimantHistoryDto): ClaimantHistory {
  return {
    weeks: dto.weeks.map((week) => ({
      claimId: week.claim_id,
      weekEnding: week.week_ending,
      benefitYear: week.benefit_year,
      eligible: week.eligible,
      issues: week.issues.map((issue) => ({
        type: issue.type,
        subIssue: issue.sub_issue,
        decision: issue.decision,
      })),
      adjudicator: week.adjudicator,
      finalDecision: week.final_decision,
      discrepancies: week.discrepancies,
      appeal: week.appeal,
      conversationQuality: week.conversation_quality,
      documentQuality: week.document_quality,
    })),
    options: {
      benefitYears: dto.options.benefit_years,
      weeks: dto.options.weeks.map((week) => ({
        weekEnding: week.week_ending,
        benefitYear: week.benefit_year,
      })),
      issueTypes: dto.options.issue_types.map((issue) => ({
        type: issue.type,
        label: issue.label,
        shortLabel: issue.short_label,
        subIssues: issue.sub_issues,
      })),
      adjudicators: dto.options.adjudicators.map((adjudicator) => ({
        id: adjudicator.id,
        name: adjudicator.name,
        isCurrent: adjudicator.is_current,
      })),
    },
  };
}

/** Decision draft (PLACEHOLDER, G7). */
export function toDecisionDraft(dto: DecisionDraftDto): DecisionDraft {
  return {
    version: dto.version,
    updatedAt: dto.updated_at,
    issues: dto.issues.map((issue) => ({
      area: issue.area,
      acceptSubtype: issue.accept_subtype,
      acceptDecision: issue.accept_decision,
      subtype: issue.subtype ? { code: issue.subtype.code, label: issue.subtype.label } : null,
      decision: issue.decision,
      yourReasoning: issue.your_reasoning,
      determinationText: issue.determination_text,
      aiDeterminationText: issue.ai_determination_text,
      subtypeOptions: issue.subtype_options.map((option) => ({
        code: option.code,
        label: option.label,
      })),
      reasoningAccepted: issue.reasoning_accepted,
      reasoningAdditions: issue.reasoning_additions.map((addition) => ({
        id: addition.id,
        text: addition.text,
        author: addition.author,
        at: addition.at,
      })),
      submittedAt: issue.submitted_at,
      outcome: issue.outcome,
      override: issue.override,
    })),
  };
}

export function toCompleteResult(dto: CompleteDecisionDto): CompleteResult {
  return {
    determinationId: dto.determination_id,
    issuedAt: dto.issued_at,
    claimStatus: dto.claim_status,
  };
}
