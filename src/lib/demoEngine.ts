import type {
  AnswerSuggestion,
  InterviewFeedback,
  InterviewProfile,
  QATurn,
} from '../types/interview.ts';

interface QuestionSeed {
  topic: string;
  question: string;
  probingFollowUp: string;
}

const ROLE_PATTERNS: Array<{ pattern: RegExp; label: string; defaultTopics: string[] }> = [
  {
    pattern: /\b(frontend|front-end|react|ui developer|web developer)\b/i,
    label: 'Frontend Developer',
    defaultTopics: ['React', 'JavaScript / TypeScript', 'Performance & UI', 'Behavioral & HR'],
  },
  {
    pattern: /\b(backend|back-end|node|java developer|spring|django|fastapi|api)\b/i,
    label: 'Backend Developer',
    defaultTopics: ['Node.js', 'SQL & DBMS', 'System Design', 'Behavioral & HR'],
  },
  {
    pattern: /\b(full[\s-]?stack|mern|mean)\b/i,
    label: 'Full-Stack Developer',
    defaultTopics: ['React', 'Node.js', 'SQL & DBMS', 'System Design'],
  },
  {
    pattern: /\b(data analyst|business analyst|analytics|power bi|tableau)\b/i,
    label: 'Data Analyst',
    defaultTopics: ['SQL & DBMS', 'Data Cleaning', 'Metrics & KPIs', 'Behavioral & HR'],
  },
  {
    pattern: /\b(data scientist|machine learning|ml engineer|ai engineer)\b/i,
    label: 'Machine Learning Engineer',
    defaultTopics: ['Machine Learning', 'Python', 'Model Evaluation', 'Behavioral & HR'],
  },
  {
    pattern: /\b(product manager|product analyst|pm|apm)\b/i,
    label: 'Associate Product Manager',
    defaultTopics: ['Product Sense', 'Metrics & KPIs', 'Prioritization', 'Behavioral & HR'],
  },
  {
    pattern: /\b(hr|behavioral|campus|placement|aptitude|consulting)\b/i,
    label: 'Campus Placement / Behavioral',
    defaultTopics: ['Behavioral & HR', 'Project Ownership', 'Communication', 'Problem Solving'],
  },
];

const TOPIC_KEYWORDS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\breact\b/i, label: 'React' },
  { pattern: /\bjavascript|js|typescript|ts\b/i, label: 'JavaScript / TypeScript' },
  { pattern: /\bdsa|data structures?|algorithms?\b/i, label: 'DSA' },
  { pattern: /\bsql|postgres|mysql|database|dbms\b/i, label: 'SQL & DBMS' },
  { pattern: /\bnode|express\b/i, label: 'Node.js' },
  { pattern: /\bpython\b/i, label: 'Python' },
  { pattern: /\bjava\b/i, label: 'Java & OOP' },
  { pattern: /\bsystem design|scalability|architecture\b/i, label: 'System Design' },
  { pattern: /\bhr|behavioral|communication|leadership\b/i, label: 'Behavioral & HR' },
  { pattern: /\bmachine learning|ml|ai|deep learning\b/i, label: 'Machine Learning' },
  { pattern: /\bcloud|aws|docker|devops\b/i, label: 'Cloud & DevOps' },
  { pattern: /\bos|operating system|networking|cn\b/i, label: 'CS Fundamentals' },
];

