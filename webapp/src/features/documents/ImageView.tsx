import { useRef, useState } from 'react';
import { useBlobSource } from './useDocumentContent';

/**
 * An image document (DI-FR-DV-03): shown from a temporary in-memory address; 100 % is its own
 * size, zoom by scale or fit to the width; its text alternative is the document's name and type.
 */
export function ImageView({
  file,
  alt,
  scale,
  fitWidth,
  onBaseWidth,
}: {
  readonly file: Blob;
  readonly alt: string;
  readonly scale: number;
  readonly fitWidth: number | null;
  /** The image's own width at 100 %. */
  readonly onBaseWidth: (width: number) => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  useBlobSource(image, file);
  const [natural, setNatural] = useState(0);
  return (
    <div className="flex justify-center">
      <img
        ref={image}
        alt={alt}
        draggable={false}
        onLoad={(event) => {
          const width = event.currentTarget.naturalWidth;
          setNatural(width);
          onBaseWidth(width);
        }}
        // 100 % = the image's own size, as for PDFs.
        style={
          fitWidth !== null
            ? { width: `${String(fitWidth)}px` }
            : natural > 0
              ? { width: `${String(Math.round(natural * scale))}px`, maxWidth: 'none' }
              : {}
        }
        className="h-auto rounded-xs bg-card shadow-[var(--pv-viewer-page-shadow)]"
      />
    </div>
  );
}
