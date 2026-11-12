# Елена Шелег

Статический сайт на Astro с локальными шрифтами Manrope и Cormorant Garamond. Основные разделы: главная, об авторе, услуги, результаты, материалы. Дополнительно: блоки записи с иконками соцсетей, информация и три статьи.

## Запуск

Node.js 22.12+ и pnpm.

```sh
pnpm install
pnpm dev
pnpm build
pnpm preview
```

Готовые статические файлы находятся в `dist/`. Их можно разместить на любом статическом хостинге. Настройте `site` в `astro.config.mjs` при смене домена.

## Контент

- Цены, услуги и контакты: `src/data/site.ts`.
- Страницы: `src/pages/`.
- Статьи: `src/pages/resources/[slug].astro`.
- Общая разметка: `src/layouts/Layout.astro`.
- Оформление и адаптивность: `src/styles/global.css`.

## Перед открытой публикацией

- Подтвердить сроки и последовательность работы по программе за 290 BYN. Сейчас указано согласование графика до начала работы.
- Добавить реальный портрет Елены, подтверждённые дипломы и отзывы. Чужие материалы из исходного документа не использованы.
- Получить финальные гайды для скачивания. Вместо неготовых PDF опубликованы три короткие статьи о подготовке и организации питания.
- Согласовать провайдера оплаты и условия отмены/возврата. Сейчас онлайн-оплата отсутствует, запись ведёт напрямую в мессенджеры.
- Проверить реквизиты и согласовать необходимые юридические документы для выбранной схемы работы.

Блоки записи содержат прямые ссылки с иконками Telegram, Viber, WhatsApp и Instagram. Временные ссылки находятся в `bookingLinks` в `src/data/site.ts`. Серверного сбора данных и аналитики нет. Никакие сообщения автоматически не отправляются.

## Изображение

`public/images/pomegranate.webp` — сгенерированный built-in imagegen предметный натюрморт. Оригинал: `public/images/pomegranate.png`.

Промпт: Luxury editorial food photography, wide website hero; deep oxblood burgundy studio background #48151e, pomegranate on the right half, glistening ruby arils, dark green branch, scattered seeds, dark red sculptural stone plinth; cinematic side sunlight and botanical shadows; left half quiet dark wine negative space; photorealistic rich chiaroscuro; no text, logos, borders or UI; no beige.