const TOPIC_BANK: Record<string, QuestionSeed[]> = {
  React: [
    {
      topic: 'React',
      question:
        'When you are building a React feature with shared state across multiple components, how do you decide between keeping state local, lifting it up, or reaching for Context?',
      probingFollowUp:
        'In practice, what happens to re-renders when Context values update frequently, and how do you avoid slowing down the UI?',
    },
    {
      topic: 'React',
      question:
        'Suppose a search screen in React starts lagging noticeably while a user types into a filter box over a large list. How would you track down the cause and fix it?',
      probingFollowUp:
        'Why would you choose one optimization over another there—say debouncing versus memoizing list items?',
    },
  ],
  'JavaScript / TypeScript': [
    {
      topic: 'JavaScript / TypeScript',
      question:
        'If an API call triggered inside a form submission takes longer than expected or fails intermittently, how do you handle async control flow and user feedback in JavaScript?',
      probingFollowUp:
        'How does the JavaScript event loop order microtasks like resolved Promises compared to macrotasks like setTimeout?',
    },
  ],
  DSA: [
    {
      topic: 'DSA',
      question:
        'Imagine you have an unsorted list of student marks and need to find whether any two scores add up to a specific target. How would you solve that efficiently?',
      probingFollowUp:
        'What is the memory trade-off with that approach, and when might sorting with two pointers be a better fit?',
    },
    {
      topic: 'DSA',
      question:
        'In a graph problem—like finding the shortest number of hops between two campus buildings—why would you pick BFS over DFS?',
      probingFollowUp:
        'What extra bookkeeping do you need if the graph can contain cycles?',
    },
  ],
  'SQL & DBMS': [
    {
      topic: 'SQL & DBMS',
      question:
        'Suppose a placement portal has a Students table and an Applications table. How would you find all students who have not applied to any company yet?',
      probingFollowUp:
        'If that Applications table grows to millions of rows, what indexing decision would you make and what write-side cost would you watch out for?',
    },
  ],
  'Node.js': [
    {
      topic: 'Node.js',
      question:
        'Node.js runs JavaScript on a single main thread. What kinds of backend operations can accidentally block that thread for other incoming requests?',
      probingFollowUp:
        'If you had to parse a large uploaded file or run a heavy computation in an Express route, how would you keep the server responsive?',
    },
  ],
  Python: [
    {
      topic: 'Python',
      question:
        'When processing a large log file or dataset in Python, why might you reach for a generator instead of building and returning a full list?',
      probingFollowUp:
        'What limitation do generators have if you need to iterate over the results more than once?',
    },
  ],
  'Java & OOP': [
    {
      topic: 'Java & OOP',
      question:
        'In Java, when designing a payment or notification service with multiple providers, how do you choose between an interface and an abstract class?',
      probingFollowUp:
        'Can you walk me through a concrete case where polymorphism made adding a new variant much cleaner?',
    },
  ],
  'System Design': [
    {
      topic: 'System Design',
      question:
        'Suppose you are building a campus notice-board API where thousands of students check placement updates right after results are posted. How would you structure the read path so the database does not get overwhelmed?',
      probingFollowUp:
        'Once you introduce caching there, how do you make sure students still see newly posted notices promptly?',
    },
  ],
  'Machine Learning': [
    {
      topic: 'Machine Learning',
      question:
        'Suppose your classification model hits 94% accuracy on validation data, yet fails badly on the minority class you actually care about. Why does accuracy mislead here, and what would you evaluate instead?',
      probingFollowUp:
        'How would you adjust your training or sampling workflow without leaking validation information?',
    },
  ],
  'Behavioral & HR': [
    {
      topic: 'Behavioral & HR',
      question:
        'Tell me about a time during a college project or internship when a teammate disagreed with your approach or missed a deadline. How did you handle it?',
      probingFollowUp:
        'Looking back at how that played out, what would you do earlier next time to avoid that friction?',
    },
  ],
  'CS Fundamentals': [
    {
      topic: 'CS Fundamentals',
      question:
        'Walk me through what happens behind the scenes from the moment a user presses Enter on a web URL to when the page renders on screen.',
      probingFollowUp:
        'Where do TLS encryption and HTTP caching headers come into play during that sequence?',
    },
  ],
};

function extractResumeSkills(resumeText?: string): string[] {
  if (!resumeText) return [];
  const matches: string[] = [];
  for (const item of TOPIC_KEYWORDS) {
    if (item.pattern.test(resumeText)) {
      matches.push(item.label);
    }
  }
  return matches.slice(0, 4);
}

function extractResumeProjectHint(resumeText?: string): string | null {
  if (!resumeText) return null;
  const lines = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 18 && l.length < 140);
  const projectLine = lines.find((l) =>
    /\b(built|developed|created|designed|implemented|project|app|platform|system|intern)\b/i.test(l)
  );
  return projectLine ? projectLine.replace(/\s+/g, ' ') : null;
}

