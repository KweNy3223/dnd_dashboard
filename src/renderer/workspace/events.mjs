export const categories=[
  ['В пути','Travel',[
    ['Река смыла мост. На другом берегу кто-то натягивает верёвку.','A flood swept the bridge away. Someone across the river is stringing a rope.'],
    ['Встречный караван везёт ящики с гербом одного из героев.','A passing caravan carries crates bearing a hero’s crest.'],
    ['На развилке два указателя поменяли местами. У одного столба свежие следы.','Two signposts have been swapped. Fresh tracks lead away from one.'],
    ['Заблудившийся почтальон предлагает плату за проводника до заката.','A lost courier offers to pay for a guide before dusk.']]],
  ['Ночью','Night',[
    ['На краю лагеря появилась вторая копия одной из палаток.','A duplicate tent stands at the edge of camp.'],
    ['Часовой слышит, как в темноте называют его детское прозвище.','Someone in the dark calls the sentry by a childhood nickname.'],
    ['К костру выходит олень с ключом на шее.','A stag with a key around its neck approaches the fire.'],
    ['На рассвете вся обувь стоит носками на север.','At dawn every shoe points north.']]],
  ['Городские слухи','City rumors',[
    ['У старой ратуши покупают воспоминания за настоящие монеты.','Someone outside the old town hall pays real coins for memories.'],
    ['Пекарь каждую ночь носит хлеб в замурованный дом.','Every night the baker delivers bread to a bricked-up house.'],
    ['Портреты в галерее меняются местами перед исчезновениями горожан.','Gallery portraits trade places before townsfolk vanish.'],
    ['Гильдия ищет свидетеля сделки, которая состоится только завтра.','The guild seeks a witness to a deal scheduled for tomorrow.']]],
  ['Провал проверки','Failed check',[
    ['Задача выполнена, но на месте осталась узнаваемая улика.','The task succeeds but leaves a distinctive clue.'],
    ['Потерян час. Соперник успел сделать следующий ход.','An hour is lost. A rival makes their next move.'],
    ['Помощь приходит от того, кто потребует услугу взамен.','Help arrives from someone who will call in a favor.'],
    ['Выберите одно — сохранить снаряжение или не выдать своё присутствие.','Choose between keeping your equipment and staying unnoticed.']]],
  ['Погода','Weather',[
    ['Утренний туман скрывает всё дальше двадцати шагов. К полудню прояснится.','Morning fog hides everything beyond twenty paces. It clears by noon.'],
    ['Жаркий ветер гонит пыль. За холмом собирается гроза.','A hot wind stirs dust. Thunderheads gather beyond the hill.'],
    ['После ливня тропу развезло, зато следы видны отчётливо.','Rain turns the path to mud and leaves tracks easy to read.'],
    ['Ясная морозная ночь. Лужи покрылись тонким льдом.','A clear frosty night leaves a skin of ice on the puddles.']]],
  ['Магические аномалии','Magic anomalies',[
    ['Тени на минуту опережают движения хозяев.','Shadows move a minute ahead of their owners.'],
    ['В круге грибов любое имя звучит голосом его владельца.','Inside the fairy ring each name sounds in its owner’s voice.'],
    ['Дождь под аркой падает вверх, унося мелкие предметы.','Rain under the arch falls upward, carrying small objects.'],
    ['Зеркала показывают комнату такой, какой она была год назад.','Mirrors show the room as it looked a year ago.']]],
  ['Находки','Finds',[
    ['Карта ближайших колодцев с одной зачёркнутой деревней.','A map of local wells with one village crossed out.'],
    ['Латунная пуговица, тёплая даже на морозе.','A brass button that stays warm even in the cold.'],
    ['Кошель с семью монетами из семи разных эпох.','A purse with seven coins from seven different eras.'],
    ['Сложенная записка с точным описанием нынешнего лагеря.','A folded note describing this exact campsite.']]]
];
export function rollTable(rows,random=Math.random){
  const index=Math.floor(random()*rows.length);
  return {number:index+1,text:rows[index]};
}
