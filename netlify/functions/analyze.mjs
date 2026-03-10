export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const { event, market, analysis, claudeApiKey } = await req.json()
    const apiKey = claudeApiKey || Netlify.env.get('ANTHROPIC_API_KEY')

    if (!apiKey) {
      return Response.json({
        verdict: 'No Claude API key configured',
        sharpRating: 0,
        keyInsight: 'Add your Anthropic API key in Settings or Netlify env vars',
        injuries: { home: [], away: [] },
        form: { home: null, away: null },
        h2h: null,
        lineMovement: null,
        situational: [],
        recommendation: 'none',
        bestAngle: 'N/A',
      })
    }

    const marketLabels = { h2h: 'Moneyline', spreads: 'Spread', totals: 'O/U Totals' }
    const marketType = marketLabels[market] || market
    const matchup = `${event.home_team} vs ${event.away_team}`
    const gameDate = new Date(event.commence_time).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
    })

    const systemPrompt = `You are Malcolm, an elite sports betting signal analyst. You combine live odds data with real-time research to produce actionable intelligence. You are NOT giving financial advice — you are producing research signals for further investigation.

Your analysis style:
- Sharp, direct, no fluff
- Lead with the strongest signal
- Quantify everything you can
- Flag what the public is missing
- Be honest when there is no edge`

    const userPrompt = `Analyze this betting opportunity comprehensively. Use web search to gather CURRENT, REAL-TIME information.

MATCHUP: ${matchup}
SPORT: ${event.sport_title}
MARKET: ${marketType}
GAME DATE: ${gameDate}
BOOKMAKERS REPORTING: ${analysis.bookmakerCount}
MALCOLM EDGE SCORE: ${analysis.confidence}/100

DETECTED LINE SIGNALS:
${analysis.reasons.map(r => '- ' + r).join('\n')}

RAW ODDS DATA:
${JSON.stringify(analysis.outcomeData, null, 2).slice(0, 2000)}

RESEARCH TASKS (use web search for each):
1. INJURIES: Search for current injury reports for both teams. Who is out, questionable, or GTD?
2. RECENT FORM: Search for each team's last 5 game results. Are they on a streak?
3. HEAD-TO-HEAD: Search for recent matchup history between these teams this season.
4. LINE MOVEMENT: Search for how the betting line has moved since opening for this specific game.
5. SITUATIONAL: Is either team on a back-to-back? Rest advantage? Travel? Motivation factors (playoff push, tanking, rivalry)?

After researching, produce your analysis as JSON with this EXACT structure:
{
  "verdict": "2-3 sentence overall assessment combining odds analysis with your research",
  "sharpRating": 1-10,
  "recommendation": "green_investigate" | "yellow_monitor" | "red_pass",
  "injuries": {
    "home": [{"player": "name", "status": "Out/Questionable/GTD", "impact": "High/Medium/Low", "note": "brief context"}],
    "away": [{"player": "name", "status": "Out/Questionable/GTD", "impact": "High/Medium/Low", "note": "brief context"}]
  },
  "form": {
    "home": {"last5": "3-2", "streak": "W2", "note": "brief context on recent play"},
    "away": {"last5": "4-1", "streak": "W4", "note": "brief context on recent play"}
  },
  "h2h": {"season_record": "2-1 home team", "note": "brief context"},
  "lineMovement": {"open": "description of opening line", "current": "where it is now", "direction": "up/down/stable", "note": "what the movement suggests"},
  "situational": ["factor 1", "factor 2"],
  "keyInsight": "The single most important thing a researcher should know about this game",
  "bestAngle": "The specific bet type and side that shows the most signal based on your analysis"
}

Respond ONLY with valid JSON. No markdown, no backticks, no preamble.`

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        system: systemPrompt,
        tools: [{ type: 'web_search_20250305', name: 'web_search' }],
        messages: [{ role: 'user', content: userPrompt }],
      }),
    })

    const data = await res.json()

    // Extract text from response — may have multiple content blocks from tool use
    let resultText = ''
    if (data.content && Array.isArray(data.content)) {
      resultText = data.content
        .filter(block => block.type === 'text')
        .map(block => block.text || '')
        .join('')
    }

    const clean = resultText.replace(/```json|```/g, '').trim()

    let result
    try {
      result = JSON.parse(clean)
    } catch (parseErr) {
      const jsonMatch = clean.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0])
      } else {
        result = {
          verdict: clean || 'Analysis completed but response was not structured',
          sharpRating: 5,
          recommendation: 'yellow_monitor',
          injuries: { home: [], away: [] },
          form: { home: null, away: null },
          h2h: null,
          lineMovement: null,
          situational: [],
          keyInsight: 'See verdict for details',
          bestAngle: 'Manual review needed',
        }
      }
    }

    return Response.json(result)
  } catch (err) {
    return Response.json({
      verdict: 'Analysis failed: ' + String(err),
      sharpRating: 0,
      recommendation: 'red_pass',
      injuries: { home: [], away: [] },
      form: { home: null, away: null },
      h2h: null,
      lineMovement: null,
      situational: [],
      keyInsight: 'Error during analysis',
      bestAngle: 'N/A',
    })
  }
}

export const config = { path: '/api/analyze' }