export function buildDemoProfile(requirementsText: string, resumeText?: string): InterviewProfile {
  const clean = requirementsText.trim();

  let role = 'Software Engineer (Fresher)';
  let defaultTopics = ['DSA', 'JavaScript / TypeScript', 'SQL & DBMS', 'Behavioral & HR'];

  for (const r of ROLE_PATTERNS) {
    if (r.pattern.test(clean)) {
      role = r.label;
      defaultTopics = r.defaultTopics;
      break;
    }
  }

  let experienceLevel = 'Fresher / Final-Year Student';
  if (/\b(intern|internship|3rd year|third year|pre-final)\b/i.test(clean)) {
    experienceLevel = 'Internship Candidate';
  } else if (/\b([1-3]\s*\+?\s*years?|experienced|junior|sde[\s-]?1)\b/i.test(clean)) {
    experienceLevel = 'Early Career (0–2 Years)';
  } else if (/\b(fresher|graduate|final[\s-]?year|campus|entry[\s-]?level)\b/i.test(clean)) {
    experienceLevel = 'Fresh Graduate';
  }

  let difficulty: 'Easy' | 'Medium' | 'Hard' = 'Medium';
  if (/\b(easy|beginner|basic|warm[\s-]?up|introductory)\b/i.test(clean)) {
    difficulty = 'Easy';
  } else if (/\b(hard|tough|advanced|strict|challenging|faang)\b/i.test(clean)) {
    difficulty = 'Hard';
  }

  const foundTopics: string[] = [];
  for (const t of TOPIC_KEYWORDS) {
    if (t.pattern.test(clean) && !foundTopics.includes(t.label)) {
      foundTopics.push(t.label);
    }
  }

  const resumeSkills = extractResumeSkills(resumeText);
  for (const skill of resumeSkills) {
    if (!foundTopics.includes(skill) && foundTopics.length < 4) {
      foundTopics.push(skill);
    }
  }

  const topics = foundTopics.length > 0 ? foundTopics.slice(0, 4) : defaultTopics;

  return {
    role,
    experienceLevel,
    topics,
    difficulty,
    totalQuestions: 5,
    summaryLine: `${role} · ${experienceLevel} · ${difficulty} difficulty`,
  };
}

export function generateDemoOpeningQuestion(
  profile: InterviewProfile,
  resumeText?: string
): { question: string; focusArea: string } {
  const projectHint = extractResumeProjectHint(resumeText);
  if (projectHint) {
    return {
      focusArea: 'Introduction & Resume Project',
      question: `Hi, thanks for joining today—I'll be taking your ${profile.role} round. I noticed on your resume you worked on "${projectHint.slice(0, 90)}". Could you introduce yourself briefly and walk me through what you built there and your specific role?`,
    };
  }

  return {
    focusArea: 'Introduction & Background',
    question: `Hi, thanks for joining today—I'm excited to chat with you for this ${profile.role} interview. To get us started, tell me a bit about yourself and one recent project or problem you really enjoyed working on.`,
  };
}

function detectMentionedConcept(answer: string): string | null {
  const concepts = [
    'useEffect',
    'useState',
    'Context',
    'Redux',
    'memo',
    'debounce',
    'hash map',
    'binary search',
    'DFS',
    'BFS',
    'index',
    'join',
    'REST',
    'GraphQL',
    'JWT',
    'cache',
    'Redis',
    'Docker',
    'async',
    'Promise',
    'event loop',
    'SQL',
    'MongoDB',
    'React',
    'Node',
    'Python',
    'Java',
    'API',
    'database',
    'deadline',
    'team',
  ];
  const lower = answer.toLowerCase();
  for (const concept of concepts) {
    if (lower.includes(concept.toLowerCase())) {
      return concept;
    }
  }
  return null;
}

