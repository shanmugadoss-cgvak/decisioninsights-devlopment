import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins conditional class names and resolves Tailwind conflicts (docs/08 §5). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
