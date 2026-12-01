import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'AI enrichment requires a configured GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('400')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Failed to process Gemini AI request.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'industrial-b2b-command-center' });
  });

  app.post('/api/ai/enrich-listing', async (req: Request, res: Response) => {
    try {
      const { transcript, industryName, region, currentTitle, currentHsn, weightKg, b2cPrice } = req.body ?? {};
      if (!transcript && !currentTitle) {
        res.status(400).json({ error: 'Provide either voice transcript or product title to enrich.' });
        return;
      }

      const ai = getGeminiClient();
      const currency = region === 'US' ? 'USD ($)' : 'INR (₹)';
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Convert this industrial product input into an Amazon Business B2B listing.
Input speech/notes: "${String(transcript || currentTitle)}"
Industry Vertical: ${String(industryName || 'Industrial Manufacturing')}
Region & Currency: ${currency}
Existing HSN: ${String(currentHsn || '8479')}
Weight (kg): ${Number(weightKg || 25)}
Unit Price: ${Number(b2cPrice || 15000)}

Return JSON with:
- seoTitle: Amazon B2B compliant SEO title under 185 characters
- hsnCode: 8-digit or 6-digit harmonized HSN code string
- bulletPoints: 5 concise, high-impact industrial bullet points joined by newline characters (each starting with "• ")
- backendKeywords: comma-separated B2B search keywords`,
        config: {
          systemInstruction:
            'You are an Amazon Business India & USA industrial catalog specialist. Be technical, accurate, and concise. Do not use marketing fluff.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              seoTitle: { type: Type.STRING },
              hsnCode: { type: Type.STRING },
              bulletPoints: { type: Type.STRING },
              backendKeywords: { type: Type.STRING },
            },
            required: ['seoTitle', 'hsnCode', 'bulletPoints', 'backendKeywords'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/draft-rfq', async (req: Request, res: Response) => {
    try {
      const { industryName, requirement, cluster, floorAreaSqFt, region } = req.body ?? {};
      if (!requirement) {
        res.status(400).json({ error: 'Machinery or sourcing requirement is required.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Draft a concise, technical IndiaMART OEM Request for Quotation (RFQ) sheet.
Industry: ${String(industryName || 'General Manufacturing')}
Requirement: ${String(requirement)}
Preferred Cluster: ${String(cluster || 'Rajkot / Coimbatore')}
Factory Floor Area: ${Number(floorAreaSqFt || 1000)} Sq. Ft.
Target Region: ${region === 'US' ? 'Export / USA (USD)' : 'Domestic India (INR + GST)'}

Include:
1. Scope & Machine Capacity Spec
2. Dimensional / Material Inspection Standard (e.g., SS-304 / IS-2062 / CMM ±0.05 mm / MTC)
3. Electrical & Floor Footprint Constraints
4. Commercial Terms (GST Invoice, Warranty, Pallet Dispatch)`,
        config: {
          systemInstruction:
            'You are a senior MSME procurement engineer sourcing from Indian industrial clusters on IndiaMART. Output plain structured text under 180 words without markdown bolding.',
        },
      });

      res.json({ rfqText: (response.text ?? '').trim() });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProduction) {
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) {
  return url;
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Industrial B2B Command Center running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
