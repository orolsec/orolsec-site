// Нативная бессерверная функция без внешних зависимостей (использует встроенный fetch в Node.js 18+)
exports.handler = async (event, context) => {
  // Разрешаем только POST запросы
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    const { name, email, message } = JSON.parse(event.body);

    if (!name || !email || !message) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Missing required fields (name, email, or message)' }),
      };
    }

    // Извлечение секретных токенов и чат-ID из переменных окружения
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    // Диагностика переменных окружения
    if (!botToken || !chatId) {
      return {
        statusCode: 500,
        body: JSON.stringify({ 
          error: 'ENV_CONFIG_ERROR', 
          details: `Variables missing on Netlify. Token defined: ${!!botToken}, Chat ID defined: ${!!chatId}.` 
        }),
      };
    }

    // Форматирование сообщения для отправки в Telegram
    const textMessage = `🛡️ *NEW SECURE ENVELOPE RECEIVED* \n\n` +
                        `👤 *User / Access Code:* ${name}\n` +
                        `📧 *Secure Email:* ${email}\n` +
                        `💬 *Payload Message:* \n"${message}"\n\n` +
                        `⚡ _Origin: OROLSEC Core Platform_`;

    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;

    // Отправка POST-запроса через глобальный нативный fetch (Node 18+) — больше никаких require('node-fetch')!
    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: textMessage,
        parse_mode: 'Markdown',
      }),
    });

    const responseData = await response.json();

    if (response.ok && responseData.ok) {
      return {
        statusCode: 200,
        body: JSON.stringify({ status: 'success', message: 'Transmission successful' }),
      };
    } else {
      return {
        statusCode: 502,
        body: JSON.stringify({ 
          error: 'TELEGRAM_API_ERROR', 
          details: responseData.description || 'Unknown Telegram API error. Check Bot Token or Chat ID validity.' 
        }),
      };
    }

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: 'INTERNAL_SERVER_ERROR', 
        details: error.message 
      }),
    };
  }
};