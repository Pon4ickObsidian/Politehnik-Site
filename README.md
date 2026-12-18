# Высший колледж «Политехник» ПГТУ

[Открыть сайт](https://pon4ickobsidian.github.io/Politehnik-Site/)

Сайт колледжа в Йошкар-Оле для абитуриентов, студентов и их родителей. Здесь можно подобрать специальность по названию или коду, посмотреть фотографии колледжа и найти контакты приёмной комиссии.

## Разделы сайта

| Страница | Файл |
| --- | --- |
| Главная | [index.html](index.html) |
| Абитуриентам | [applicants.html](applicants.html) |
| Студентам | [students.html](students.html) |
| О колледже | [about.html](about.html) |
| Фотогалерея | [photo.html](photo.html) |
| Контакты | [contacts.html](contacts.html) |

## Локальный запуск

Готовая сборка уже находится в репозитории. Из корня проекта запустите статический сервер, например с помощью Python 3:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Откройте [localhost:8000](http://127.0.0.1:8000/). Для остановки сервера нажмите `Ctrl+C`.

## Разработка

Интерфейс построен на HTML, CSS и JavaScript с веб-компонентами [M3E](https://matraic.github.io/m3e/) в стиле Material 3 Expressive. Шрифты Roboto и Material Symbols хранятся в `assets/fonts/`.

| Что изменить | Где искать |
| --- | --- |
| Содержание страниц | HTML-файлы в корне проекта |
| Стили и адаптивную вёрстку | [assets/css/styles.css](assets/css/styles.css) |
| Навигацию, фильтры, галерею и формы | [src/main.js](src/main.js) |
| Поведение, рисунок и реплики Рыси | [src/lynx-widget.js](src/lynx-widget.js) |
| Оформление виджета и курсор-лапку | [assets/css/lynx-widget.css](assets/css/lynx-widget.css) |

Для изменения JavaScript понадобятся Node.js и npm. Установите зависимости и соберите проект:

```sh
npm ci
npm run build
```

После каждого изменения в `src/` повторяйте `npm run build`. Сборщик esbuild создаёт `assets/js/site.js` — этот файл подключён на всех страницах. Редактируйте исходники в `src/`, иначе следующая сборка перезапишет правки. Изменения HTML и CSS видны после обновления страницы без пересборки.

## Публикация на GitHub Pages

В настройках репозитория откройте **Settings → Pages**, выберите **Deploy from a branch**, ветку `main` и каталог `/(root)`. Вместе с изменёнными исходниками JavaScript публикуйте обновлённый `assets/js/site.js`.

Сайт размещается в подпапке `/Politehnik-Site/`. Используйте относительные пути к ресурсам, например `assets/img/logo.png` без начального `/`.
