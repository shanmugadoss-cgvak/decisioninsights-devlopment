import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge told about the project's own theme names (styles/theme.css), so that
 * e.g. `text-body` is merged as a font size and never mistaken for a text colour.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['xs', 'sm', 'md', 'body', 'lg', 'xl', 'display'],
      leading: ['tight', 'body'],
      radius: ['xs', 'sm', 'md', 'lg', 'xl', 'pill'],
      shadow: ['xs', 'sm', 'md', 'lg', 'inset-highlight', 'focus'],
    },
  },
});

/** Joins conditional class names and resolves Tailwind conflicts (docs/08 §5). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
