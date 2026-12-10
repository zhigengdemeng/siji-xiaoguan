export const PLAZA_TREES = [[1, 1], [2, 1], [19, 2], [20, 3], [1, 10], [3, 11], [20, 9]] as const;

export function isPlazaPath(col: number, row: number): boolean {
  return row === 8 || row === 9 || col >= 16;
}
