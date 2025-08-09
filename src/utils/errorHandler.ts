/**
 * Error Handler for PersonalJarvis
 * Provides centralized error handling and user-friendly error messages
 */

export interface AppError {
  code: string;
  message: string;
  details?: string;
  timestamp: Date;
}

export class EnvironmentError extends Error {
  public code: string;
  public details?: string;

  constructor(code: string, message: string, details?: string) {
    super(message);
    this.name = 'EnvironmentError';
    this.code = code;
    this.details = details;
  }
}

/**
 * Creates user-friendly error messages for environment issues
 */
export function createEnvironmentErrorMessage(errors: string[]): string {
  const baseMessage = `
🚨 PersonalJarvis Configuration Error

PersonalJarvis requires proper environment configuration to function correctly.

Missing or invalid environment variables:
${errors.map(error => `  • ${error}`).join('\n')}

To fix this issue:

1. Copy .env.example to .env:
   cp .env.example .env

2. Update the .env file with your actual Supabase credentials:
   - Get your Supabase URL and Anon Key from: https://app.supabase.com/project/YOUR_PROJECT/settings/api
   - Replace the placeholder values in .env

3. Restart the development server:
   npm run dev

Need help? Check the README.md for detailed setup instructions.
  `.trim();

  return baseMessage;
}

/**
 * Displays environment error in the UI
 */
export function displayEnvironmentError(errors: string[]): void {
  const errorMessage = createEnvironmentErrorMessage(errors);
  
  // Log to console
  console.error(errorMessage);
  
  // Create error overlay
  const errorOverlay = document.createElement('div');
  errorOverlay.id = 'environment-error-overlay';
  errorOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.9);
    color: white;
    font-family: 'Courier New', monospace;
    font-size: 14px;
    line-height: 1.5;
    padding: 40px;
    box-sizing: border-box;
    z-index: 10000;
    overflow: auto;
    white-space: pre-wrap;
  `;
  
  errorOverlay.textContent = errorMessage;
  
  // Add close button
  const closeButton = document.createElement('button');
  closeButton.textContent = 'Continue Anyway (Limited Functionality)';
  closeButton.style.cssText = `
    position: absolute;
    bottom: 40px;
    right: 40px;
    background: #dc2626;
    color: white;
    border: none;
    padding: 12px 24px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
  `;
  
  closeButton.onclick = () => {
    document.body.removeChild(errorOverlay);
  };
  
  errorOverlay.appendChild(closeButton);
  document.body.appendChild(errorOverlay);
}

/**
 * Handles application errors gracefully
 */
export function handleAppError(error: Error | AppError): void {
  const timestamp = new Date();
  
  if (error instanceof EnvironmentError) {
    console.error(`[${timestamp.toISOString()}] Environment Error:`, {
      code: error.code,
      message: error.message,
      details: error.details,
    });
    return;
  }
  
  console.error(`[${timestamp.toISOString()}] Application Error:`, error);
}