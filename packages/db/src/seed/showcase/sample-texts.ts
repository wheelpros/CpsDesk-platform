import type { DemoText } from "../demo-text-type";

/** One client company, and the name its people's mailboxes start with. */
export interface SampleClient {
  name: DemoText;
  about: DemoText;
  website: string;
  mailbox: string;
}

export interface TitledText {
  title: DemoText;
  about: DemoText;
}

/** A phase, and what its first teammate does on it. */
export type SamplePhase = TitledText & { note: DemoText };

export interface SamplePost {
  title: DemoText;
  caption: DemoText;
  platform: string;
}

export interface SampleTask {
  task: DemoText;
  outcome: DemoText;
}

export interface SampleQuestion {
  question: DemoText;
  answer: DemoText;
}

/** What a sample file looks like when it is opened. */
export type SampleArt = "marks" | "swatches" | "cover" | "pdf";

/** A file's name must end in the type its art is drawn as: .png, or .pdf. */
export interface SampleFile {
  name: DemoText;
  art: SampleArt;
}

export interface SampleLead {
  company: DemoText;
  email: string;
}

/**
 * Everything one type of company says in its demo. Every type fills this same
 * shape, so a new one is only new texts: who the five clients are, what is
 * done for them, and what people write about it.
 */
export interface SampleTexts {
  clients: {
    first: SampleClient;
    second: SampleClient;
    third: SampleClient;
    fourth: SampleClient;
    /** New, so little is known about it yet. */
    fifth: Pick<SampleClient, "name" | "mailbox">;
    /** Waiting to be let in. */
    signUp: { name: DemoText; email: string };
  };
  projects: {
    /** The first client's: well under way. */
    main: TitledText & {
      phases: [SamplePhase, SamplePhase, SamplePhase];
      /** Not planned in detail: no date and nobody on it. */
      draftPhase: TitledText;
    };
    /** The first client's: finished two months ago. */
    finished: TitledText;
    /** The second client's: nearly done and in review. */
    inReview: TitledText & { phases: [SamplePhase, SamplePhase] };
    /** The second client's: starts in two weeks. */
    planned: TitledText;
    /** The third client's; the Director signs off its second phase. */
    launch: TitledText & { phases: [SamplePhase, SamplePhase, SamplePhase] };
    /** The fourth client's. */
    build: TitledText & { phases: [SamplePhase, SamplePhase] };
    /** The fourth client's, with no end in sight. */
    ongoing: TitledText;
    /** The fifth client's: finished. */
    early: TitledText;
  };
  meetings: {
    /** Confirmed, asked for by the client, and proposed to them; all with the first client. */
    topics: [DemoText, DemoText, DemoText];
    requestNote: DemoText;
  };
  chats: {
    /** The owner writes first, then the Account Manager, in turns. */
    first: [DemoText, DemoText, DemoText, DemoText];
    /** The Account Manager writes first. */
    second: [DemoText, DemoText, DemoText];
    /** The owner writes first. */
    fourth: [DemoText, DemoText];
    /** The Director and the Super Admin. */
    team: [DemoText, DemoText, DemoText];
  };
  posts: Record<"live" | "awaiting" | "draft" | "scheduled", SamplePost>;
  /** Answered by the second client; the third still has it to do. */
  brief: TitledText & {
    opening: SampleQuestion;
    /** The client picks the first two. */
    choice: { question: DemoText; options: [DemoText, DemoText, DemoText] };
    closing: SampleQuestion;
  };
  inquiry: {
    title: DemoText;
    intro: DemoText;
    /** Each lead asks for one of them, in this order: first, third, second. */
    needs: [DemoText, DemoText, DemoText];
    leads: [SampleLead, SampleLead, SampleLead];
  };
  /** Shared with the second client. */
  library: {
    folder: DemoText;
    files: [SampleFile, SampleFile, SampleFile];
    reportsFolder: DemoText;
    report: SampleFile;
  };
  /** The Director's private notes on two clients. */
  notes: { first: DemoText; third: DemoText };
  reports: {
    /** The Account Manager's, already reviewed. */
    daily: {
      title: DemoText;
      tasks: [SampleTask, SampleTask];
      outstanding: DemoText;
      priorities: DemoText;
    };
    /** The Super Admin's, sent back about its second task. */
    checks: {
      title: DemoText;
      tasks: [SampleTask, SampleTask];
      challenge: DemoText;
      feedback: DemoText;
    };
    /** The Director's own monthly plan. */
    budgetsOutcome: DemoText;
    hiring: SampleTask;
  };
}
