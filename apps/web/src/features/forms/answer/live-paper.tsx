import { AnswerLine } from "./answer-line";
import type { AnswerFlow } from "./use-answer-flow";

interface LivePaperProps {
  flow: AnswerFlow;
  onPick?: () => void;
}

/** The sheet as it fills in. */
export function LivePaper({ flow, onPick }: LivePaperProps) {
  return (
    <ol className="grid gap-1">
      {flow.questions.map((question) => (
        <li key={question.id}>
          <AnswerLine flow={flow} question={question} onPick={onPick} />
        </li>
      ))}
    </ol>
  );
}
