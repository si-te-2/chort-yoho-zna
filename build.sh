#!/bin/sh
# Збирає src/ в один index.html
set -e; cd "$(dirname "$0")/src"; O=../index.html
{ echo '<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Чорт його зна</title>
<meta name="claude:search" content="Вечіркова гра-вікторина українською для 2–8 гравців на одному екрані. Анімований ведучий Чорт коментує питання, гравці голосують за теми, підкладають одне одному пакості, роблять ставки й борються за подіум. Неонове ТВ-шоу з вишивкою, хатами й місяцем; є боти, онлайн-кімнати за кодом, режим передачі екрана та гра на клавіатурі.">
<meta name="description" content="Вечіркова гра-вікторина українською з Чортом-ведучим: 2–8 гравців, боти, пакості та Судний день.">
<meta property="og:title" content="Чорт його зна">
<meta property="og:description" content="Вечіркова гра-вікторина українською: 2–8 гравців, боти, пакості та Судний день.">
<meta property="og:type" content="website">
<meta name="theme-color" content="#3f050c">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='\''http://www.w3.org/2000/svg'\'' viewBox='\''0 0 100 100'\''%3E%3Cpath d='\''M28 34C10 26 10 10 18 2c4 14 14 18 22 20zM72 34c18-8 18-24 10-32-4 14-14 18-22 20z'\'' fill='\''%23ffd700'\''/%3E%3Ccircle cx='\''50'\'' cy='\''58'\'' r='\''36'\'' fill='\''%23e0245e'\''/%3E%3Ccircle cx='\''37'\'' cy='\''52'\'' r='\''9'\'' fill='\''%23fff'\''/%3E%3Ccircle cx='\''63'\'' cy='\''52'\'' r='\''9'\'' fill='\''%23fff'\''/%3E%3Ccircle cx='\''38'\'' cy='\''53'\'' r='\''4'\''/%3E%3Ccircle cx='\''62'\'' cy='\''53'\'' r='\''4'\''/%3E%3Cpath d='\''M32 72q18 16 36 0'\'' stroke='\''%231a0c26'\'' stroke-width='\''6'\'' fill='\''none'\'' stroke-linecap='\''round'\''/%3E%3C/svg%3E">
<style>'; cat fonts.css style.css look.css motion.css; echo '</style>
</head>
<body>'; cat body.html; echo '<script>
"use strict";
{'; cat questions.js art.js gear.js gearart.js avart.js more.js lines.js sharp.js satire.js fresh.js soft.js wild.js levels.js deep.js extra.js teams.js audio.js stage.js g3.js host.js net.js game.js motion.js extras.js rounds.js cloud.js history.js homeart.js house.js inv.js market.js week.js profile.js room.js; echo '}
</script>
</body>
</html>'; } > $O; python3 ../tools/csp.py $O; wc -c $O
