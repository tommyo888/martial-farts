import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Server-side proxy plugin — keeps API key out of the browser
function geminiProxy(apiKey) {
  return {
    name: 'gemini-proxy',
    configureServer(server) {
      server.middlewares.use('/api/generate-character', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        if (!apiKey) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'GEMINI_API_KEY not set in .env file' }));
          return;
        }

        let body = '';
        req.on('data', chunk => (body += chunk));
        req.on('end', async () => {
          try {
            const { name, description, fartDescription } = JSON.parse(body);

            const prompt = `Generate a 2D fighting game character. Return ONLY valid JSON, no explanation or markdown.

Player Name: ${name}
Player Description: ${description}
Signature Fart: ${fartDescription}

IMPORTANT — READ THE DESCRIPTION CAREFULLY. Match these traits to what the player described:

SKIN COLOR (highest priority):
- Words like "white", "black", "brown", "asian", "pale" near "kid"/"girl"/"boy"/"guy"/"person" = SKIN, not hair.
- "white"/"pale" → #FDDBB4, "black"/"dark skin" → #4A2912, "brown"/"tan"/"latino" → #C68642, "asian" → #F1C27D

HAIR (match BOTH color and style from description):
- Color: "blonde"/"brown"/"red"/"black" near "hair" = hair color. Do NOT confuse with skin color.
- Style: "long"/"flowing"/"straight" → "long", "curly"/"curls"/"wavy" → "curly", "afro"/"fro" → "afro", "mohawk" → "mohawk", "spiky"/"spiked" → "spiky", "flat top" → "flat_top", "bald"/"shaved" → "bald". If not mentioned, pick one that fits.
- Example: "white girl with brown hair" → skinTone=#FDDBB4, hairColor=#5C3317. Do NOT swap them.

BUILD/SIZE (match height and weight from description):
- "tall"/"big"/"heavy"/"fat"/"large"/"muscular"/"buff" → "large" or "huge"
- "short"/"small"/"little"/"tiny"/"skinny"/"thin" → "small"
- "average"/"normal"/"medium"/"regular" → "medium"
- If not mentioned, default to "medium"

OUTFIT (match colors mentioned for clothes/outfit/shirt):
- If they say "red shirt" or "blue outfit", use that color for giColor.
- If no outfit color mentioned, pick something fun that fits the character.

Return this exact JSON structure (all colors as hex strings like "#ff0000"):
{
  "bodyType": one of "small", "medium", "large", "huge" (match build/height/weight),
  "skinTone": hex color for SKIN only (see guide above),
  "hairStyle": one of "long", "flat_top", "spiky", "mohawk", "bald", "curly", "afro" (match hair description),
  "hairColor": hex color for HAIR only (match hair color description),
  "giColor": hex color for main outfit/shirt (match outfit description),
  "giAccentColor": hex color darker shade of giColor,
  "beltColor": hex color,
  "shoeColor": hex color,
  "eyeStyle": one of "normal", "narrow", "fierce", "wide",
  "mouthStyle": one of "grimace", "grin", "smirk", "frown",
  "fartCloudColor": hex color for their fart clouds (match fart description color),
  "fartIntensity": number 1-5 (1=tiny whisper, 5=massive explosion, match fart description),
  "fartType": one of "classic", "silent", "wet", "explosive", "fire", "ice", "thunder", "toxic", "sparkle" (match fart description),
  "ultimateName": funny 1-2 word fart attack name (kid-friendly, match fart type/description),
  "personality": one of "aggressive", "sneaky", "goofy", "stoic"
}

Be creative with fart and accessory colors! But get skin, hair, build, and outfit RIGHT based on the description.`;

            const response = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: {
                    temperature: 0.4,
                    maxOutputTokens: 2048,
                    responseMimeType: 'application/json',
                    thinkingConfig: { thinkingBudget: 0 },
                  },
                }),
              }
            );

            if (!response.ok) {
              const err = await response.text();
              throw new Error(`Gemini API error: ${response.status} — ${err}`);
            }

            const data = await response.json();
            const finishReason = data.candidates?.[0]?.finishReason;
            console.log('Gemini finish reason:', finishReason);
            // Gemini 2.5 may return multiple parts (thinking + text) — check all
            const parts = data.candidates?.[0]?.content?.parts || [];
            let text = '';
            for (const part of parts) {
              if (part.text) text += part.text;
            }
            console.log('Gemini text output:', text.substring(0, 300));
            if (!text) throw new Error('Empty response from Gemini');

            // Try parsing directly first (responseMimeType=json), then regex fallback
            let traits;
            try {
              traits = JSON.parse(text);
            } catch {
              const jsonMatch = text.match(/\{[\s\S]*\}/);
              if (jsonMatch) {
                traits = JSON.parse(jsonMatch[0]);
              } else {
                console.error('Gemini raw response:', text.substring(0, 500));
                throw new Error('Could not parse character traits from Gemini response');
              }
            }
            if (!traits.bodyType || !traits.skinTone || !traits.giColor) {
              throw new Error('Missing required fields in Gemini response');
            }

            // Post-processing: validate and fix colors
            const descLower = description.toLowerCase();
            const hexBrightness = (hex) => {
              const r = parseInt(hex.slice(1, 3), 16);
              const g = parseInt(hex.slice(3, 5), 16);
              const b = parseInt(hex.slice(5, 7), 16);
              return (r * 299 + g * 587 + b * 114) / 1000;
            };

            // Fix 1: If description mentions a specific hair color, force it
            const HAIR_COLOR_MAP = {
              'brown hair': '#5C3317', 'blonde hair': '#F0D58C', 'blond hair': '#F0D58C',
              'red hair': '#CC3300', 'ginger hair': '#CC5500', 'black hair': '#1a1a1a',
              'pink hair': '#FF69B4', 'blue hair': '#4488FF', 'green hair': '#33AA33',
              'purple hair': '#8844CC', 'orange hair': '#FF8800', 'white hair': '#EEEEEE',
              'gray hair': '#999999', 'grey hair': '#999999', 'silver hair': '#C0C0C0',
            };
            for (const [phrase, hex] of Object.entries(HAIR_COLOR_MAP)) {
              if (descLower.includes(phrase)) {
                if (traits.hairColor !== hex) {
                  console.log(`Post-process: forcing hairColor to ${hex} (matched "${phrase}")`);
                  traits.hairColor = hex;
                }
                break;
              }
            }

            // Fix 2: If "white"/"pale" near person word but hairColor is white-ish, Gemini confused skin for hair
            const skinBright = hexBrightness(traits.skinTone);
            const hairBright = hexBrightness(traits.hairColor);

            const wantsLightSkin = /\b(white|pale|light[\s-]?skin|fair[\s-]?skin)\b/.test(descLower)
              && /\b(kid|girl|boy|guy|man|woman|person|child|dude|teenage)\b/.test(descLower);
            const wantsDarkSkin = /\b(black|dark[\s-]?skin)\b/.test(descLower)
              && /\b(kid|girl|boy|guy|man|woman|person|child|dude|teenage)\b/.test(descLower);

            // If user wants light skin but skinTone is darker than hairColor, they're likely swapped
            if (wantsLightSkin && skinBright < hairBright && skinBright < 160) {
              console.log('Post-process: swapping skin/hair — light skin requested but got dark skin');
              [traits.skinTone, traits.hairColor] = [traits.hairColor, traits.skinTone];
            }
            // If user wants dark skin but skinTone is lighter than hairColor, they're likely swapped
            if (wantsDarkSkin && skinBright > hairBright && skinBright > 140) {
              console.log('Post-process: swapping skin/hair — dark skin requested but got light skin');
              [traits.skinTone, traits.hairColor] = [traits.hairColor, traits.skinTone];
            }

            // Fix 3: Ensure valid hairStyle
            const validStyles = ['long', 'flat_top', 'spiky', 'mohawk', 'bald', 'curly', 'afro'];
            if (!validStyles.includes(traits.hairStyle)) {
              // Try to infer from description
              const styleMap = { long: 'long', straight: 'long', flowing: 'long', curly: 'curly', wavy: 'curly', afro: 'afro', fro: 'afro', mohawk: 'mohawk', spiky: 'spiky', spiked: 'spiky', bald: 'bald', shaved: 'bald' };
              let matched = 'curly'; // default
              for (const [word, style] of Object.entries(styleMap)) {
                if (descLower.includes(word)) { matched = style; break; }
              }
              console.log(`Post-process: invalid hairStyle "${traits.hairStyle}", using "${matched}"`);
              traits.hairStyle = matched;
            }
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(traits));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      geminiProxy(env.GEMINI_API_KEY),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'MartialFarts',
          short_name: 'MartialFarts',
          description: 'A 2D fighting game with fart-powered ultimates',
          theme_color: '#1a1a2e',
          background_color: '#1a1a2e',
          display: 'fullscreen',
          orientation: 'landscape',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: '/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: '/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: { cacheName: 'google-fonts-cache', expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 } },
            },
          ],
        },
      }),
    ],
    server: {
      host: true,
      port: 3000,
    },
  };
});
