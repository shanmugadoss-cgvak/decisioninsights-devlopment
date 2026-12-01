// PROVISIONAL — shape not confirmed by backend (docs/06 §4.3, docs/07 §1 ClaimDocument).
//
// The six documents of Paul Nader's sample claim (prototype claim-file-process-new.html
// 201–212), with the prototype's names and sizes. The prototype dated them in May 2026 for
// an August claim; here they are received on the claim's filed date (R9).
import type { ClaimDocumentDto } from '@/types/api/claims';

const KB = 1024;
const MB = 1024 * 1024;

export function claimDocuments(filedAt: string): ClaimDocumentDto[] {
  const received = (minutes: number) =>
    new Date(new Date(filedAt).getTime() + minutes * 60_000).toISOString();
  const pdf = 'application/pdf';
  return [
    {
      id: 'doc-hds',
      file_name: 'Hospital Discharge Summary.pdf',
      mime_type: pdf,
      size_bytes: Math.round(1.8 * MB),
      received_at: received(120),
      kind: 'upload',
    },
    {
      id: 'doc-note',
      file_name: "Doctor's Note.pdf",
      mime_type: pdf,
      size_bytes: 640 * KB,
      received_at: received(125),
      kind: 'upload',
    },
    {
      id: 'doc-transcript',
      file_name: 'Conversation Transcript.pdf',
      mime_type: pdf,
      size_bytes: null,
      received_at: received(78),
      kind: 'transcript',
    },
    {
      id: 'doc-schedule',
      file_name: 'Schedule Confirmation.pdf',
      mime_type: pdf,
      size_bytes: 120 * KB,
      received_at: received(80),
      kind: 'upload',
    },
    {
      id: 'doc-work-search',
      file_name: 'Work Search Record.png',
      mime_type: 'image/png',
      size_bytes: 920 * KB,
      received_at: received(130),
      kind: 'upload',
    },
    {
      id: 'doc-employer',
      file_name: 'Employer Response.pdf',
      mime_type: pdf,
      size_bytes: 85 * KB,
      received_at: received(140),
      kind: 'employer',
    },
  ];
}
