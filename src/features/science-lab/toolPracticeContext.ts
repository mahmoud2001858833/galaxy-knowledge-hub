import { createContext, useContext } from 'react';

export interface ToolPracticeApi {
  /** The student's answer to one graded item. Only the first answer per visit counts, so retries after seeing the solution don't. */
  attempt: (item: string, correct: boolean) => void;
  /** The solution or a hint was shown: whatever is answered next for this item is not a measure of the student. */
  skip: (item: string) => void;
  /** Practice the student rates themself (flash cards): counted as activity, never as accuracy. */
  selfRated: (item: string, remembered: boolean) => void;
}

const NOOP: ToolPracticeApi = { attempt: () => {}, skip: () => {}, selfRated: () => {} };

export const ToolPracticeContext = createContext<ToolPracticeApi>(NOOP);

/** Lets a tool report graded answers to the growth profile; does nothing outside <ToolPractice>. */
export const useToolPractice = () => useContext(ToolPracticeContext);
