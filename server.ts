import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODELS = new Set(['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-4-neon']);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const AI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    narrative: {
      type: Type.STRING,
      description: 'Concise 2-4 sentence realistic Indian political narrative consequence.',
    },
    headline: {
      type: Type.STRING,
      description: 'Crisp Indian newsroom breaking headline under 95 characters.',
    },
    socialPost: {
      type: Type.OBJECT,
      properties: {
        author: { type: Type.STRING },
        handle: { type: Type.STRING },
        content: { type: Type.STRING },
        hashtag: { type: Type.STRING },
        sentiment: { type: Type.STRING, enum: ['Supportive', 'Hostile', 'Neutral', 'Viral'] },
      },
      required: ['author', 'handle', 'content', 'hashtag', 'sentiment'],
    },
    deltas: {
      type: Type.OBJECT,
      properties: {
        constituencyPop: { type: Type.NUMBER },
        nationalPop: { type: Type.NUMBER },
        partyTrust: { type: Type.NUMBER },
        cadreSupport: { type: Type.NUMBER },
        loyalMPs: { type: Type.NUMBER },
        whiteWealthCr: { type: Type.NUMBER },
        slushFundCr: { type: Type.NUMBER },
        partyTreasuryCr: { type: Type.NUMBER },
        corruptionExposure: { type: Type.NUMBER },
        mediaBuzz: { type: Type.NUMBER },
        gdpGrowth: { type: Type.NUMBER },
        inflation: { type: Type.NUMBER },
        unemployment: { type: Type.NUMBER },
        socialHarmony: { type: Type.NUMBER },
        security: { type: Type.NUMBER },
      },
    },
    anchorReaction: {
      type: Type.STRING,
      description: 'Journalist reaction if kind is tv_interview_answer, else empty string.',
    },
    interviewQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          context: { type: Type.STRING },
        },
        required: ['question', 'context'],
      },
      description: 'Exactly 3 tough journalist questions if kind is tv_interview_start, otherwise empty array.',
    },
    newBill: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        shortCode: { type: Type.STRING },
        category: {
          type: Type.STRING,
          enum: ['Constitutional', 'Economic', 'Social', 'Governance', 'Security', 'Custom'],
        },
        summary: { type: Type.STRING },
        nationalPopImpact: { type: Type.NUMBER },
        gdpImpact: { type: Type.NUMBER },
        socialHarmonyImpact: { type: Type.NUMBER },
      },
    },
    newCrisis: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        severity: { type: Type.STRING, enum: ['High', 'Critical', 'Constitutional'] },
        category: {
          type: Type.STRING,
          enum: ['Economy', 'Security', 'Disaster', 'Scandal', 'Coalition', 'Judiciary', 'Ministry'],
        },
        summary: { type: Type.STRING },
        options: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              label: { type: Type.STRING },
              popDelta: { type: Type.NUMBER },
              partyTrustDelta: { type: Type.NUMBER },
              exposureDelta: { type: Type.NUMBER },
              outcomeText: { type: Type.STRING },
            },
            required: ['id', 'label', 'popDelta', 'partyTrustDelta', 'outcomeText'],
          },
        },
      },
    },
    newCourtCase: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        agency: {
          type: Type.STRING,
          enum: ['ED', 'CBI', 'Supreme Court', 'High Court', 'Election Commission', 'Income Tax'],
        },
        severity: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'Critical'] },
      },
    },
  },
  required: ['narrative', 'headline', 'socialPost', 'deltas'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai', async (req, res) => {
    try {
      const { kind, userText, model, snapshot } = req.body ?? {};
      if (!kind || typeof kind !== 'string') {
        res.status(400).json({ error: 'Missing required action kind.' });
        return;
      }

      const selectedModel = typeof model === 'string' && ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in server environment.',
          fallbackRecommended: true,
        });
        return;
      }

      const systemInstruction = `You are the simulation game master for "SANSAD: Sovereign Power Simulator", a deeply realistic Indian parliamentary democracy strategy game.
Return grounded, nuanced Indian political realism (Lok Sabha conventions, 10th Schedule whips, state coalitions, ED/CBI/SC institutions, Indian economy, and television media).
Keep numerical deltas balanced and realistic: popularity deltas between -8 and +8, GDP/inflation between -0.6 and +0.6, exposure between -6 and +12, loyalMPs between -4 and +5.
Only populate newBill when kind === "custom_bill". Only populate interviewQuestions (3 questions) when kind === "tv_interview_start". Only populate newCrisis (with 2-3 options) when kind === "dynamic_scenario". Only populate newCourtCase if the player's action triggers a major legal/agency consequence.`;

      const prompt = `ACTION KIND: ${kind}
PLAYER INPUT / TOPIC: ${String(userText ?? '').slice(0, 1200)}
CURRENT GAME SNAPSHOT: ${JSON.stringify(snapshot ?? {}).slice(0, 2200)}

Produce the structured JSON outcome now.`;

      const isGemini4 = selectedModel.startsWith('gemini-4-');
      const config: Record<string, unknown> = {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: AI_RESPONSE_SCHEMA,
      };
      if (isGemini4) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: prompt,
        config,
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);

      // Normalize optional bill impacts shape
      let normalizedBill = null;
      if (kind === 'custom_bill' && parsed.newBill?.title) {
        normalizedBill = {
          title: parsed.newBill.title,
          shortCode: parsed.newBill.shortCode || 'BILL-AI',
          category: parsed.newBill.category || 'Custom',
          summary: parsed.newBill.summary || String(userText ?? ''),
          impacts: {
            nationalPop: parsed.newBill.nationalPopImpact ?? 2,
            gdp: parsed.newBill.gdpImpact ?? 0.2,
            socialHarmony: parsed.newBill.socialHarmonyImpact ?? 1,
          },
        };
      }

      res.json({
        narrative: parsed.narrative || 'Political ripples spread across Parliament and newsrooms.',
        headline: parsed.headline || 'Developments stir debate in Sansad Bhavan',
        socialPost: parsed.socialPost,
        deltas: parsed.deltas || {},
        anchorReaction: parsed.anchorReaction || null,
        interviewQuestions:
          kind === 'tv_interview_start' && Array.isArray(parsed.interviewQuestions) && parsed.interviewQuestions.length > 0
            ? parsed.interviewQuestions.slice(0, 3)
            : null,
        newBill: normalizedBill,
        newCrisis: kind === 'dynamic_scenario' && parsed.newCrisis?.title ? parsed.newCrisis : null,
        newCourtCase: parsed.newCourtCase?.title ? parsed.newCourtCase : null,
        source: 'gemini',
        modelUsed: selectedModel,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gemini request failed';
      console.error('[SANSAD /api/ai error]:', message);
      res.status(502).json({
        error: message,
        fallbackRecommended: true,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SANSAD server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
