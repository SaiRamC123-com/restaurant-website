const express = require('express');
const router = express.Router();
const menu = require('../data/menu');

router.post('/', async (req, res) => {
  const { message, history = [] } = req.body;

  const menuText = menu
    .map((m) => `${m.id}: ${m.name} - ₹${m.price} (${m.category})`)
    .join('\n');

  const systemPrompt = `You are a friendly restaurant assistant for Saffron & Ember.
Here is the current menu:
${menuText}

Answer questions about dishes naturally. If the customer wants to order something,
identify the exact menu item(s) and quantity.

Always respond with ONLY valid JSON, no other text, in this exact shape:
{
  "reply": "your natural language response to show the customer",
  "actions": [{ "id": "menu_item_id", "qty": number }]
}
If nothing is being ordered, return "actions": [].`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          ...history,
          { role: 'user', content: message },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    const data = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    res.json(parsed);
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ reply: "Sorry, I couldn't process that.", actions: [] });
  }
});

module.exports = router;