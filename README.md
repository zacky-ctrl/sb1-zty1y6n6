# PersonalJarvis - AI-Powered Note Assistant

PersonalJarvis is an intelligent note-taking application that combines voice recognition with a beautiful, responsive interface to help you capture your thoughts effortlessly.

## Features

- 🎤 **Voice Recognition**: Speak your notes naturally with advanced speech-to-text
- 🌙 **Dark/Light Mode**: Beautiful themes that adapt to your preference
- 📱 **Responsive Design**: Works perfectly on desktop and mobile devices
- ⚡ **Real-time Processing**: Instant note saving and organization
- 🎯 **Smart Organization**: Automatic categorization with emojis and timestamps

## Environment Setup

### Prerequisites

- Node.js 18+ and npm
- A Supabase account (for database functionality)

### Quick Start

1. **Clone and Install**
   ```bash
   git clone <your-repo-url>
   cd personaljarvis
   npm install
   ```

2. **Environment Configuration**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   ```

3. **Configure Supabase** (Required for full functionality)
   
   a. Create a new project at [Supabase](https://app.supabase.com)
   
   b. Go to Settings → API in your Supabase dashboard
   
   c. Copy your project URL and anon key
   
   d. Update your `.env` file:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```

### Environment Variables

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `VITE_SUPABASE_URL` | ✅ | Your Supabase project URL | - |
| `VITE_SUPABASE_ANON_KEY` | ✅ | Your Supabase anonymous key | - |
| `VITE_APP_NAME` | ❌ | Application name | PersonalJarvis |
| `VITE_APP_VERSION` | ❌ | Application version | 1.0.0 |
| `VITE_ENVIRONMENT` | ❌ | Environment (development/production/staging) | development |
| `VITE_API_TIMEOUT` | ❌ | API request timeout in ms | 10000 |
| `VITE_MAX_NOTES_LIMIT` | ❌ | Maximum number of notes | 1000 |
| `VITE_ENABLE_VOICE_RECOGNITION` | ❌ | Enable voice features | true |
| `VITE_ENABLE_DARK_MODE` | ❌ | Enable dark mode toggle | true |
| `VITE_ENABLE_ANALYTICS` | ❌ | Enable analytics tracking | false |

### Environment Validation

PersonalJarvis includes built-in environment validation that will:

- ✅ Check for required environment variables on startup
- ⚠️ Show warnings for placeholder values
- 🚨 Display helpful error messages with setup instructions
- 🔧 Provide fallback configurations when possible

If you see environment errors:

1. Check that your `.env` file exists and has the correct values
2. Ensure your Supabase credentials are valid
3. Restart the development server after making changes

### Development vs Production

**Development Mode:**
- Detailed console logging
- Environment validation warnings
- Mock data capabilities
- Debug information

**Production Mode:**
- Minimal logging
- Optimized performance
- Error tracking only
- Analytics enabled (if configured)

## Usage

### Voice Input
1. Click the microphone button or press the voice activation key
2. Speak your note clearly
3. Press **Escape** or click the microphone again to stop and save

### Text Input
1. Type your note in the text box
2. Press **Enter** or click "Send" to save

### Theme Toggle
- Click the sun/moon icon in the top-right corner to switch themes
- Your preference is automatically saved

## Browser Compatibility

- ✅ Chrome 60+
- ✅ Firefox 55+
- ✅ Safari 14+
- ✅ Edge 79+

**Note:** Voice recognition requires HTTPS in production and microphone permissions.

## Troubleshooting

### Voice Recognition Not Working
- Ensure microphone permissions are granted
- Check that you're using HTTPS (required for production)
- Verify browser compatibility

### Environment Configuration Issues
- Check console for detailed error messages
- Verify `.env` file exists and has correct format
- Ensure Supabase credentials are valid and active

### Performance Issues
- Check network connection for API calls
- Verify environment variables are properly set
- Consider reducing `VITE_MAX_NOTES_LIMIT` if needed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

---

**PersonalJarvis** - Your intelligent note-taking companion 🤖✨