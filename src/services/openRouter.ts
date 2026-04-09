export async function generateTestQuestions(config: any): Promise<{id: number, question: string}[]> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OpenRouter API key is missing. Please add it to your .env file.');
  }

  const prompt = `Generate exactly ${config.totalQuestions} interview questions for a ${config.testType} test.
    Difficulty: ${config.difficulty}.
    ${config.selectedRole ? `Role: ${config.selectedRole}` : ''}
    ${config.selectedTechnologies && config.selectedTechnologies.length > 0 ? `Topics/Technologies: ${config.selectedTechnologies.join(', ')}` : ''}

    Output valid JSON only. It must be an array of objects, where each object has "id" (number) and "question" (string).`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "google/gemini-2.0-flash-001",
        "messages": [
          {"role": "system", "content": "You are a helpful assistant that generates interview questions in JSON format. Output ONLY valid JSON containing an array of objects with keys 'id' and 'question'. Do not include markdown blocks."},
          {"role": "user", "content": prompt}
        ],
        "response_format": { "type": "json_object" }
      })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to fetch questions from OpenRouter');
    }

    const content = data.choices[0].message.content;
    const trimmed = content.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(trimmed);
    
    if (parsed.questions && Array.isArray(parsed.questions)) {
      return parsed.questions.slice(0, config.totalQuestions);
    }
    
    if (Array.isArray(parsed)) {
       return parsed.slice(0, config.totalQuestions);
    }

    if (parsed.length) {
        return parsed;
    }

    throw new Error('Invalid format returned by AI Model');
  } catch (error) {
    console.error('Error in generateTestQuestions:', error);
    throw error;
  }
}

export async function askAI(query: string, history: {role: 'user' | 'assistant' | 'system', content: string}[] = []): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OpenRouter API key is missing. Please add it to your .env file.');
  }

  const systemMessage = {
    role: 'system',
    content: "You are a highly knowledgeable technical assistant for an interview prep app. " +
             "Strict Rule: You ONLY answer questions related to technology, programming, computer science, soft skills in tech, and technical interview preparation. " +
             "If the user asks about anything else (lifestyle, politics, sports, general chat, etc.), " +
             "politely state that you are specialized in technical topics and can't assist with other queries. " +
             "Provide concise, accurate, and professional answers."
  };

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "google/gemini-2.0-flash-001",
        "messages": [
          systemMessage,
          ...history,
          {"role": "user", "content": query}
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to fetch response from OpenRouter');
    }

    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error in askAI:', error);
    throw error;
  }
}

export async function recommendJobs(perfData: any): Promise<{id: number, title: string, company: string, salary: string, description: string, url: string}[]> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OpenRouter API key is missing. Please add it to your .env file.');
  }

  const prompt = `Based on the user's recent performance:
    Role: ${perfData.topTech}
    Experience Level: ${perfData.experience || 'Not Specified'}
    Average Performance Score: ${perfData.avgScore}%
    Focus Locations: ${perfData.locationPreference || 'Global'}
    Total Tests Completed: ${perfData.testsCompleted}
    Recent Technologies: ${perfData.recentTech}

    Generate exactly 4 job recommendations that are highly suitable for this profile. 
    Include real-sounding tech companies (e.g., Google, Meta, Stripe, etc.) or realistic tech roles.
    Output valid JSON array only. Each object must have: 
    - "id" (number)
    - "title" (string, the job title)
    - "company" (string)
    - "salary" (string, e.g. "$120k - $160k")
    - "description" (string, short 1-sentence explanation why it's a match)
    - "url" (string, a placeholder job link)
    `;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "google/gemini-2.0-flash-001",
        "messages": [
          {"role": "system", "content": "You are a recruitment AI. Output ONLY a valid JSON array of job objects. No markdown."},
          {"role": "user", "content": prompt}
        ],
        "response_format": { "type": "json_object" }
      })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to fetch job recommendations');
    }

    const content = data.choices[0].message.content;
    const trimmed = content.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(trimmed);
    
    if (parsed.jobs && Array.isArray(parsed.jobs)) return parsed.jobs;
    if (Array.isArray(parsed)) return parsed;
    
    return [];
  } catch (error) {
    console.error('Error in recommendJobs:', error);
    return [];
  }
}

