# LeetHelp Setup Guide

Complete step-by-step guide to run the LeetHelp multi-user platform.

## Prerequisites

- Node.js 18+ installed
- Chrome browser
- Supabase account (free tier works)
- Vercel account (for dashboard deployment)

## Part 1: Supabase Backend Setup

### 1.1 Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project" → "New project"
3. Choose organization, enter project name: `leethelp`
4. Set database password (save it!)
5. Choose region closest to your users
6. Click "Create new project"
7. Wait 2-3 minutes for setup to complete

### 1.2 Configure Database
1. In Supabase dashboard, go to **SQL Editor**
2. Click "New query"
3. Copy and paste the entire contents of `supabase/schema.sql`
4. Click "Run" to execute the schema
5. Verify tables are created in **Table Editor**

### 1.3 Set Up Authentication
1. Go to **Authentication** → **Providers**
2. Enable **Email** provider (already enabled)
3. Enable **Google** provider:
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create new project or select existing
   - Enable Google+ API
   - Create OAuth 2.0 credentials
   - Add authorized redirect URI: `https://your-project-ref.supabase.co/auth/v1/callback`
   - Copy Client ID and Secret to Supabase

### 1.4 Get API Keys
1. Go to **Settings** → **API**
2. Copy:
   - Project URL (e.g., `https://xyz.supabase.co`)
   - Anon public key (starts with `eyJ...`)

## Part 2: Dashboard Setup

### 2.1 Install Dependencies
```bash
cd dashboard
npm install
```

### 2.2 Configure Environment
```bash
# Create environment file
cp env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2.3 Run Development Server
```bash
npm run dev
```

Visit `http://localhost:3000` - you should see the auth form.

### 2.4 Test Authentication
1. Enter your email → click "Send Magic Link"
2. Check email → click the magic link
3. You should be redirected to the dashboard
4. Try Google OAuth as well

## Part 3: Extension Setup

### 3.1 Update Extension for Backend
Replace the current background script:
```bash
# Backup current files
cp extension/background.js extension/background-old.js
cp extension/options.html extension/options-old.html
cp extension/options.js extension/options-old.js

# Use new backend-integrated versions
cp extension/background-v2.js extension/background.js
cp extension/options-v2.html extension/options.html
cp extension/options-v2.js extension/options.js
```

### 3.2 Load Extension in Chrome
1. Open Chrome → go to `chrome://extensions`
2. Enable "Developer mode" (top-right toggle)
3. Click "Load unpacked"
4. Select the `extension/` folder
5. The extension should appear in your extensions list

### 3.3 Configure Extension
1. Click the LeetHelp extension icon → "Options"
2. Enter your **Gemini API Key**:
   - Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
   - Create new API key
   - Paste it in the extension options
3. Enter your **Dashboard URL**: `http://localhost:3000`
4. Click "Save Settings"

### 3.4 Connect Extension to Backend
1. On the dashboard, click "Connect Extension"
2. Copy the connection code shown
3. In extension options, paste the code
4. Click "Connect"
5. You should see "✅ Connected to backend"

## Part 4: Test Complete Flow

### 4.1 Test Hint System
1. Go to any LeetCode problem (e.g., `https://leetcode.com/problems/two-sum/`)
2. Wait for the LeetHelp panel to appear (bottom-right)
3. Click "↻ Fetch" to get hints
4. Verify structured hints appear (Summary, Approach, etc.)

### 4.2 Test Progress Tracking
1. In the LeetHelp panel, click "Mark Attempted"
2. Click "Mark Solved"
3. Go to your dashboard → refresh page
4. Verify stats updated in real-time

### 4.3 Test Real-time Sync
1. Open dashboard in one tab
2. Open LeetCode problem in another tab
3. Mark attempts/solves in extension
4. Watch dashboard update automatically

## Part 5: Production Deployment

### 5.1 Deploy Dashboard to Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy from dashboard folder
cd dashboard
vercel

# Follow prompts:
# - Link to existing project? No
# - Project name: leethelp-dashboard
# - Directory: ./
# - Override settings? No
```

### 5.2 Update Environment for Production
1. In Vercel dashboard, go to your project
2. Go to **Settings** → **Environment Variables**
3. Add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (your Vercel URL)

### 5.3 Update Extension for Production
1. Update `extension/options-v2.js`:
   ```javascript
   // Change default dashboard URL
   const defaultDashboardUrl = "https://your-app.vercel.app";
   ```

2. Update `extension/popup.js`:
   ```javascript
   // Update dashboard URL in popup
   chrome.tabs.create({ url: "https://your-app.vercel.app" });
   ```

### 5.4 Package Extension for Chrome Web Store
1. In `chrome://extensions`, click "Pack extension"
2. Select `extension/` folder
3. This creates a `.crx` file
4. Upload to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)

## Troubleshooting

### Common Issues

**Extension not loading:**
- Check manifest.json syntax
- Ensure all files exist in extension folder
- Check Chrome console for errors

**Hints not working:**
- Verify Gemini API key in extension options
- Check network tab for API errors
- Try different LeetCode problem

**Dashboard not connecting:**
- Verify Supabase URL and keys in .env.local
- Check Supabase project is active
- Ensure RLS policies are enabled

**Real-time not working:**
- Check Supabase realtime is enabled
- Verify user is authenticated
- Check browser console for errors

### Debug Steps
1. Open Chrome DevTools (F12)
2. Check Console tab for errors
3. Check Network tab for failed requests
4. Check Application tab → Storage for data

### Reset Everything
```bash
# Clear extension data
# In chrome://extensions → LeetHelp → Details → Storage → Clear

# Reset dashboard
cd dashboard
rm -rf .next
npm run dev

# Reset Supabase
# Delete and recreate project
```

## Development Tips

### Local Development
- Dashboard: `http://localhost:3000`
- Extension: Load unpacked from `extension/` folder
- Supabase: Use local development project

### Testing
- Test with multiple browser profiles
- Test offline/online scenarios
- Test with different LeetCode problems
- Test real-time updates

### Monitoring
- Supabase dashboard for database queries
- Vercel dashboard for deployment logs
- Chrome DevTools for extension debugging

## Next Steps

1. **Customize UI**: Modify colors, animations in dashboard
2. **Add Features**: More analytics, problem recommendations
3. **Scale**: Add Redis for caching, CDN for assets
4. **Mobile**: Create mobile app with same backend
5. **Analytics**: Add user behavior tracking

## Support

- Check logs in browser console
- Verify all environment variables
- Test each component individually
- Use Supabase dashboard for database debugging
