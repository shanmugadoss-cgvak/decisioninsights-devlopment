import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import { installServices, resetServices } from '@/api';
import { toClaimDocument } from '@/api/mappers/claims';
import { createQueryClient } from '@/app/queryClient';
import { DocumentsTab } from '@/features/claim-file/overview/DocumentsTab';
import { createMockServices, setMockScenario } from '@/mocks';
import { claimDocuments } from '@/mocks/fixtures/provisional/documents';
import { expectNoAxeViolations } from '@/test/axe';
import type { ClaimDocument } from '@/types/models';

/**
 * A stand-in for react-pdf: jsdom cannot draw PDFs. Every PDF has two pages, 612 points wide;
 * the page shows the page number and the zoom it was given. The real pdf.js runs in the E2E tests.
 */
vi.mock('react-pdf', () => ({
  pdfjs: { GlobalWorkerOptions: {} },
  Document: ({
    children,
    onLoadSuccess,
  }: {
    children: ReactNode;
    onLoadSuccess: (document: { numPages: number }) => void;
  }) => {
    useEffect(() => {
      onLoadSuccess({ numPages: 2 });
      // Once per file, as react-pdf does.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return <div>{children}</div>;
  },
  Page: ({
    pageNumber,
    scale,
    width,
    onLoadSuccess,
  }: {
    pageNumber: number;
    scale?: number;
    width?: number;
    onLoadSuccess: (page: { originalWidth: number }) => void;
  }) => {
    useEffect(() => {
      onLoadSuccess({ originalWidth: 612 });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageNumber]);
    return (
      <p data-testid="pdf-page">
        {`PDF page ${String(pageNumber)} ${width === undefined ? `scale ${String(scale)}` : `width ${String(width)}`}`}
      </p>
    );
  },
}));

const PAUL = 'CLM-2024-0520-001234';
const documents = [
  ...claimDocuments('2026-09-03T13:00:00.000Z').map(toClaimDocument),
  {
    id: 'doc-archive',
    fileName: 'Pay stubs.zip',
    mimeType: 'application/zip',
    sizeBytes: 2048,
    receivedAt: '2026-09-03T13:00:00.000Z',
    kind: 'upload',
  } satisfies ClaimDocument,
];

const createObjectURL = vi.fn(() => 'blob:test/document');
const revokeObjectURL = vi.fn();

beforeEach(() => {
  // jsdom has no in-memory addresses (blob: URLs).
  Object.assign(URL, { createObjectURL, revokeObjectURL });
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  resetServices();
  installServices(createMockServices({ resources: ['claims'], scenario: '', latencyMs: 0 }));
});
afterEach(() => {
  setMockScenario('');
  resetServices();
});

function renderTab() {
  const user = userEvent.setup();
  const view = render(
    <QueryClientProvider client={createQueryClient()}>
      <DocumentsTab
        claimId={PAUL}
        claimantName="Paul Nader"
        documents={documents}
        error={null}
        onRetry={() => undefined}
      />
    </QueryClientProvider>,
  );
  const open = async (name: string) => {
    const button = screen.getByRole('button', { name: `View ${name}` });
    await user.click(button);
    return { button, dialog: await screen.findByRole('dialog', { name }) };
  };
  return { ...view, user, open };
}

describe('Document viewer (docs/03 §14.1; DI-FR-DV-01 … 06)', () => {
  it('opens a PDF with its facts, pages through it, and closes back to View', async () => {
    const { user, open } = renderTab();
    const { button, dialog } = await open('Hospital Discharge Summary.pdf');
    expect(dialog).toHaveTextContent(/PDF · 1\.8 MB · Received \d{2}\/\d{2}\/\d{4}/);
    const toolbar = await within(dialog).findByRole('toolbar', { name: 'Document controls' });
    expect(await within(toolbar).findByText('Page 1 of 2')).toBeInTheDocument();
    expect(within(dialog).getByTestId('pdf-page')).toHaveTextContent('PDF page 1 scale 1');
    expect(within(toolbar).getByRole('button', { name: 'Previous page' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await user.click(within(toolbar).getByRole('button', { name: 'Next page' }));
    expect(within(toolbar).getByText('Page 2 of 2')).toBeInTheDocument();
    expect(within(toolbar).getByRole('button', { name: 'Next page' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    // The keys stop at the first and last page.
    await user.keyboard('{ArrowRight}');
    expect(within(toolbar).getByText('Page 2 of 2')).toBeInTheDocument();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(within(toolbar).getByText('Page 1 of 2')).toBeInTheDocument();
    await expectNoAxeViolations(dialog);

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(button).toHaveFocus();
  });

  it('zooms in 25 % steps within 50–300 %, by button and key, and fits to the width', async () => {
    const { user, open } = renderTab();
    const { dialog } = await open("Doctor's Note.pdf");
    const toolbar = await within(dialog).findByRole('toolbar');
    const zoomIn = within(toolbar).getByRole('button', { name: 'Zoom in' });
    const zoomOut = within(toolbar).getByRole('button', { name: 'Zoom out' });
    expect(within(toolbar).getByText('100%')).toBeInTheDocument();
    await user.click(zoomIn);
    expect(within(toolbar).getByText('125%')).toBeInTheDocument();
    expect(within(dialog).getByTestId('pdf-page')).toHaveTextContent('scale 1.25');
    await user.keyboard('{-}{-}{-}');
    expect(within(toolbar).getByText('50%')).toBeInTheDocument();
    expect(zoomOut).toHaveAttribute('aria-disabled', 'true');
    for (let step = 0; step < 10; step += 1) await user.keyboard('{+}');
    expect(within(toolbar).getByText('300%')).toBeInTheDocument();
    expect(zoomIn).toHaveAttribute('aria-disabled', 'true');

    // Fit to width: jsdom has no layout, so the page gets the 200 px minimum (200 / 612 = 33 %).
    const fit = within(toolbar).getByRole('button', { name: 'Fit to width' });
    await user.click(fit);
    expect(fit).toHaveAttribute('aria-pressed', 'true');
    expect(within(dialog).getByTestId('pdf-page')).toHaveTextContent('width 200');
    expect(within(toolbar).getByText('33%')).toBeInTheDocument();
    // Zooming leaves Fit to width and steps from the fitted size.
    await user.click(zoomIn);
    expect(fit).toHaveAttribute('aria-pressed', 'false');
    expect(within(toolbar).getByText('50%')).toBeInTheDocument();
  });

  it('shows an image from an in-memory address, named by file and type, and deletes the address on close', async () => {
    const { user, open } = renderTab();
    const { dialog } = await open('Work Search Record.png');
    expect(dialog).toHaveTextContent(/Image · 920 KB · Received/);
    const image = await within(dialog).findByRole('img', {
      name: 'Work Search Record.png (Image)',
    });
    expect(image).toHaveAttribute('src', 'blob:test/document');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    Object.defineProperty(image, 'naturalWidth', { value: 900 });
    fireEvent.load(image);
    expect(image).toHaveStyle({ width: '900px' });
    await user.click(within(dialog).getByRole('button', { name: 'Zoom out' }));
    expect(image).toHaveStyle({ width: '675px' });
    // An image has no pages.
    expect(within(dialog).queryByText(/Page \d of/)).not.toBeInTheDocument();
    await expectNoAxeViolations(dialog);

    await user.click(within(dialog).getByRole('button', { name: 'Close document' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/document');
    expect(screen.getByRole('button', { name: 'View Work Search Record.png' })).toHaveFocus();
  });

  it('shows the transcript from the conversation, with who said what and when', async () => {
    const { open } = renderTab();
    const { dialog } = await open('Conversation Transcript.pdf');
    expect(dialog).toHaveTextContent(/^.*Transcript · Received \d{2}\/\d{2}\/\d{4}/);
    const list = await within(dialog).findByRole('list', { name: 'Conversation transcript' });
    const turns = within(list).getAllByRole('listitem');
    expect(turns).toHaveLength(24);
    expect(turns[0]).toHaveTextContent(
      /^ClaimInsights Assistant\d{2}\/\d{2}\/\d{4} \d{1,2}:\d{2} [AP]MWere you physically able to work/,
    );
    expect(turns[1]).toHaveTextContent(/^Paul Nader.*I was hospitalized Monday and Tuesday/);
    // No file is fetched and there are no page or zoom controls.
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(within(dialog).queryByRole('toolbar')).not.toBeInTheDocument();
    await expectNoAxeViolations(dialog);
  });

  it('shows an error with Retry when the file cannot be fetched', async () => {
    setMockScenario('document-error');
    const { user, open } = renderTab();
    const { dialog } = await open('Schedule Confirmation.pdf');
    const alert = await within(dialog).findByRole('alert', {}, { timeout: 8000 });
    expect(alert).toHaveTextContent('Something went wrong on our side. Please try again.');
    setMockScenario('');
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(await within(dialog).findByText('Page 1 of 2')).toBeInTheDocument();
  }, 15_000);

  it('says when a file type cannot be shown, and never offers a download or print', async () => {
    const { open } = renderTab();
    const { dialog } = await open('Pay stubs.zip');
    expect(within(dialog).getByRole('alert')).toHaveTextContent("This file can't be shown here.");
    expect(dialog).toHaveTextContent(/File · 2 KB · Received/);
    expect(within(dialog).queryByRole('link')).not.toBeInTheDocument();
    for (const name of [/download/i, /print/i, /save/i, /open in/i]) {
      expect(within(dialog).queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });
});
