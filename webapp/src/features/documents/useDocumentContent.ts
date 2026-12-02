import { useQuery } from '@tanstack/react-query';
import { useEffect, type RefObject } from 'react';
import { api } from '@/api';
import { queryKeys } from '@/constants/queryKeys';

/**
 * A document's file, fetched with the sign-in token while the viewer is open (DI-FR-DV-05).
 * It is not kept once the viewer closes (gcTime 0).
 */
export function useDocumentContent(claimId: string, documentId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.documentContent(claimId, documentId),
    queryFn: () => api.claims.getDocumentContent(claimId, documentId),
    enabled,
    gcTime: 0,
    staleTime: Infinity,
  });
}

/**
 * Shows a file through a temporary in-memory address (blob: URL) on an element, and deletes the
 * address when the file changes or the element goes, so no signed or public link ever reaches
 * the page (DI-FR-DV-05).
 */
export function useBlobSource(element: RefObject<HTMLImageElement | null>, blob: Blob) {
  useEffect(() => {
    const target = element.current;
    if (!target) return undefined;
    const url = URL.createObjectURL(blob);
    target.setAttribute('src', url);
    return () => {
      target.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [element, blob]);
}
