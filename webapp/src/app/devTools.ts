import type { ReactNode } from 'react';

/**
 * Development-only helpers registered at start-up by src/main.tsx when the sign-in is
 * mocked. Application code only reads this registry; it never imports the mock layer
 * (docs/08 §3), so production builds don't contain the helpers (FedRAMP CM-7).
 */
export interface DemoAccountsProps {
  readonly onPick: (email: string, password: string) => void;
}

export type RenderDemoAccounts = (props: DemoAccountsProps) => ReactNode;

let renderDemoAccounts: RenderDemoAccounts | null = null;

export function registerDemoAccounts(render: RenderDemoAccounts | null): void {
  renderDemoAccounts = render;
}

/** Renders the Demo accounts panel when registered (development + mocked sign-in). */
export function DemoAccountsSlot(props: DemoAccountsProps): ReactNode {
  return renderDemoAccounts ? renderDemoAccounts(props) : null;
}
