import DiffMatchPatch from 'diff-match-patch';

export interface DiffSegment {
  type: 'EQUAL' | 'INSERT' | 'DELETE';
  text: string;
}

export interface TextDiffResult {
  segments: DiffSegment[];
  stats: {
    addedChars: number;
    removedChars: number;
    unchangedChars: number;
  };
}

export function computeTextDiff(fromText: string, toText: string): TextDiffResult {
  const dmp = new DiffMatchPatch();
  const rawDiffs = dmp.diff_main(fromText, toText);
  dmp.diff_cleanupSemantic(rawDiffs);

  let addedChars = 0;
  let removedChars = 0;
  let unchangedChars = 0;

  const segments: DiffSegment[] = rawDiffs.map(([op, text]) => {
    if (op === 1) {
      addedChars += text.length;
      return { type: 'INSERT', text };
    }
    if (op === -1) {
      removedChars += text.length;
      return { type: 'DELETE', text };
    }
    unchangedChars += text.length;
    return { type: 'EQUAL', text };
  });

  return {
    segments,
    stats: { addedChars, removedChars, unchangedChars },
  };
}

