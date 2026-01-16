import { createServerClient } from '@/lib/supabase-server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user totals using the function
    const { data: totalsData, error: totalsError } = await supabase
      .rpc('get_user_totals', { user_uuid: user.id })

    if (totalsError) {
      console.error('Error fetching totals:', totalsError)
      return NextResponse.json({ error: 'Failed to fetch totals' }, { status: 500 })
    }

    const totals = totalsData?.[0] || { attempted: 0, solved: 0, hints: 0 }

    // Get daily stats for the last 30 days
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const { data: dailyStats, error: dailyError } = await supabase
      .from('daily_user_stats')
      .select('day, attempted, solved, hints')
      .eq('user_id', user.id)
      .gte('day', thirtyDaysAgo.toISOString().split('T')[0])
      .order('day', { ascending: false })

    if (dailyError) {
      console.error('Error fetching daily stats:', dailyError)
      return NextResponse.json({ error: 'Failed to fetch daily stats' }, { status: 500 })
    }

    // Get recent events
    const { data: recentEvents, error: eventsError } = await supabase
      .from('events')
      .select(`
        id,
        created_at,
        event_type,
        problem_slug,
        metadata,
        problems!inner(title)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)

    if (eventsError) {
      console.error('Error fetching recent events:', eventsError)
      return NextResponse.json({ error: 'Failed to fetch recent events' }, { status: 500 })
    }

    // Get problems for reference
    const { data: problems, error: problemsError } = await supabase
      .from('problems')
      .select('id, slug, title, difficulty, url, tags')
      .limit(100)

    if (problemsError) {
      console.error('Error fetching problems:', problemsError)
      return NextResponse.json({ error: 'Failed to fetch problems' }, { status: 500 })
    }

    // Format the response
    const response = {
      totals: {
        attempted: Number(totals.attempted) || 0,
        solved: Number(totals.solved) || 0,
        hints: Number(totals.hints) || 0,
      },
      daily: (dailyStats || []).map(stat => ({
        day: stat.day,
        attempted: stat.attempted || 0,
        solved: stat.solved || 0,
        hints: stat.hints || 0,
      })),
      recent: (recentEvents || []).map(event => ({
        id: event.id,
        createdAt: event.created_at,
        eventType: event.event_type,
        problemSlug: event.problem_slug,
        problemTitle: event.problems?.title,
        metadata: event.metadata || {},
      })),
      problems: problems || [],
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
