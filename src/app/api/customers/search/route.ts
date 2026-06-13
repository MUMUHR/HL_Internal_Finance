// src/app/api/customers/search/route.ts
// API Route for async customer search — used by TransactionForm combobox
// GET /api/customers/search?q=<keyword>

import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? '';

  const supabase = await createClient();

  let query = supabase
    .from('customers')
    .select('id, nama, discount_lm, discount_br, bonus_threshold, bonuses_granted')
    .eq('is_deleted', false)
    .order('nama')
    .limit(15);

  if (q.trim()) {
    query = query.ilike('nama', `%${q.trim()}%`);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}
