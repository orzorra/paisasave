import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function POST() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Cloud accounts are not configured.' },
      { status: 400 }
    );
  }

  // Verify session on the server; never trust any client-supplied user_id
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401 }
    );
  }

  // Delete all user-owned rows via RLS-enforced queries (user_id = auth.uid())
  const tables = [
    'goal_contributions',
    'goals',
    'plan_items',
    'monthly_plans',
    'transactions',
    'categories',
    'user_settings',
  ] as const;

  for (const table of tables) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('user_id', user.id);
    if (error) {
      return NextResponse.json(
        { error: 'Unable to complete account data deletion.' },
        { status: 500 }
      );
    }
  }

  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