function looksVagueOrIncomplete(answer: string): boolean {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  if (words.length < 18) return true;
  return /\b(basically|stuff|things|something like|not sure|don't know|maybe|kind of)\b/i.test(answer) && words.length < 32;
}

export function generateDemoNextQuestion(
  profile: InterviewProfile,
  history: QATurn[]
): { question: string; focusArea: string; isComplete: boolean } {
  const nextNumber = history.length + 1;
  if (nextNumber > profile.totalQuestions) {
    return {
      question: '',
      focusArea: 'Complete',
      isComplete: true,
    };
  }

  const lastTurn = history[history.length - 1];
  const answer = lastTurn?.answer?.trim() ?? '';
  const isVague = looksVagueOrIncomplete(answer);
  const concept = detectMentionedConcept(answer);
  const alreadyAsked = new Set(history.map((h) => h.question));

  if (nextNumber === 2) {
    if (isVague) {
      return {
        focusArea: 'Follow-Up · Concrete Details',
        isComplete: false,
        question:
          'Thanks for that quick overview. To help me picture it more clearly, could you zoom into one specific part you worked on—what problem were you trying to solve, and how did you verify it worked?',
      };
    }
    if (concept) {
      return {
        focusArea: `Follow-Up · ${concept}`,
        isComplete: false,
        question: `Got it, that makes sense. You brought up ${concept}—what was the trickiest limitation or bug you ran into while working with ${concept}, and how did you reason through fixing it?`,
      };
    }
    return {
      focusArea: 'Follow-Up · Design Decisions',
      isComplete: false,
      question:
        'Interesting—let us stay with that project for a moment. Looking back at how you built it, what is one technical trade-off you had to make, and how would it hold up if usage grew tenfold?',
    };
  }

  if (
    nextNumber === 4 &&
    !history.some((h) => h.question.includes('walk me through a concrete example'))
  ) {
    if (isVague) {
      return {
        focusArea: `Probing · ${lastTurn.focusArea}`,
        isComplete: false,
        question:
          'I want to make sure I follow your thought process clearly. Could you walk me through a concrete example of how that works step by step in practice?',
      };
    }
    if (concept) {
      return {
        focusArea: `Deep Dive · ${concept}`,
        isComplete: false,
        question: `That is helpful context around ${concept}. Before we wrap up the technical portion, how would you test edge cases or failure scenarios for that part of the system?`,
      };
    }
  }

  if (nextNumber === profile.totalQuestions) {
    const hrBank = TOPIC_BANK['Behavioral & HR'];
    const hrQ = hrBank.find((b) => !alreadyAsked.has(b.question)) || hrBank[0];
    return {
      focusArea: 'Behavioral & Teamwork',
      isComplete: false,
      question: `Thanks—let us shift gears for our final question. ${hrQ.question}`,
    };
  }

  const topicIndex = (nextNumber - 2) % profile.topics.length;
  const chosenTopic = profile.topics[topicIndex] || 'Behavioral & HR';
  const bank = TOPIC_BANK[chosenTopic] || TOPIC_BANK['Behavioral & HR'];
  const candidate = bank.find((b) => !alreadyAsked.has(b.question)) || bank[0];

  const bridge = isVague
    ? 'Okay, let us move to another area.'
    : 'Thanks for walking through that.';

  return {
    focusArea: candidate.topic,
    isComplete: false,
    question: `${bridge} ${candidate.question}`,
  };
}

export function generateDemoFeedback(
  profile: InterviewProfile,
  history: QATurn[]
): InterviewFeedback {
  const answeredTurns = history.filter((t) => t.answer.trim().length > 0);
  const avgWords =
    answeredTurns.length > 0
      ? Math.round(
          answeredTurns.reduce((acc, t) => acc + t.answer.trim().split(/\s+/).length, 0) /
            answeredTurns.length
        )
      : 0;

  const hasMetrics = answeredTurns.some((t) =>
    /\b(\d+%|\d+x|\d+\s*(ms|sec|seconds|users|mb|rows))\b/i.test(t.answer)
  );
  const hasStructure = answeredTurns.some((t) =>
    /\b(first|second|because|trade-off|complexity|result|outcome|however|therefore)\b/i.test(
      t.answer
    )
  );
  const hasHesitation = answeredTurns.some((t) =>
    /\b(not sure|don't know|um+|maybe|skip)\b/i.test(t.answer)
  );

  const strengths: string[] = [];
  if (answeredTurns.length >= 3) {
    strengths.push(
      `Maintained steady composure across ${answeredTurns.length} conversational turns tailored to ${profile.role}.`
    );
  } else {
    strengths.push(
      `Practised concise spoken responses focused on the ${profile.role} (${profile.experienceLevel}) track.`
    );
  }
  if (avgWords >= 28) {
    strengths.push(
      `Gave substantive explanations (averaging ~${avgWords} words per turn) instead of brief one-liners.`
    );
  }
  if (hasStructure) {
    strengths.push(
      'Used clear cause-and-effect reasoning ("because", trade-offs, or step-by-step logic) so an interviewer can follow your thinking.'
    );
  }
  if (hasMetrics) {
    strengths.push('Grounded your project discussion in concrete metrics or measurable outcomes.');
  }
  if (strengths.length < 3) {
    strengths.push(
      `Kept your examples aligned with your chosen focus areas (${profile.topics.slice(0, 2).join(', ')}).`
    );
  }

  const areasToImprove: string[] = [];
  if (avgWords < 25) {
    areasToImprove.push(
      'Add depth to shorter answers: aim for 45–75 seconds per response by stating the problem, your exact action, and the outcome.'
    );
  }
  if (!hasMetrics) {
    areasToImprove.push(
      'Quantify results wherever possible (e.g., query latency, bundle size, test coverage, or user count) to make projects stand out.'
    );
  }
  if (!hasStructure) {
    areasToImprove.push(
      'Signpost your answers upfront ("I would break this into two parts...") so your spoken delivery sounds structured and confident.'
    );
  }
  if (hasHesitation) {
    areasToImprove.push(
      'When an unfamiliar detail comes up, voice your assumptions and reason from fundamentals rather than stopping early.'
    );
  }
  if (areasToImprove.length < 3) {
    areasToImprove.push(
      `Call out failure modes and trade-offs explicitly when tackling ${profile.difficulty.toLowerCase()}-difficulty ${profile.topics[0] || 'technical'} follow-ups.`
    );
  }

  const suggestions: AnswerSuggestion[] = answeredTurns.slice(0, 3).map((turn) => {
    const snippet = turn.answer.trim().slice(0, 100);
    const words = turn.answer.trim().split(/\s+/).length;
    return {
      questionAsked: turn.question,
      yourFocus:
        words < 18
          ? `Brief response ("${snippet}${turn.answer.length > 100 ? '...' : ''}")`
          : `Covered core idea (${words} words) in ${turn.focusArea}`,
      betterApproach:
        turn.focusArea.toLowerCase().includes('behavioral') ||
        turn.focusArea.toLowerCase().includes('intro')
          ? 'Frame this using STAR: 1 sentence for Situation/Task, most of your time on the concrete Action YOU drove, and a measurable Result or reflection at the close.'
          : 'Try a 3-part spoken pattern: (1) State your core approach in one crisp sentence, (2) Anchor it in a real project example, (3) Mention one trade-off or edge case.',
    };
  });

  const technicalTerms = answeredTurns.filter((t) =>
    /\b(react|state|hook|context|redux|api|rest|sql|index|join|query|hash|array|tree|graph|bfs|dfs|complexity|o\(|async|promise|event loop|cache|redis|docker|node|python|java|model|precision|recall|schema|database|component|memo|debounce)\b/i.test(
      t.answer
    )
  ).length;

  const reasoningMarkers = answeredTurns.filter((t) =>
    /\b(because|trade-off|compare|instead|if|when|edge case|bottleneck|scale|latency|memory|time complexity|debug|isolate|test|first|second|then|therefore|however)\b/i.test(
      t.answer
    )
  ).length;

  const communication =
    answeredTurns.length === 0
      ? 'No spoken or typed responses were recorded in this session, so communication clarity could not be evaluated.'
      : avgWords >= 28 && hasStructure
        ? `Clear and structured delivery across ${answeredTurns.length} response${answeredTurns.length === 1 ? '' : 's'} (averaging ~${avgWords} words), using logical connectors that make your reasoning easy to follow.`
        : avgWords >= 20
          ? `Understandable responses averaging ~${avgWords} words per turn. Opening with a 1-sentence summary before diving into details will make your spoken answers even sharper.`
          : `Responses were quite brief (averaging ~${avgWords} words). Practise expanding each answer into a 45–60 second explanation with context, your action, and the result.`;

  const technicalUnderstanding =
    answeredTurns.length === 0
      ? 'Not yet demonstrated—answer at least one technical or project question to receive an assessment grounded in your response.'
      : technicalTerms >= 2
        ? `Referenced concrete concepts relevant to ${profile.role} across ${technicalTerms} of your answers. Pairing those terms with specific implementation constraints or limits will strengthen depth further.`
        : technicalTerms === 1
          ? `Touched on core technical concepts in one response, though most answers stayed high-level. Name specific mechanisms, APIs, or data structures from your work to show stronger command.`
          : `Answers stayed largely conceptual without naming specific tools, data structures, or implementation mechanics for ${profile.role}.`;

  const problemSolving =
    answeredTurns.length === 0
      ? 'Not yet demonstrated—walk through how you approach a problem or trade-off to evaluate problem-solving.'
      : reasoningMarkers >= 2
        ? `Demonstrated step-by-step reasoning and awareness of trade-offs or constraints in ${reasoningMarkers} responses. Continue verifying edge cases and scale assumptions aloud.`
        : reasoningMarkers === 1
          ? `Showed initial problem-solving reasoning in one turn, but skipped explicit trade-offs or edge cases elsewhere. State why you chose an approach over alternatives.`
          : `Did not yet walk through trade-offs, edge cases, or step-by-step debugging logic in your recorded answers.`;

  return {
    overallSummary:
      answeredTurns.length === 0
        ? `This ${profile.role} session ended before any answers were submitted. Try answering 2–3 questions aloud to receive personalized coaching grounded in your responses.`
        : `Thanks for completing your ${profile.role} practice round—that wraps up our session. Based on the ${answeredTurns.length} ${answeredTurns.length === 1 ? 'response' : 'responses'} you shared (averaging ${avgWords} words), here is an evidence-based assessment of what came across well and what to refine next.`,
    competencies: {
      communication,
      technicalUnderstanding,
      problemSolving,
    },
    strengths: strengths.slice(0, 4),
    areasToImprove: areasToImprove.slice(0, 4),
    suggestions,
  };
}
