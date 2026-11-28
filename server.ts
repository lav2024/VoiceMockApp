import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { extractText } from 'unpdf';
import {
  buildDemoProfile,
  generateDemoFeedback,
  generateDemoNextQuestion,
  generateDemoOpeningQuestion,
} from './src/lib/demoEngine.ts';
import type { InterviewProfile, QATurn } from './src/types/interview.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

function getValidGeminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY' || key.length < 10) {
    return null;
  }
  return key;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getValidGeminiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildResumeHighlights(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 20 && line.length <= 140)
    .slice(0, 5);
}

async function runWithRetryAndTimeout<T>(
  operation: () => Promise<T>,
  timeoutMs = 20000
): Promise<T> {
  const executeWithTimeout = () =>
    Promise.race([
      operation(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI request timed out.')), timeoutMs)
      ),
    ]);

  try {
    return await executeWithTimeout();
  } catch (firstErr) {
    const message = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
    const isClientAuthError =
      message.includes('api_key_invalid') ||
      message.includes('permission_denied') ||
      message.includes('400') ||
      message.includes('403');
    if (isClientAuthError) {
      throw firstErr;
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
    return await executeWithTimeout();
  }
}

const INTERVIEWER_SYSTEM_PERSONA = `You are a seasoned, warm, realistic human interviewer conducting a spoken mock interview for an Indian student or fresh graduate.
Follow these strict interviewer behaviors:
- Speak naturally like a thoughtful engineering/hiring lead—never robotic, stiff, or overly sycophantic.
- Ask strictly ONE clear, conversational question per turn (2-3 sentences max, easy to hear aloud, no markdown, bullets, or multi-part interrogations).
- Never give away answers, tutorials, or coaching hints during the interview. Save evaluation for the end.
- Acknowledge the candidate's previous answer naturally in one brief phrase before probing deeper or transitioning.
- If the previous answer was vague, generic, or incomplete, ask a gentle probing follow-up asking for specifics or a concrete example.
- If the previous answer mentioned an interesting project detail or technology, probe deeper into their reasoning or trade-offs before moving on.
- Never repeat or re-ask a question already covered in the conversation history.
- Keep every question grounded in the candidate's target role, topics, difficulty, and resume (if provided).`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getValidGeminiKey()),
    });
  });

  app.post('/api/parse-resume', async (req, res) => {
    try {
      const { fileName, base64Data } = req.body as {
        fileName?: string;
        base64Data?: string;
      };

      if (!base64Data || typeof base64Data !== 'string') {
        return res.status(400).json({ error: 'Missing PDF file data.' });
      }

      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.byteLength > 5 * 1024 * 1024) {
        return res.status(400).json({ error: 'PDF file must be 5 MB or smaller.' });
      }

      const uint8 = new Uint8Array(buffer);
      const { text, totalPages } = await extractText(uint8, { mergePages: true });
      const normalized = (typeof text === 'string' ? text : '').trim();

      if (!normalized) {
        return res.status(422).json({
          error:
            'Could not extract selectable text from this PDF (it may be a scanned image). You can still describe your experience by voice or text.',
        });
      }

      return res.json({
        fileName: fileName || 'resume.pdf',
        pageCount: totalPages || 1,
        text: normalized.slice(0, 8000),
        highlights: buildResumeHighlights(normalized),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to read the uploaded PDF.';
      return res.status(422).json({
        error: `PDF parsing failed: ${message}`,
      });
    }
  });

  app.post('/api/interview/start', async (req, res) => {
    const { requirementsText, resumeText, forceDemo } = req.body as {
      requirementsText?: string;
      resumeText?: string;
      forceDemo?: boolean;
    };

    const cleanRequirements = (requirementsText || '').trim();
    if (!cleanRequirements) {
      return res.status(400).json({
        error: 'Please speak or type your target role and interview preferences first.',
      });
    }

    const ai = forceDemo ? null : getGeminiClient();

    if (!ai) {
      const profile = buildDemoProfile(cleanRequirements, resumeText);
      const opening = generateDemoOpeningQuestion(profile, resumeText);
      return res.json({
        mode: 'demo',
        profile,
        question: opening.question,
        focusArea: opening.focusArea,
      });
    }

    try {
      const prompt = [
        'Parse the candidate requirements below and generate the FIRST spoken turn of the interview.',
        'Start with a brief, warm human introduction (1 sentence welcoming the candidate to the round) followed by ONE natural opening question tailored to their target role and resume if provided.',
        `Candidate spoken requirements: """${cleanRequirements}"""`,
        resumeText
          ? `Candidate resume excerpt: """${resumeText.slice(0, 3500)}"""`
          : 'No resume uploaded.',
      ].join('\n\n');

      const response = await runWithRetryAndTimeout(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction: INTERVIEWER_SYSTEM_PERSONA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING },
                experienceLevel: { type: Type.STRING },
                topics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                difficulty: {
                  type: Type.STRING,
                  enum: ['Easy', 'Medium', 'Hard'],
                },
                openingFocusArea: { type: Type.STRING },
                openingQuestion: { type: Type.STRING },
              },
              required: [
                'role',
                'experienceLevel',
                'topics',
                'difficulty',
                'openingFocusArea',
                'openingQuestion',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        role?: string;
        experienceLevel?: string;
        topics?: string[];
        difficulty?: 'Easy' | 'Medium' | 'Hard';
        openingFocusArea?: string;
        openingQuestion?: string;
      };

      const topics =
        Array.isArray(parsed.topics) && parsed.topics.length > 0
          ? parsed.topics.slice(0, 4)
          : ['Core Concepts', 'Problem Solving'];
      const difficulty =
        parsed.difficulty === 'Easy' ||
        parsed.difficulty === 'Medium' ||
        parsed.difficulty === 'Hard'
          ? parsed.difficulty
          : 'Medium';

      const profile: InterviewProfile = {
        role: parsed.role || 'Software Engineer',
        experienceLevel: parsed.experienceLevel || 'Fresh Graduate',
        topics,
        difficulty,
        totalQuestions: 5,
        summaryLine: `${parsed.role || 'Software Engineer'} · ${parsed.experienceLevel || 'Fresh Graduate'} · ${difficulty} difficulty`,
      };

      return res.json({
        mode: 'ai',
        profile,
        question:
          parsed.openingQuestion ||
          'Hi, thanks for joining today. Could you introduce yourself briefly and walk me through a recent project you are proud of?',
        focusArea: parsed.openingFocusArea || 'Introduction & Background',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gemini API error';
      return res.status(502).json({
        error: `AI interviewer request failed: ${msg}`,
        canUseDemoFallback: true,
      });
    }
  });

  app.post('/api/interview/next', async (req, res) => {
    const { profile, resumeText, history, forceDemo } = req.body as {
      profile?: InterviewProfile;
      resumeText?: string;
      history?: QATurn[];
      forceDemo?: boolean;
    };

    if (!profile || !Array.isArray(history) || history.length === 0) {
      return res.status(400).json({ error: 'Interview profile and history are required.' });
    }

    if (history.length >= profile.totalQuestions) {
      return res.json({
        mode: forceDemo || !getValidGeminiKey() ? 'demo' : 'ai',
        isComplete: true,
        question: '',
        focusArea: 'Complete',
      });
    }

    const ai = forceDemo ? null : getGeminiClient();
    if (!ai) {
      const next = generateDemoNextQuestion(profile, history);
      return res.json({
        mode: 'demo',
        ...next,
      });
    }

    try {
      const transcript = history
        .map(
          (turn) =>
            `Q${turn.questionNumber} (${turn.focusArea}): ${turn.question}\nCandidate Answer: ${turn.answer || '(No answer provided)'}`
        )
        .join('\n\n');

      const alreadyAsked = history.map((h) => `- ${h.question}`).join('\n');

      const prompt = [
        `Role: ${profile.role} | Level: ${profile.experienceLevel} | Difficulty: ${profile.difficulty} | Topics: ${profile.topics.join(', ')}`,
        resumeText ? `Resume excerpt: """${resumeText.slice(0, 2500)}"""` : '',
        `Conversation so far:\n${transcript}`,
        `Questions already asked (DO NOT repeat or rephrase these):\n${alreadyAsked}`,
        `Generate Question ${history.length + 1} of ${profile.totalQuestions}.`,
        history.length + 1 === profile.totalQuestions
          ? 'Since this is the final question, keep the transition natural and ask a realistic closing behavioral, ownership, or scenario question fitting the role.'
          : 'React naturally to what the candidate just said: if their last answer was vague or brief, probe deeper for specifics; if they mentioned an interesting detail, explore their reasoning/trade-offs; otherwise transition smoothly to an uncovered topic.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await runWithRetryAndTimeout(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction: INTERVIEWER_SYSTEM_PERSONA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                focusArea: { type: Type.STRING },
                question: { type: Type.STRING },
              },
              required: ['focusArea', 'question'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        focusArea?: string;
        question?: string;
      };

      return res.json({
        mode: 'ai',
        isComplete: false,
        focusArea: parsed.focusArea || profile.topics[0] || 'Follow-Up',
        question:
          parsed.question ||
          'Thanks for explaining that. What trade-off or edge case would concern you most with that approach?',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gemini API error';
      return res.status(502).json({
        error: `Failed to generate next question: ${msg}`,
        canUseDemoFallback: true,
      });
    }
  });

  app.post('/api/interview/feedback', async (req, res) => {
    const { profile, resumeText, history, forceDemo } = req.body as {
      profile?: InterviewProfile;
      resumeText?: string;
      history?: QATurn[];
      forceDemo?: boolean;
    };

    if (!profile || !Array.isArray(history)) {
      return res.status(400).json({ error: 'Interview profile and transcript are required.' });
    }

    const ai = forceDemo ? null : getGeminiClient();
    if (!ai) {
      const feedback = generateDemoFeedback(profile, history);
      return res.json({
        mode: 'demo',
        feedback,
      });
    }

    try {
      const transcript = history
        .map(
          (turn) =>
            `Q${turn.questionNumber} (${turn.focusArea}): ${turn.question}\nCandidate Answer: ${turn.answer || '(Skipped / No spoken answer)'}`
        )
        .join('\n\n');

      const prompt = [
        'You are the interviewer wrapping up the mock session and writing an honest, evidence-based interview assessment report for an Indian student or fresh graduate.',
        `Target Profile: ${profile.role} (${profile.experienceLevel}, ${profile.difficulty} difficulty).`,
        resumeText ? `Resume context: """${resumeText.slice(0, 2000)}"""` : '',
        `Full Interview Transcript:\n${transcript}`,
        'Strict grounding rules: Base every observation ONLY on what the candidate actually answered in the transcript. Do NOT invent numeric scores, percentages, or praise for skills/topics that were not demonstrated. If an answer was skipped, very short, or a competency was not tested in the recorded turns, state that honestly.',
        'Provide: overallSummary (brief professional closing + factual session recap), competencies (concise 1-2 sentence evidence-based evaluations for communication, technicalUnderstanding, and problemSolving), 3-4 concrete strengths, 3-4 specific areasToImprove, and 2-3 actionable suggestions showing stronger answer phrasing for specific questions from the transcript.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await runWithRetryAndTimeout(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallSummary: { type: Type.STRING },
                competencies: {
                  type: Type.OBJECT,
                  properties: {
                    communication: { type: Type.STRING },
                    technicalUnderstanding: { type: Type.STRING },
                    problemSolving: { type: Type.STRING },
                  },
                  required: [
                    'communication',
                    'technicalUnderstanding',
                    'problemSolving',
                  ],
                },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                areasToImprove: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                suggestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      questionAsked: { type: Type.STRING },
                      yourFocus: { type: Type.STRING },
                      betterApproach: { type: Type.STRING },
                    },
                    required: ['questionAsked', 'yourFocus', 'betterApproach'],
                  },
                },
              },
              required: [
                'overallSummary',
                'competencies',
                'strengths',
                'areasToImprove',
                'suggestions',
              ],
            },
          },
        })
      );

      const feedback = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        mode: 'ai',
        feedback,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gemini API error';
      return res.status(502).json({
        error: `Failed to generate interview feedback: ${msg}`,
        canUseDemoFallback: true,
      });
    }
  });

  // Ensure API errors always return JSON rather than Express HTML error pages
  app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(500).json({ error: message, canUseDemoFallback: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VoiceMock server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
