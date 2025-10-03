import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://lnjwavldhbcazuzpzpdh.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxuandhdmxkaGJjYXp1enB6cGRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkyMzQ3NjQsImV4cCI6MjA3NDgxMDc2NH0.XYNqwqToYl4YDuou2Hz06COrN4YdO8qJ74hkNIpzD0A";

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables. Check your .env file");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true, // keep user logged in after refresh
    autoRefreshToken: true,
  },
});
