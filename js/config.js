/* Nastavení připojení k Supabase.
   Najdeš v Supabase: Project Settings → API (Data API).
   - supabaseUrl: "Project URL", např. https://abcdxyz.supabase.co
   - supabaseAnonKey: klíč "anon public" (je určený pro prohlížeč, smí být veřejně;
     data chrání pravidla RLS v supabase/schema.sql). NIKDY sem nedávej "service_role" klíč.
   Když necháš prázdné, aplikace poběží v ukázkovém režimu jen v prohlížeči. */
window.FBC_CONFIG = {
  supabaseUrl: 'https://ownxkvdctaqnmmygwrko.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im93bnhrdmRjdGFxbm1teWd3cmtvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTcwOTksImV4cCI6MjExMTc3MzA5OX0.36KzBzoTOvreHOISTkUzpFVCcGJN5DQ8rhPX_AatFQM',
  assetsBucket: 'assets',
};
