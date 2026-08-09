import { Injectable } from '@nestjs/common';
import { getSlotPolicy } from './slot-policies';

/** Normalize relative Spanish dates into ISO local midnight-ish strings. */
export function normalizeSpanishDate(raw: string): string | null {
  const text = raw.trim().toLowerCase();
  const now = new Date();
  const atLocal = (d: Date) => {
    d.setHours(9, 0, 0, 0);
    return d.toISOString();
  };

  if (/^hoy\b/.test(text)) {
    return atLocal(now);
  }
  if (/^mañana\b|^manana\b/.test(text)) {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    return atLocal(d);
  }
  if (/^pasado\s+mañana\b|^pasado\s+manana\b/.test(text)) {
    const d = new Date(now);
    d.setDate(d.getDate() + 2);
    return atLocal(d);
  }
  if (/\b(la\s+)?semana\s+que\s+viene\b/.test(text)) {
    const d = new Date(now);
    d.setDate(d.getDate() + 7);
    return atLocal(d);
  }

  const isoTry = Date.parse(raw);
  if (!Number.isNaN(isoTry)) {
    return new Date(isoTry).toISOString();
  }

  return null;
}

@Injectable()
export class SlotFillingEngine {
  missingArguments(
    toolName: string,
    collected: Record<string, unknown>,
  ): string[] {
    const policy = getSlotPolicy(toolName);
    if (!policy) {
      return [];
    }
    return policy.askableSlots.filter((slot) => {
      const value = collected[slot];
      return value === undefined || value === null || value === '';
    });
  }

  promptFor(toolName: string, slot: string): string {
    const policy = getSlotPolicy(toolName);
    return (
      policy?.prompts[slot] ??
      `Necesito el dato "${slot}" para continuar.`
    );
  }

  /**
   * Merge user utterance into collected args for the next missing slot(s).
   * Heuristics first; returns updated collected map.
   */
  mergeUtterance(
    toolName: string,
    collected: Record<string, unknown>,
    utterance: string,
    extracted?: Record<string, unknown>,
  ): Record<string, unknown> {
    const next = { ...collected, ...(extracted ?? {}) };
    const missing = this.missingArguments(toolName, next);
    if (!missing.length) {
      return this.normalizeDates(toolName, next);
    }

    const primary = missing[0];
    const trimmed = utterance.trim();
    if (!trimmed) {
      return this.normalizeDates(toolName, next);
    }

    if (primary === 'title' && !next.title) {
      next.title = trimmed.replace(/^llamarla\s+/i, '').replace(/^se llama\s+/i, '');
    } else if (
      (primary === 'dueAt' || primary === 'remindAt') &&
      !next[primary]
    ) {
      const iso = normalizeSpanishDate(trimmed);
      next[primary] = iso ?? trimmed;
    } else if (!next[primary]) {
      next[primary] = trimmed;
    }

    return this.normalizeDates(toolName, next);
  }

  private normalizeDates(
    toolName: string,
    collected: Record<string, unknown>,
  ): Record<string, unknown> {
    const next = { ...collected };
    for (const key of ['dueAt', 'remindAt'] as const) {
      const value = next[key];
      if (typeof value === 'string') {
        const iso = normalizeSpanishDate(value);
        if (iso) next[key] = iso;
      }
    }
    void toolName;
    return next;
  }
}
