const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('../config/env');
const Category = require('../models/Category');

// Initialize Gemini SDK if API key exists
let genAI = null;
if (env.AI_API_KEY && env.AI_API_KEY !== 'your_gemini_api_key_optional') {
  try {
    genAI = new GoogleGenerativeAI(env.AI_API_KEY);
  } catch (err) {
    console.error('[AIService] Failed to initialize Gemini API:', err.message);
  }
}

/**
 * Helper: Rule-based category fallback
 */
const getFallbackCategory = (title, description) => {
  const content = `${title} ${description}`.toLowerCase();
  if (content.includes('react') || content.includes('javascript') || content.includes('code') || content.includes('programming') || content.includes('develop')) {
    return 'programming';
  }
  if (content.includes('ai') || content.includes('artificial intelligence') || content.includes('gpt') || content.includes('llm') || content.includes('claude')) {
    return 'ai';
  }
  if (content.includes('youtube') || content.includes('video') || content.includes('stream') || content.includes('twitch')) {
    return 'video';
  }
  if (content.includes('learn') || content.includes('course') || content.includes('tutorial') || content.includes('academy')) {
    return 'education';
  }
  if (content.includes('figma') || content.includes('design') || content.includes('palette') || content.includes('svg')) {
    return 'design';
  }
  if (content.includes('cloud') || content.includes('aws') || content.includes('docker') || content.includes('devops')) {
    return 'cloud';
  }
  return 'other';
};

/**
 * Helper: Rule-based tags fallback
 */
const getFallbackTags = (title, description) => {
  const tags = [];
  const content = `${title} ${description}`.toLowerCase();
  
  if (content.includes('react')) tags.push('react');
  if (content.includes('javascript') || content.includes('js')) tags.push('javascript');
  if (content.includes('node')) tags.push('node');
  if (content.includes('css') || content.includes('html')) tags.push('frontend');
  if (content.includes('ai') || content.includes('llm')) tags.push('ai');
  if (content.includes('python')) tags.push('python');
  if (content.includes('tutorial') || content.includes('course')) tags.push('learning');
  if (content.includes('design') || content.includes('figma')) tags.push('design');

  return tags.length > 0 ? tags : ['web'];
};

/**
 * Suggest category using Gemini AI
 */
const suggestCategory = async (title, description) => {
  if (!genAI) {
    return getFallbackCategory(title, description);
  }

  try {
    const categories = await Category.find({}).select('name slug');
    const categoriesList = categories.map((c) => `${c.name} (${c.slug})`).join(', ');

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `Given the website title: "${title}" and description: "${description}".
Choose the best matching category from this list: [${categoriesList}].
Return ONLY the slug identifier (e.g. 'programming' or 'ai') in lowercase. Do not include formatting, periods or extra characters.`;

    const result = await model.generateContent(prompt);
    const slug = result.response.text().trim().toLowerCase();
    
    // Validate that slug exists in categories
    const match = categories.find((c) => c.slug === slug);
    return match ? match.slug : getFallbackCategory(title, description);
  } catch (err) {
    console.warn('[AIService] Category suggestion failed, falling back:', err.message);
    return getFallbackCategory(title, description);
  }
};

/**
 * Suggest tags using Gemini AI
 */
const suggestTags = async (title, description) => {
  if (!genAI) {
    return getFallbackTags(title, description);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `Given the website title: "${title}" and description: "${description}".
Generate up to 5 relevant technical tags/labels for this website.
Return them as a comma-separated list in lowercase, e.g. "react, javascript, frontend".
Return ONLY the tags. No other text, numbering, or formatting.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    if (!text) return getFallbackTags(title, description);

    return text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
  } catch (err) {
    console.warn('[AIService] Tags suggestion failed, falling back:', err.message);
    return getFallbackTags(title, description);
  }
};

/**
 * Generate website summary
 */
const generateSummary = async (title, description) => {
  if (!genAI) {
    return description ? description.substring(0, 150) + '...' : 'No summary available.';
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `Summarize this website details in exactly one concise, professional sentence (max 20 words).
Title: "${title}"
Description: "${description}"
Summary:`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    console.warn('[AIService] Summary generation failed:', err.message);
    return description ? description.substring(0, 150) + '...' : 'No summary available.';
  }
};

/**
 * Chat with the user's bookmarks library using Gemini AI
 */
const chatWithBookmarks = async (prompt, bookmarks) => {
  if (!genAI) {
    return "Gemini API key is not configured. Please add `AI_API_KEY` to your environment variables to enable the AI Chat Assistant.";
  }

  try {
    // Format bookmarks context (limit to top 80 to prevent prompt token limits)
    const contextList = bookmarks.slice(0, 80).map((b, idx) => {
      const tagsStr = b.tags && b.tags.length > 0 ? b.tags.map(t => t.name).join(', ') : 'none';
      const catStr = b.category ? b.category.name : 'other';
      return `${idx + 1}. Title: "${b.title}"\n   URL: ${b.url}\n   Category: ${catStr}\n   Tags: [${tagsStr}]\n   Description: "${b.description || ''}"\n   Notes: "${b.notes || ''}"\n   Health Status: ${b.healthStatus || 'working'}`;
    }).join('\n\n');

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const systemPrompt = `You are "Antigravity Bookmarks AI", a smart companion for the SmartBookmark manager app.
You have access to the user's saved bookmarks listed below.
Your task is to answer their natural language question or request by referencing, summarizing, analyzing, or recommending websites from their library.

Rules:
1. Try to reference specific websites from the context when explaining or listing options.
2. Provide clickable markdown links using the format [Website Name](url) when referencing bookmarks.
3. Be helpful, concise, and professional.
4. If they ask about something not in their bookmarks, you can answer using general knowledge but gently remind them of what they have saved.
5. If they have no bookmarks saved yet, welcome them and invite them to add some!

User's Bookmark Library:
${contextList || 'No bookmarks saved yet.'}

Question: "${prompt}"
Answer:`;

    const result = await model.generateContent(systemPrompt);
    return result.response.text().trim();
  } catch (err) {
    console.error('[AIService] AI chat query failed:', err.message);
    throw new Error('AI search assistant experienced an issue generating a response.');
  }
};

module.exports = {
  suggestCategory,
  suggestTags,
  generateSummary,
  chatWithBookmarks
};
