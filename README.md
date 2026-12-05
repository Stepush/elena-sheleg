# Елена Шелег

Статический сайт на Astro 6, TypeScript и CSS. Шрифты Manrope и Cormorant Garamond подключены локально через Fontsource.

## Требования

- Node.js ≥ 22.12
- pnpm 11.25.0

## Запуск

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Команды

| Команда | Назначение |
| --- | --- |
| `pnpm build` | Сборка в `dist/` и регрессионные тесты |
| `pnpm preview` | Локальный просмотр сборки |
| `pnpm check:layout` | Проверки стабильности разметки |
| `pnpm check:ui` | Проверки UI и токенов |
| `pnpm preview:layout` | Просмотр сборки с диагностикой разметки на порту 4323 |

## Структура

- `src/pages/` — страницы и маршруты.
- `src/components/`, `src/layouts/` — компоненты и общая разметка.
- `src/data/` — услуги, контакты и образование.
- `src/styles/` — стили и токены; позиционирование хедера — в `header.css`.
- `src/scripts/` — клиентские эффекты.
- `public/` — изображения, PDF и другие статические файлы.
- `scripts/`, `tests/` — инструменты разработки и регрессионные тесты.
- `patches/` — патч Astro; применяется через `pnpm-workspace.yaml`.

## Публикация

Публикуется содержимое `dist/` после `pnpm build`. При смене домена обновить `site` в `astro.config.mjs` и sitemap в `public/robots.txt`.

Перед запуском заменить демонстрационные `bookingLinks` и заполнить `footerMessengers` и `footerDocuments` в `src/data/site.ts`.
