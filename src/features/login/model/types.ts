export const TESTER = {
  TESTER_1: 'tester1',
  TESTER_2: 'tester2',
} as const;

export type Tester = (typeof TESTER)[keyof typeof TESTER];
