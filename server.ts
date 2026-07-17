/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of GoogleGenAI
let aiClient: any = null;
function getAi() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== 'MY_GEMINI_API_KEY' && key.trim() !== '') {
      try {
        aiClient = new GoogleGenAI({
          apiKey: key,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            }
          }
        });
      } catch (err) {
        console.error('Failed to initialize GoogleGenAI client:', err);
      }
    }
  }
  return aiClient;
}

// API Routes FIRST

// Status check route
app.get('/api/health', (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY';
  res.json({ status: 'ok', geminiEnabled: hasKey });
});

// AI Lore Generator for a specific Hex cell
app.post('/api/generate/lore', async (req, res) => {
  const { cell, kingdomName, worldName } = req.body;
  const ai = getAi();

  if (!ai) {
    // Elegant offline procedural fallback response
    return res.json({
      lore: `Das Gebiet (${cell.col}, ${cell.row}) liegt in den weiten Ländereien von ${worldName || 'HexForge'}. ` +
            `Es ist geprägt von ${cell.biome.toUpperCase()} mit ${cell.elevation.toUpperCase()}-Gelände. ` +
            `Lokale Quellen berichten von verborgenen Mysterien und alten Schätzen, die hier tief unter der Erde ruhen.`
    });
  }

  try {
    const prompt = `Du bist ein erfahrener Fantasy-Schriftsteller und RPG-Lore-Designer. Erstelle einen kurzen, atmosphärischen Beschreibungstext (ca. 3-4 Sätze) für ein Feld auf einer RPG-Weltkarte mit folgenden Details:
- Weltname: ${worldName || 'Unbekannt'}
- Koordinaten: Spalte ${cell.col}, Zeile ${cell.row}
- Biom: ${cell.biome}
- Geländehöhe (Elevation): ${cell.elevation}
- Temperatur: ${cell.temperature} (Wert: ${cell.temperatureValue})
- Feuchtigkeit (Rainfall): ${cell.rainfall} (Wert: ${cell.rainfallValue})
- Königreich/Herrschergebiet: ${kingdomName || 'Niemandsland / Wildnis'}
- Siedlung auf diesem Feld: ${cell.settlement ? `${cell.settlement.name} (${cell.settlement.type})` : 'Keine'}
- Lokale Rohstoffe: ${cell.resources.join(', ') || 'Keine'}
- Gefahrenstufe (Danger Level): ${cell.dangerLevel} von 5

Schreibe im Tonfall von Herr der Ringe oder Dungeons & Dragons auf Deutsch. Vermeide technische Metadaten im Fließtext.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ lore: response.text?.trim() });
  } catch (error: any) {
    console.error('Gemini API Error in lore generation:', error);
    res.status(500).json({ error: error.message || 'AI Lore Generation failed.' });
  }
});

// AI Quest Generator
app.post('/api/generate/quest', async (req, res) => {
  const { cell, worldName } = req.body;
  const ai = getAi();

  if (!ai) {
    return res.json({
      quest: `Quest: Die Geheimnisse von ${cell.settlement?.name || 'diesem Ort'}. ` +
             `Gerüchte sprechen von einer alten Bedrohung, die in den umliegenden ${cell.biome}-Gebieten erwacht ist. ` +
             `Säubere das Areal und kehre siegreich zurück! Belohnung: 500 Goldstücke.`
    });
  }

  try {
    const prompt = `Erstelle eine packende Quest (Abenteueraufhänger) für ein Rollenspiel (D&D) an folgendem Ort auf einer Fantasykarte:
- Name des Ortes: ${cell.settlement?.name || 'Wildnis'}
- Typ des Ortes: ${cell.settlement?.type || 'Wildnis'}
- Biom des Feldes: ${cell.biome}
- Geländehöhe: ${cell.elevation}
- Gefahrenstufe: ${cell.dangerLevel} von 5
- Weltname: ${worldName || 'Eldoria'}

Die Quest soll folgende Struktur besitzen:
1. Quest-Titel (kurz und episch)
2. Abenteueraufhänger (Was ist das Problem? Wer bittet um Hilfe?)
3. Die Aufgabe (Was müssen die Spieler tun?)
4. Die Belohnung (z.B. Gold, ein magisches Relikt)

Schreibe auf Deutsch, atmosphärisch und kreativ.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ quest: response.text?.trim() });
  } catch (error: any) {
    console.error('Gemini API Error in quest generation:', error);
    res.status(500).json({ error: error.message || 'AI Quest Generation failed.' });
  }
});

// AI NPC Generator
app.post('/api/generate/npc', async (req, res) => {
  const { locationName, role, biome } = req.body;
  const ai = getAi();

  if (!ai) {
    return res.json({
      npc: `Name: Elidor der Waldläufer\nSpezies: Halbelf\nKlasse: Jäger\nEigenart: Spricht in Rätseln und schnitzt ständig an kleinen Holzfiguren.\nHintergrund: Kennt die Pfade durch das ${biome}-Gelände rund um ${locationName} wie kein Zweiter.`
    });
  }

  try {
    const prompt = `Generiere einen interessanten Fantasy-NPC (Non-Player Character) für ein Rollenspiel in der Nähe von:
- Ort: ${locationName || 'der Wildnis'}
- Lokale Umgebung: ${biome || 'Wälder'}
- Rolle des NPC: ${role || 'Wirt, Händler, Söldner oder weiser Einsiedler'}

Gib dem NPC folgende Daten auf Deutsch zurück:
- Name und Titel
- Spezies und ungefähres Alter
- Aussehen und markante Kleidung
- Eine schrullige Eigenart (Quirk)
- Ein dunkles Geheimnis oder ein persönliches Ziel

Schreibe packend und sofort spielbereit für Spielleiter.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ npc: response.text?.trim() });
  } catch (error: any) {
    console.error('Gemini API Error in NPC generation:', error);
    res.status(500).json({ error: error.message || 'AI NPC Generation failed.' });
  }
});

// AI Lore/History Generator for the entire world
app.post('/api/generate/world-history', async (req, res) => {
  const { worldName, fantasyLevel, kingdoms } = req.body;
  const ai = getAi();

  if (!ai) {
    return res.json({
      history: `Die Welt von ${worldName || 'HexForge'} wurde im Zeitalter der Schöpfung geformt. ` +
               `Es ist ein Land der Legenden, in dem Königreiche um die Vorherrschaft ringen.`
    });
  }

  try {
    const kingdomList = kingdoms?.map((k: any) => `${k.name} (regiert von ${k.ruler}, Hauptstadt: ${k.capital})`).join(', ') || 'zahlreiche Kleinstämme';
    const prompt = `Erstelle eine kurze epische Chronik oder Entstehungsgeschichte für eine Fantasy-Welt namens:
- Weltname: ${worldName}
- Fantasy-Level: ${fantasyLevel}
- Königreiche und Mächte: ${kingdomList}

Schreibe eine fesselnde Einleitung in die Geschichte dieser Welt (ca. 200 Wörter) auf Deutsch, die an den Beginn eines Fantasy-Romans oder ein Regelwerk erinnert.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ history: response.text?.trim() });
  } catch (error: any) {
    console.error('Gemini API Error in world history generation:', error);
    res.status(500).json({ error: error.message || 'AI World History Generation failed.' });
  }
});

// Initialize Vite server middleware in dev mode, serve static build in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[HexForge Server] Fullstack app listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
