// PROVISIONAL — shape not confirmed by backend (docs/06 §4.1, gap G2).
//
// The two demo accounts of the approved prototype (poc-reference/pages/login.html).
// Fictional people and prototype-only credentials (docs/01 A5); the mocked sign-in accepts
// them. They exist only in the development mock layer and never in production builds.
// There is no Demo accounts panel (project owner decision, 1 Dec 2026): type them in.
import type { AdjudicatorDto } from '@/types/api/auth';

export interface DemoAccount {
  readonly kind: 'claimant' | 'adjudicator';
  readonly email: string;
  readonly password: string;
  readonly user: AdjudicatorDto;
}

export const demoAccounts: readonly DemoAccount[] = [
  {
    kind: 'claimant',
    email: 'jordanlee@localhost.com',
    password: 'claimdemo',
    // A claimant has no adjudicator role: signing in shows the access-denied page (DI-FR-LG-03).
    user: {
      id: 'usr-demo-claimant',
      name: 'Jordan Lee',
      initials: 'JL',
      email: 'jordanlee@localhost.com',
      roles: ['claimant'],
      time_zone: 'America/New_York',
    },
  },
  {
    kind: 'adjudicator',
    email: 'sarah.johnson@localhost.com',
    password: 'adjudicatordemo',
    user: {
      id: 'usr-demo-adjudicator',
      name: 'Sarah Johnson',
      initials: 'SJ',
      email: 'sarah.johnson@localhost.com',
      roles: ['adjudicator'],
      time_zone: 'America/New_York',
    },
  },
];
