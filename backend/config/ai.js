import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/**
 * Get Gemini model instance
 * @param {string} model - Model name (default: gemini-pro)
 * @returns {Object} Gemini model
 */
export const getGeminiModel = (model = 'gemini-pro') => {
  try {
    return genAI.getGenerativeModel({ model });
  } catch (error) {
    console.error('Error getting Gemini model:', error.message);
    throw new Error('AI service initialization failed');
  }
};

/**
 * Check if AI service is available
 * @returns {boolean}
 */
export const isAIAvailable = () => {
  return !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key';
};

/**
 * Generate AI response with fallback handling
 * @param {string} prompt - The prompt to send to AI
 * @param {Object} options - Additional options
 * @returns {Promise<string>} AI response
 */
export const generateAIResponse = async (prompt, options = {}) => {
  if (!isAIAvailable()) {
    throw new Error('AI service is not configured. Please add GEMINI_API_KEY to environment variables.');
  }

  try {
    const model = getGeminiModel(options.model || 'gemini-pro');
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('AI Generation Error:', error.message);
    
    // Graceful fallback message
    throw new Error(
      'AI service is temporarily unavailable. Please try again later or contact support.'
    );
  }
};

export default {
  getGeminiModel,
  isAIAvailable,
  generateAIResponse,
};
