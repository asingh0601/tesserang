import { numberAttribute } from '@angular/core';

/** Why a file was turned away by `tngFilePicker` or `tngFileDrop`: wrong type, over the size limit, or over the count limit. */
export type TngPickedFileRejectReason = 'type' | 'size' | 'count';

/** A file that failed the rules of `tngFilePicker` or `tngFileDrop`, with the reason. */
export interface TngPickedFileRejection {
  file: File;
  reason: TngPickedFileRejectReason;
}

/** Rules used to sort picked or dropped files into accepted and rejected ones. */
export interface TngFileRules {
  /** Same syntax as the HTML `accept` attribute: `.pdf,image/*`. Empty means any type. */
  accept?: string | null;
  /** Largest file in bytes; empty means no limit. */
  maxFileSize?: number | null;
  /** Largest number of files taken at once; empty means no limit. Without `multiple` only one file is ever taken. */
  maxFiles?: number | null;
  /** False keeps only the first valid file. */
  multiple?: boolean;
}

/** True when the file matches an `accept` list (extensions such as `.pdf`, exact types, or `image/*`). Empty list accepts everything. */
export function tngFileMatchesAccept(file: File, accept: string | null | undefined): boolean {
  const rules = (accept ?? '').split(',').map((r) => r.trim().toLowerCase()).filter(Boolean);
  if (!rules.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r));
}

/** Sorts files into accepted and rejected ones by type, size and count. Pure, so a page can reuse it. */
export function tngFilterFiles(files: readonly File[], rules: TngFileRules): { accepted: File[]; rejected: TngPickedFileRejection[] } {
  const accepted: File[] = [];
  const rejected: TngPickedFileRejection[] = [];
  const limit = rules.multiple === false ? 1 : (rules.maxFiles ?? null);
  for (const file of files) {
    if (!tngFileMatchesAccept(file, rules.accept)) rejected.push({ file, reason: 'type' });
    else if (rules.maxFileSize != null && file.size > rules.maxFileSize) rejected.push({ file, reason: 'size' });
    else if (limit !== null && accepted.length >= limit) rejected.push({ file, reason: 'count' });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

/** Input transform for an optional number: empty stays null. */
export function tngOptionalNumber(v: unknown): number | null {
  return v === null || v === undefined || v === '' ? null : numberAttribute(v);
}
