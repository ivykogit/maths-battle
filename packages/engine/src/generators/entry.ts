import type { Difficulty, Generator } from '../types';

export interface Entry {
  gen: Generator;
  levels: readonly Difficulty[];
}
