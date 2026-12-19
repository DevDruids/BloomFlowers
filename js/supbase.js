import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jkpfjtlkktnapgzljxfv.supabase.co";

const SUPABASE_KEY = "sb_publishable_ATLbv7p9_xdb56DbXY7huA_eJXFDaF8";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);