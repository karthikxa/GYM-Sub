
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://cfbiobwvgcrfirylrkyy.supabase.co';
const supabaseKey = 'sb_publishable_NaIP-ko2UEIu_59FAOd4Qg_7TrwKj7Q';

export const supabase = createClient(supabaseUrl, supabaseKey);
