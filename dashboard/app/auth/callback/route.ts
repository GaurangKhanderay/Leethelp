import { createServerClient } from '@/lib/supabase-server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = createServerClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Create user profile if it doesn't exist
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            user_id: user.id,
            display_name: user.user_metadata?.full_name || user.email?.split('@')[0],
            photo_url: user.user_metadata?.avatar_url,
            updated_at: new Date().toISOString(),
          })
        
        if (profileError) {
          console.error('Error creating profile:', profileError)
        }
      }
    }
  }

  return NextResponse.redirect(`${origin}${next}`)
}
