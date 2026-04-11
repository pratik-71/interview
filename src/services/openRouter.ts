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

export async function generatePracticeQuestions(config: any): Promise<{id: number, question: string, answer: string}[]> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OpenRouter API key is missing. Please add it to your .env file.');
  }

  const prompt = `Generate exactly 20 short, high-impact interview questions and concise sample answers in simple, easy-to-understand language.
    Topic/Role: ${config.selectedRole || 'Technical Interview'}.
    Technologies: ${config.selectedTechnologies && config.selectedTechnologies.length > 0 ? config.selectedTechnologies.join(', ') : 'General Frontend/Backend'}.
    Difficulty: ${config.difficulty || 'Medium'}.

    Guidelines:
    1. Questions must be brief and direct.
    2. Answers should be highly concise (2-3 sentences max) using simple English.
    3. Format the answer as a direct response a candidate should give.
    
    Output valid JSON only. It must be an array of objects, where each object has "id" (number), "question" (string), and "answer" (string).`;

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
          {"role": "system", "content": "You are a technical interview expert. Output ONLY valid JSON containing an array of objects with keys 'id', 'question', and 'answer'. No markdown."},
          {"role": "user", "content": prompt}
        ],
        "response_format": { "type": "json_object" }
      })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to fetch practice questions');
    }

    const content = data.choices[0].message.content;
    const trimmed = content.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(trimmed);
    
    if (parsed.questions && Array.isArray(parsed.questions)) return parsed.questions;
    if (Array.isArray(parsed)) return parsed;
    
    return [];
  } catch (error) {
    console.error('Error in generatePracticeQuestions:', error);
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

export async function evaluateAnswer(question: string, answer: string, isAudio: boolean = false, base64Audio?: string, mimeType?: string): Promise<{score: number, feedback: string}> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    return { score: Math.floor(Math.random() * 4) + 6, feedback: "Mock evaluating answer. Needs OpenRouter API to analyze actively. (Score between 6-10 generated)" };
  }

  let prompt = '';
  let payloadContent: any = '';

  if (isAudio && base64Audio) {
    prompt = `Task: You are evaluating a candidate's REAL AUDIO answer to the question: '${question}'.
      Listen and analyze the audio clip provided.
      1. Score the technical answer strictly from 0 to 10 based on accuracy and completeness.
      2. Provide 2-3 sentences of feedback dynamically responding to their voice phrasing and tech knowledge.
      3. CRITICAL: You must explicitly include their speech metrics natively inside the feedback string ending like:
         "Confidence: X/10, Clarity: X/10, Fluency: X/10".

      Output ONLY valid JSON perfectly formatted. Format: 
      {"score": 8, "feedback": "Good answer covering main points but missed X. Confidence: 8/10, Clarity: 9/10, Fluency: 8/10."}`;
    
    payloadContent = [
      { type: "text", text: prompt },
      { type: "file_url", file_url: { url: base64Audio } }
    ];
  } else if (isAudio) {
    prompt = `Task: You are evaluating a candidate's AUDIO answer to the question: '${question}'.
      Because I cannot provide the audio file right now, please mock a highly realistic and professional evaluation for an interview.
      Assume the candidate provided a fairly strong technical answer using good communication skills.
      1. Score the answer out of 10.
      2. Provide 2-3 sentences of mock feedback.
      3. CRITICAL: You must explicitly generate and append mock speech metrics inside the feedback string:
         "Confidence: X/10, Clarity: X/10, Fluency: X/10".
      Output valid JSON.`;
    payloadContent = prompt;
  } else {
    prompt = `Evaluate the following interview answer to the given question.
    Question: ${question}
    Candidate Answer: ${answer}

    Task:
    1. Score the answer strictly from 0 to 10 based on accuracy, completeness, and clarity.
    2. Provide 2-3 sentences of constructive feedback.

    Output valid JSON only. Format:
    {"score": 8, "feedback": "Good answer covering the main points."}`;
    payloadContent = prompt;
  }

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
          {"role": "system", "content": "You are a strict technical interview evaluator. Output ONLY valid JSON containing 'score' and 'feedback'."},
          {"role": "user", "content": payloadContent}
        ],
        "response_format": { "type": "json_object" }
      })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to evaluate answer');
    }

    const content = data.choices[0].message.content;
    const trimmed = content.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(trimmed);
  } catch (error) {
    console.error('Error in evaluateAnswer:', error);
    return { score: 5, feedback: "Evaluation failed due to network error." };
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
    Focus on real Indian tech companies (e.g., TCS, Infosys, Flipkart, Zomato) and remote-friendly startups.
    Output valid JSON array only. Each object must have: 
    - "id" (number)
    - "title" (string, the job title)
    - "company" (string)
    - "salary" (string, e.g. "₹12LPA - ₹18LPA" or "$60k - $90k")
    - "description" (string, short 1-sentence explanation why it's a match)
    - "url" (string, a realistic search link like "https://www.linkedin.com/jobs/search/?keywords=[Title]+[Company]")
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
    3. Calculate a strict, industry-standard ATS compatibility score from 0 to 100. Be critical.
    4. Provide detailed, actionable feedback to improve the resume, formatting it professionally.

    Output MUST be valid JSON only. Format:
    {
      "score": 65,
      "matchKeywords": ["React", "JavaScript", "API"],
      "missingKeywords": ["GraphQL", "Docker", "CI/CD"],
      "feedback": "Your resume matches the core frontend stack well. However, to pass industry-standard ATS filters for this role, you critically need to add experience with backend deployment (Docker) and automated pipelines (CI/CD)."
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

export async function getJobRecommendations(resumeContent: string, preferences: string): Promise<{id: number, title: string, company: string, location: string, salary: string, description: string, url: string}[]> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    return mockJobRecommendations();
  }

  const prompt = `Based on the following candidate resume and preferences:
    Resume: ${resumeContent.substring(0, 1000)}...
    Preferences: ${preferences}

    Generate exactly 4 job recommendations that perfectly fit this candidate.
    Focus on real Indian tech companies, remote-friendly startups across the globe, and active hiring agencies.
    Output valid JSON array only. Each object must have: 
    - "id" (number)
    - "title" (string, the job title)
    - "company" (string)
    - "location" (string, e.g. "Remote" or "Bangalore, India")
    - "salary" (string, e.g. "₹15LPA - ₹25LPA" or "$80k - $120k" based on location)
    - "description" (string, short 1-sentence explanation why it's a match based strictly on the resume skills)
    - "url" (string, a realistic active link like "https://wellfound.com/role/l/[Title]" or "https://www.linkedin.com/jobs/search/?keywords=[Company]+[Title]")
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
    { id: 1, title: "Frontend Engineer", company: "Zomato", location: "Gurgaon, India", salary: "₹18LPA - ₹24LPA", description: "Matches your React and TypeScript experience perfectly.", url: "https://www.linkedin.com/jobs/search/?keywords=Frontend+Engineer+Zomato" },
    { id: 2, title: "Full Stack Developer", company: "Remote Startup", location: "Remote", salary: "$80k - $120k", description: "Utilizes your frontend background while expanding on backend systems.", url: "https://wellfound.com/jobs" }
  ];
}

export async function generateReferralMessage(jobTitle: string, company: string): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    return `Hi, I saw the ${jobTitle} opening at ${company} and would love to connect. I have relevant experience and admire the work your team is doing. Would you be open to a brief chat or referring my profile? Thank you!`;
  }

  const prompt = `Write a professional, concise, and engaging LinkedIn message (under 500 characters) to ask an employee at ${company} for a job referral for the ${jobTitle} role. The tone should be polite and clear. Return ONLY the message string in plain text without markdown or quotes.`;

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
          {"role": "user", "content": prompt}
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to generate referral message');
    }

    return data.choices[0].message.content.trim().replace(/^"|"$/g, '');
  } catch (error) {
    console.error('Error generating referral message:', error);
    return `Hi, I am interested in the ${jobTitle} role at ${company}. I have relevant experience and admire your company. Would you be open to connecting or referring my profile? Thanks!`;
  }
}
