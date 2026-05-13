import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const PCO_BASE = 'https://api.planningcenteronline.com'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const appId  = Deno.env.get('PCO_APP_ID')
    const secret = Deno.env.get('PCO_SECRET')

    if (!appId || !secret) {
      return new Response(
        JSON.stringify({ error: 'PCO credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Read the path to proxy from the request body or query param
    const url = new URL(req.url)
    const path = url.searchParams.get('path') ?? '/calendar/v2/events?filter=future&per_page=25&order=starts_at'

    const pcoRes = await fetch(`${PCO_BASE}${path}`, {
      headers: {
        Authorization: `Basic ${btoa(`${appId}:${secret}`)}`,
        'Content-Type': 'application/json',
      },
    })

    const data = await pcoRes.json()

    return new Response(JSON.stringify(data), {
      status: pcoRes.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
