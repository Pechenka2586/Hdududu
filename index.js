const path = require('path');
const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const storage = require('./storage');

// Заполни токен от @BotFather и публичную HTTPS-ссылку на свой сайт (Mini App)
const BOT_TOKEN = process.env.BOT_TOKEN || 'ВСТАВЬ_СЮДА_ТОКЕН_ОТ_BOTFATHER';
const WEB_APP_URL = process.env.WEB_APP_URL || 'https://твой-домен.ru';
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Получить актуальное состояние журнала
app.get('/api/state', (req, res) => {
  res.json({
    ok: true,
    state: storage.getPublicState(),
    serverTime: Date.now()
  });
});

// Проверка входа старосты или разработчика
app.post('/api/auth', (req, res) => {
  const { password, devCode } = req.body || {};
  const result = storage.verifyAuth(password, devCode);
  if (!result.ok) {
    return res.status(403).json(result);
  }
  res.json(result);
});

// Сохранение отметок, настроек пар или смена пароля
app.post('/api/state', (req, res) => {
  const { state, authPassword, devCode, newPassword } = req.body || {};
  if (!state) {
    return res.status(400).json({ ok: false, error: 'missing_state' });
  }
  const result = storage.updateState(state, authPassword, devCode, newPassword);
  if (!result.ok) {
    return res.status(403).json(result);
  }
  res.json(result);
});

// Просмотр текущего пароля старосты по коду разработчика
app.post('/api/dev/password', (req, res) => {
  const { devCode } = req.body || {};
  const result = storage.getStarostaPassword(devCode);
  if (!result.ok) {
    return res.status(403).json(result);
  }
  res.json(result);
});

app.listen(PORT, () => {
  console.log('[Server] Mini App и API запущены на порту ' + PORT);
});

// Запуск Telegram-бота
if (BOT_TOKEN && BOT_TOKEN !== 'ВСТАВЬ_СЮДА_ТОКЕН_ОТ_BOTFATHER') {
  const bot = new TelegramBot(BOT_TOKEN, { polling: true });

  // Устанавливаем синюю кнопку меню Mini App рядом с полем ввода
  if (WEB_APP_URL.startsWith('https://')) {
    bot.setChatMenuButton({
      menu_button: {
        type: 'web_app',
        text: 'Дежурства',
        web_app: { url: WEB_APP_URL }
      }
    }).catch((err) => {
      console.warn('[Bot] Не удалось установить Menu Button:', err.message);
    });
  }

  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    const summary = storage.getTodayDutySummary();

    const keyboard = WEB_APP_URL.startsWith('https://')
      ? {
          inline_keyboard: [
            [{ text: '📋 Открыть график дежурств', web_app: { url: WEB_APP_URL } }]
          ]
        }
      : undefined;

    bot.sendMessage(
      chatId,
      '👋 Привет! Это журнал дежурств группы *МКД-83.26*.\n\n' +
      summary +
      '\n\nНажми кнопку ниже, чтобы посмотреть очередь на неделю, статистику за месяц или отметить уборку (для старосты).',
      {
        parse_mode: 'Markdown',
        reply_markup: keyboard
      }
    );
  });

  bot.onText(/\/today/, (msg) => {
    const chatId = msg.chat.id;
    const summary = storage.getTodayDutySummary();
    const keyboard = WEB_APP_URL.startsWith('https://')
      ? {
          inline_keyboard: [
            [{ text: '📋 Открыть мини-приложение', web_app: { url: WEB_APP_URL } }]
          ]
        }
      : undefined;

    bot.sendMessage(chatId, summary, { reply_markup: keyboard });
  });

  bot.on('polling_error', (err) => {
    console.error('[Bot Polling Error]', err.message);
  });

  console.log('[Bot] Telegram-бот успешно запущен');
} else {
  console.warn('[Bot] BOT_TOKEN не указан — запущен только веб-сервер Mini App');
}
