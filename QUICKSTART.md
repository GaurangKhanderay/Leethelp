# LeetHelp Quick Start (5 minutes)

Get LeetHelp running locally in 5 minutes!

## 1. Supabase Setup (2 minutes)
1. Go to [supabase.com](https://supabase.com) → "Start your project"
2. Create project: `leethelp`
3. Go to **SQL Editor** → paste contents of `supabase/schema.sql` → **Run**
4. Go to **Settings** → **API** → copy Project URL and anon key

## 2. Dashboard Setup (2 minutes)
```bash
cd dashboard
npm install
cp env.example .env.local
# Edit .env.local with your Supabase keys
npm run dev
```
Visit `http://localhost:3000` → sign up with email

## 3. Extension Setup (1 minute)
1. Chrome → `chrome://extensions` → Developer mode ON
2. "Load unpacked" → select `extension/` folder
3. Click extension icon → Options
4. Add Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
5. Add Dashboard URL: `http://localhost:3000`

## 4. Test It!
1. Go to [leetcode.com/problems/two-sum](https://leetcode.com/problems/two-sum)
2. Click "↻ Fetch" in the LeetHelp panel
3. Click "Mark Attempted" → "Mark Solved"
4. Check your dashboard for real-time updates!

## Need Help?
- Check `SETUP.md` for detailed instructions
- Browser console for errors
- Supabase dashboard for database issues

**That's it!** 🎉 Your multi-user LeetHelp platform is running locally.
