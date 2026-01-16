import { createServerClient } from '@/lib/supabase-server'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const EventSchema = z.object({
  problemSlug: z.string().min(1),
  eventType: z.enum(['attempt', 'solve', 'hint']),
  metadata: z.record(z.any()).optional(),
  source: z.enum(['extension', 'web', 'api']).default('api'),
})

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = EventSchema.parse(body)

    // Get or create the problem
    let problemId = null
    const { data: existingProblem } = await supabase
      .from('problems')
      .select('id')
      .eq('slug', validatedData.problemSlug)
      .single()

    if (existingProblem) {
      problemId = existingProblem.id
    } else {
      // Create a new problem entry if it doesn't exist
      const { data: newProblem, error: createError } = await supabase
        .from('problems')
        .insert({
          slug: validatedData.problemSlug,
          title: validatedData.problemSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          difficulty: 'Easy', // Default, can be updated later
          url: `https://leetcode.com/problems/${validatedData.problemSlug}/`,
        })
        .select('id')
        .single()

      if (createError) {
        console.error('Error creating problem:', createError)
        return NextResponse.json({ error: 'Failed to create problem' }, { status: 500 })
      }
      problemId = newProblem.id
    }

    // Insert the event
    const { data: event, error: eventError } = await supabase
      .from('events')
      .insert({
        user_id: user.id,
        problem_id: problemId,
        problem_slug: validatedData.problemSlug,
        event_type: validatedData.eventType,
        metadata: validatedData.metadata || {},
        source: validatedData.source,
      })
      .select('id')
      .single()

    if (eventError) {
      console.error('Error creating event:', eventError)
      return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
    }

    return NextResponse.json({ 
      ok: true, 
      eventId: event.id,
      message: 'Event recorded successfully'
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: 'Invalid request data', 
        details: error.errors 
      }, { status: 400 })
    }
    
    console.error('API Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
