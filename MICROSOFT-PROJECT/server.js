require('dotenv').config();
const express = require('express');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory storage for ideas (Use a database like MongoDB for production)
let ideas = [];

// Route to serve the frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
 
// API to submit an idea
app.post('/api/ideas', (req, res) => {
    const { studentName, ideaText } = req.body;

    if (!ideaText) {
        return res.status(400).json({ error: 'Idea text is required' });
    }

    const newIdea = {
        id: Date.now(),
        studentName: studentName || 'Anonymous',
        ideaText,
        timestamp: new Date()
    };

    ideas.push(newIdea);
    console.log(`New idea received from ${newIdea.studentName}`);
    res.status(201).json({ message: 'Idea submitted successfully', idea: newIdea });
});

// API to get all ideas (for admin review)
app.get('/api/ideas', (req, res) => {
    res.json(ideas);
});

// API to generate a summary using an LLM (Mock implementation)
app.post('/api/summarize', async (req, res) => {
    if (ideas.length === 0) {
        return res.status(400).json({ error: 'No ideas to summarize' });
    }

    // Combine all ideas into a single text block for the prompt
    const allIdeasText = ideas.map(i => `- ${i.ideaText}`).join('\n');

    try {
        const summary = await generateSummaryWithAI(allIdeasText);
        res.json({ summary });
    } catch (error) {
        console.error('Error generating summary:', error);
        res.status(500).json({ error: 'Failed to generate summary' });
    }
});

// Function to interact with an AI service (e.g., Gemini API)
async function generateSummaryWithAI(inputText) {
    // API Key provided
    const apiKey = 'AIzaSyCf-bhrKw5buWRkkW2CZWqQaZ9QNTci0Pc';

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const prompt = `Analyze and summarize the following student ideas. Group them into categories (e.g., Facilities, Curriculum, Events) and highlight key actionable requests:\n\n${inputText}`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error("AI Generation Error:", error);
        return "Failed to generate summary. Please check your API key and internet connection.";
    }
}

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Serving files from: ${path.join(__dirname, 'public')}`);

    console.log("✅ API Key loaded successfully.");
});