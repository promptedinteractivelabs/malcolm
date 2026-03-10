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
    const matchup = event.home_team + ' vs ' + event.away_team
    const gameDate = new Date(event.commence_time).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
    })

    const systemPrompt = 'You are Malcolm, an elite sports betting signal analyst. You combine live odds data with real-time research to produce actionable intelligence. You are NOT giving financial advice — you are producing research signals for further investigation.\n\nYour analysis style:\n- Sharp, direct, no fluff\n- Lead with the strongest signal\n- Quantify everything you can\n- Flag what the public is missing\n- Be honest when there is no edge\n- NEVER include any HTML or XML tags in your response'

    const userPrompt = 'Analyze this betting opportunity comprehensively. Use web search to gather CURRENT, REAL-TIME information.\n\nMATCHUP: ' + matchup + '\nSPORT: ' + event.sport_title + '\nMARKET: ' + marketType + '\nGAME DATE: ' + gameDate + '\nBOOKMAKERS REPORTING: ' + analysis.bookmakerCount + '\nMALCOLM EDGE SCORE: ' + analysis.confidence + '/100\n\nDETECTED LINE SIGNALS:\n' + analysis.reasons.map(function(r) { return '- ' + r }).join('\n') + '\n\nRAW ODDS DATA:\n' + JSON.stringify(analysis.outcomeData, null, 2).slice(0, 2000) + '\n\nRESEARCH TASKS (use web search for each):\n1. INJURIES: Search for current injury reports for both teams. Who is out, questionable, or GTD?\n2. RECENT FORM: Search for each team last 5 game results. Are they on a streak?\n3. HEAD-TO-HEAD: Search for recent matchup history between these teams this season.\n4. LINE MOVEMENT: Search for how the betting line has moved since opening for this specific game.\n5. SITUATIONAL: Is either team on a back-to-back? Rest advantage? Travel? Motivation factors?\n\nAfter researching, produce your analysis as JSON with this EXACT structure:\n{"verdict":"2-3 sentence overall assessment","sharpRating":1,"recommendation":"green_investigate or yellow_monitor or red_pass","injuries":{"home":[{"player":"name","status":"Out or Questionable or GTD","impact":"High or Medium or Low","note":"brief context"}],"away":[]},"form":{"home":{"last5":"3-2","streak":"W2","note":"context"},"away":{"last5":"4-1","streak":"W4","note":"context"}},"h2h":{"season_record":"2-1 home team","note":"context"},"lineMovement":{"open":"opening line","current":"current line","direction":"up or down or stable","note":"what movement suggests"},"situational":["factor 1","factor 2"],"keyInsight":"single most important thing","bestAngle":"specific bet with most signal"}\n\nCRITICAL: Respond with ONLY valid JSON. No markdown. No backticks. No HTML tags. No XML tags. No citation tags. Plain JSON only.'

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

    let resultText = ''
    if (data.content && Array.isArray(data.content)) {
      resultText = data.content
        .filter(function(block) { return block.type === 'text' })
        .map(function(block) { return block.text || '' })
        .join('')
    }

    function removeTags(s) {
      if (typeof s !== 'string') return s
      return s.replace(/<[^>]+>/g, '').trim()
    }

    function cleanAll(obj) {
      if (typeof obj === 'string') return removeTags(obj)
      if (Array.isArray(obj)) return obj.map(cleanAll)
      if (obj && typeof obj === 'object') {
        var out = {}
        var keys = Object.keys(obj)
        for (var i = 0; i < keys.length; i++) {
          out[keys[i]] = cleanAll(obj[keys[i]])
        }
        return out
      }
      return obj
    }

    var clean = removeTags(resultText).replace(/```json/g, '').replace(/```/g, '').trim()

    var result
    try {
      result = JSON.parse(clean)
    } catch (parseErr) {
      var jsonMatch = clean.match(/\{[\s\S]*\}/)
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

    return Response.json(cleanAll(result))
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
