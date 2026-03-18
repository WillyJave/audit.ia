import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

export async function insertRespondent(data: {
  name: string
  role: string
  session_id: string
}): Promise<string | null> {
  const { data: row, error } = await supabase
    .from('respondents')
    .insert(data)
    .select('id')
    .single()
  if (error) throw error
  return row.id
}

export async function insertResponse(data: {
  respondent_id: string | null
  question_id: number
  category: string
  question_text: string
  answer: string
  is_followup: boolean
  followup_type: string | null
  parent_response_id: string | null
}): Promise<string | null> {
  const { data: row, error } = await supabase
    .from('responses')
    .insert(data)
    .select('id')
    .single()
  if (error) throw error
  return row.id
}