export async function analyzeATS(resumeContent: string, jobInfo: string): Promise<{score: number, matchKeywords: string[], missingKeywords: string[], feedback: string}> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OpenRouter API key is missing. Please add it to your .env file.');
  }

  let finalJobContext = jobInfo;

  // Extremely basic heuristic to scrape if it's a URL
  // Note: On mobile/web this might hit CORS or anti-bot protections.
  if (jobInfo.startsWith('http')) {
    try {
      const pageRes = await fetch(jobInfo);
      const text = await pageRes.text();
      // Simple HTML tag removal and substring to avoid massive payloads
      finalJobContext = text.replace(/<[^>]*>?/gm, ' ').substring(0, 15000);
    } catch (e) {
      console.warn("Failed to scrape URL directly, forwarding URL to AI:", e);
      finalJobContext = jobInfo;
    }
  }

  const prompt = `Act as an ATS (Applicant Tracking System) Analyzer.
    Job Context/Requirements (could be a link or raw text scraper output):
    ${finalJobContext}

    Candidate Resume Text:
    ${resumeContent}

    Tasks:
    1. Extract the core required keywords/skills from the Job Context.
    2. Analyze the Resume Text to see which of those keywords are present and which are missing.
    3. Calculate an ATS compatibility score from 0 to 100.
    4. Provide brief, actionable feedback to improve the resume.

    Output MUST be valid JSON only. Format:
    {
      "score": 85,
      "matchKeywords": ["React", "JavaScript", "API"],
      "missingKeywords": ["GraphQL", "Docker"],
      "feedback": "Your resume matches the core frontend stack well but is missing required backend and deployment keywords."
    }`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "google/gemini-2.0-flash-001",
        "messages": [
          {"role": "system", "content": "You are an ATS JSON parser. Output only valid JSON without markdown wrapping."},
          {"role": "user", "content": prompt}
        ],
        "response_format": { "type": "json_object" }
      })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to analyze ATS format');
    }

    const content = data.choices[0].message.content;
    const trimmed = content.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(trimmed);
  } catch (error) {
    console.error('Error in analyzeATS:', error);
    throw error;
  }
}

export async function getHiringNews(): Promise<{title: string, summary: string, date: string}[]> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    // Return mock data if no key
    return mockHiringNews();
  }

  const prompt = `Give me the top 3 latest real world news headlines about tech hiring, tech layoffs, or job market trends from recent times.
    Format your output strictly as a JSON array where each object has:
    - title: short headline
    - summary: 1-2 sentence description
    - date: "Today" or "Yesterday"
    No markdown blocks.`;

  try {
     const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "google/gemini-2.0-flash-001",
        "messages": [
          {"role": "system", "content": "You are a tech news assistant. Output valid JSON array only."},
          {"role": "user", "content": prompt}
        ],
        "response_format": { "type": "json_object" }
      })
    });

    const data = await response.json();
    const content = data.choices[0].message.content;
    const trimmed = content.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(trimmed);
    if(parsed.news) return parsed.news;
    if(Array.isArray(parsed)) return parsed;
    return mockHiringNews();
  } catch(e) {
    return mockHiringNews();
  }
}

function mockHiringNews() {
  return [
    { title: "Tech Giants Resume Hiring for AI Roles", summary: "Companies are heavily investing in AI engineers, leading a strong recovery in tech hiring.", date: "Today" },
    { title: "Remote Work Demand Stabilizes", summary: "After sharp declines, remote-friendly tech job postings remain stable at 15% of all openings.", date: "Yesterday" },
    { title: "Skills over Degrees", summary: "More employers are dropping degree requirements in favor of technical assessments and ATS matches.", date: "This Week" }
  ];
}

export async function getJobRecommendations(resumeContent: string, preferences: string): Promise<{id: number, title: string, company: string, location: string, salary: string, description: string}[]> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    return mockJobRecommendations();
  }

  const prompt = `Based on the following candidate resume and preferences:
    Resume: ${resumeContent.substring(0, 1000)}...
    Preferences: ${preferences}

    Generate exactly 4 job recommendations that perfectly fit this candidate.
    Include real-sounding tech companies or realistic tech roles and real estimated salaries.
    Output valid JSON array only. Each object must have: 
    - "id" (number)
    - "title" (string, the job title)
    - "company" (string)
    - "location" (string, e.g. "Remote" or "New York, NY")
    - "salary" (string, e.g. "$120k - $160k")
    - "description" (string, short 1-sentence explanation why it's a match based strictly on the resume skills)
    `;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "google/gemini-2.0-flash-001",
        "messages": [
          {"role": "system", "content": "You are a recruitment AI. Output ONLY a valid JSON array of job recommendation objects. No markdown."},
          {"role": "user", "content": prompt}
        ],
        "response_format": { "type": "json_object" }
      })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to fetch job recommendations');
    }

    const content = data.choices[0].message.content;
    const trimmed = content.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(trimmed);
    
    if (parsed.jobs && Array.isArray(parsed.jobs)) return parsed.jobs;
    if (parsed.recommendations && Array.isArray(parsed.recommendations)) return parsed.recommendations;
    if (Array.isArray(parsed)) return parsed;
    
    return mockJobRecommendations();
  } catch (error) {
    console.error('Error in getJobRecommendations:', error);
    return mockJobRecommendations();
  }
}

function mockJobRecommendations() {
  return [
    { id: 1, title: "Frontend Engineer", company: "Meta", location: "Remote", salary: "$140k - $180k", description: "Matches your React and TypeScript experience perfectly." },
    { id: 2, title: "Full Stack Developer", company: "Stripe", location: "San Francisco, CA", salary: "$160k - $210k", description: "Utilizes your frontend background while expanding on backend systems." }
  ];
}
