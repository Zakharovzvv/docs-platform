---
title: Главная
description: Проверочный сайт.
---
{% hero title="Проба" art="/icon.svg" %}
Коротко о главном.

Часто открывают: [Раздел](guide/index.md)
{% /hero %}
{% showcase %}
{% scene title="Шаг" image="/icon.svg" alt="Значок" href="guide/index.md" link="Подробнее" %}Первый шаг{% /scene %}
{% scene title="Ещё шаг" image="/icon.svg" alt="Значок" href="guide/second.md" link="Подробнее" %}Второй шаг{% /scene %}
{% /showcase %}
{% columns %}
{% column title="Роль" href="guide/index.md" %}
- [Вторая](guide/second.md)
{% /column %}
{% /columns %}
{% cards %}
{% card title="Раздел" href="guide/index.md" %}Куда идти дальше{% /card %}
{% /cards %}
