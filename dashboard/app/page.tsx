import { createServerClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Dashboard from '@/components/Dashboard'
import AuthForm from '@/components/AuthForm'

export default async function Home() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return <AuthForm />
  }

  return <Dashboard />
}
