import type {
  ClaimDocumentDto,
  ClaimFileDto,
  FlagDto,
  ReflectionSummaryDto,
  TurnDto,
} from '@/types/api/claims';
import type {
  ClaimDocument,
  ClaimFile,
  Flag,
  QualityRating,
  ReflectionSummary,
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
    conclusion: { headline: dto.conclusion.headline, paragraphs: dto.conclusion.paragraphs },
  };
}

export function toReflectionSummary(dto: ReflectionSummaryDto): ReflectionSummary {
  return { status: dto.status, locked: dto.decision_locked, lastAudit: dto.last_audit };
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
