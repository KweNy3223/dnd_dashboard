import {
  ENCOUNTER_TYPES_EN,
  BIOMES_EN,
  DIFFICULTY_LABELS_EN,
  HAZARDS_EN,
  TRAVEL_EVENTS_EN,
  MONSTERS_EN,
  TACTICAL_COMPLICATIONS_EN,
  ENEMY_TACTICS_EN
} from './encounterDataEn.js';

// База данных для Генератора энкаунтеров, боевых столкновений и непредвиденных ситуаций D&D 5e

export const ENCOUNTER_TYPES = [
  { id: 'any', label: '🎲 Любой энкаунтер', label_en: '🎲 Any Encounter' },
  { id: 'combat', label: '⚔️ Боевая стычка', label_en: '⚔️ Combat Ambush' },
  { id: 'hazard', label: '⛰️ Природное бедствие / Опасность', label_en: '⛰️ Environmental Hazard' },
  { id: 'event', label: '🧭 Дорожное происшествие / Встреча', label_en: '🧭 Travel Event / Encounter' }
];

export const BIOMES = [
  { id: 'any', label: 'Любая местность', label_en: 'Any environment' },
  { id: 'mountain', label: 'Горы и перевалы', label_en: 'Mountains & High Passes' },
  { id: 'forest', label: 'Дремучий лес', label_en: 'Deep Forest & Woods' },
  { id: 'dungeon', label: 'Подземелье и катакомбы', label_en: 'Dungeons & Catacombs' },
  { id: 'swamp', label: 'Гиблое болото', label_en: 'Fetid Swamps & Bogs' },
  { id: 'urban', label: 'Город и подворотни', label_en: 'City Alleys & Slums' },
  { id: 'ruins', label: 'Древние руины', label_en: 'Ancient Ruins' }
];

// 1. ПРИРОДНЫЕ ОПАСНОСТИ И КАТАСТРОФЫ (Hazards)
export const HAZARDS_BY_BIOME = {
  mountain: [
    {
      title: 'Камнепад на узком карнизе',
      hazardLevel: 'Опасная угроза',
      dc: 13,
      trigger: 'Сорвавшийся из-под копыт козла камень или эхо крика запускает цепную реакцию осыпания скалы.',
      description: 'С верхнего уступа с оглушительным скрежетом срывается град острых камней и многотонный валун, летящий прямо на тропу.',
      checks: [
        { skill: 'Внимательность (Мудрость) Сл 13', effect: 'Успех даёт преимущество на следующий спасбросок Ловкости (отряд вовремя заметил летящие обломки).' },
        { skill: 'Спасбросок Ловкости Сл 14', effect: 'При успехе — урон уменьшается наполовину. При провале — 3d8 дробящего урона, и персонаж прижат к скале обломком.' },
        { skill: 'Атлетика (Сила) Сл 13', effect: 'Вытащить сбитого с ног товарища из-под завала или удержать соскальзывающую в пропасть повозку.' }
      ],
      consequences: 'Тропа оказывается завалена глыбами. Отряду придётся потратить 2 часа на разбор завала или искать опасный обходной маршрут.',
      countermeasures: 'Заклинания «Падение пёрышком», каменные щиты, закрепление альпинистских верёвок крюками-кошками.'
    },
    {
      title: 'Внезапный оползень на влажном склоне',
      hazardLevel: 'Серьёзная угроза',
      dc: 14,
      trigger: 'Размокшая после недавнего дождя глина срывается вниз огромным пластом вместе с камнями и кустарником.',
      description: 'Земля под сапогами резко вздрагивает и буквально «уплывает» вниз по крутому склону, увлекая героев в грязевой поток.',
      checks: [
        { skill: 'Спасбросок Силы / Ловкости Сл 14', effect: 'Удержаться на ногах и уцепиться за обнажившийся корень. При провале — падение на 40 футов вниз (4d6 урона) и состояние «Сбитый с ног» в грязи.' },
        { skill: 'Выживание (Мудрость) Сл 12', effect: 'Быстро определить безопасный скальный островок посреди оползня.' }
      ],
      consequences: 'Потеря части вьючного груза или повреждение колесницы/повозки; грязь забивает доспехи (помеха на проверки Скрытности до чистки).',
      countermeasures: 'Связывание отряда одной страхующей верёвкой, использование магии левитации или телепортации.'
    },
    {
      title: 'Обрушение ветхого канатного моста',
      hazardLevel: 'Смертоносная угроза',
      dc: 15,
      trigger: 'Порыв штормового ветра или вес бронированного бойца обрывает одну из истлевших несущих пеньковых верёвок.',
      description: 'Раздаётся резкий щелчок лопнувшего каната. Мост над стометровым ущельем с креном заваливается набок, доски выпадают в бездну.',
      checks: [
        { skill: 'Спасбросок Ловкости Сл 15', effect: 'Успеть схватиться за уцелевший стальной леер. При провале — персонаж срывается вниз над пропастью.' },
        { skill: 'Атлетика (Сила) Сл 14', effect: 'Подтянуться обратно на канатный трос или вытянуть повисшего над бездной спутника.' }
      ],
      consequences: 'Мост окончательно разрушен. Переправа на ту сторону теперь требует спуска на дно каньона либо магических полетов.',
      countermeasures: 'Использование шёлковых страховок, заклинание «Прыжок», «Падение перышком» или метание верёвки с «кошкой».'
    }
  ],
  forest: [
    {
      title: 'Бурелом и падающие вековые сосны',
      hazardLevel: 'Опасная угроза',
      dc: 13,
      trigger: 'Ураганный шквал ветра или подземное шевеление корней ломает сухостой.',
      description: 'С пушечным треском массивный ствол двухсотлетнего дуба переламывается пополам и падает прямо поперек дороги отряда.',
      checks: [
        { skill: 'Внимательность Сл 12', effect: 'Услышать предсмертный треск дерева за секунду до падения.' },
        { skill: 'Спасбросок Ловкости Сл 13', effect: 'Отскочить в подлесок. При провале — 3d6 дробящего урона, и персонаж оказывается придавлен ветвями.' }
      ],
      consequences: 'Дорога перекрыта упавшим стволом; расчистка топорами займет около часа или привлечет лесных хищников.',
      countermeasures: 'Распиливание или поджигание ствола, либо поиск тропы в обход.'
    },
    {
      title: 'Карстовый провал под моховым покровом',
      hazardLevel: 'Умеренная угроза',
      dc: 12,
      trigger: 'Иллюзорно ровная лесная поляна на самом деле представляет собой тонкую дерновую корку над глубокой промоиной.',
      description: 'Зелёный мох лопается, как ткань, и почва под ведущим следопытом обрушивается в тёмную подземную карстовую яму глубиной 25 футов.',
      checks: [
        { skill: 'Внимательность (Мудрость) Сл 14', effect: 'Заметить необычную податливость дёрна до наступления.' },
        { skill: 'Спасбросок Ловкости Сл 13', effect: 'Отпрыгнуть назад на твёрдый грунт. При провале — падение в яму (2d6 урона падения).' }
      ],
      consequences: 'На дне ямы лежат острые известняковые камни или останки диких животных.',
      countermeasures: 'Простукивание дороги посохом перед собой, верёвочные трапы.'
    }
  ],
  dungeon: [
    {
      title: 'Обвал свода в заброшенной галерее',
      hazardLevel: 'Серьёзная угроза',
      dc: 14,
      trigger: 'Громкий звук, заклинание с громовым уроном или разрушение замкового камня арки.',
      description: 'Потолок штольни осыпается целым градом каменных блоков. Проход за спинами героев наглухо блокируется тоннами гранита.',
      checks: [
        { skill: 'Спасбросок Ловкости Сл 14', effect: 'Успеть выскочить в смежный зал. При провале — 4d6 урона камнями и состояние «Оглушен» на 1 раунд.' },
        { skill: 'Атлетика (Сила) Сл 15', effect: 'Подпереть падающую распорку, давая союзникам секунду проскочить.' }
      ],
      consequences: 'Путь назад отрезан; пыль застилает воздух на 10 минут (слабая видимость, кашель).',
      countermeasures: 'Заклинания каменной стены, магия телепортации, использование прочных дубовых распорок.'
    },
    {
      title: 'Прорыв подземного водяного кармана',
      hazardLevel: 'Опасная угроза',
      dc: 13,
      trigger: 'Удар кирки или трещина в стене выпускает тонны скопившейся в затопленном ярусе ледяной воды.',
      description: 'Стена внезапно выгибается и лопается: мощный водяной вал сбивает героев с ног и стремительно несет по наклонному коридору.',
      checks: [
        { skill: 'Спасбросок Силы Сл 13', effect: 'Удержаться за каменный выступ или стену. При провале — существо сносит на 30 футов с ударом о камни (2d6 дробящего урона).' },
        { skill: 'Атлетика (Плавание) Сл 12', effect: 'Не наглотаться воды и вынырнуть в воздушный карман.' }
      ],
      consequences: 'Факелы и трутницы намокают; часть сухих рационов испорчена.',
      countermeasures: 'Магия дыхания под водой, создание барьера, масляные герметичные сумки.'
    }
  ],
  swamp: [
    {
      title: 'Зыбучие грязевые пески (Трясина)',
      hazardLevel: 'Коварная угроза',
      dc: 13,
      trigger: 'Неосторожный шаг в илистый омут, маскирующийся под мелкую лужу с ряской.',
      description: 'Тёмная тина моментально смыкается вокруг пояса впереди идущего героя и с чавкающим звуком затягивает его всё глубже.',
      checks: [
        { skill: 'Внимательность / Выживание Сл 13', effect: 'Заметить предательское колыхание ряски без волн.' },
        { skill: 'Спасбросок Силы Сл 13', effect: 'Каждый раунд: выбраться самостоятельно на 5 футов ближе к кочке. При панических движениях существо погружается быстрее.' },
        { skill: 'Ловкость (Акробатика) Сл 12', effect: 'Бросить спутнику верёвку или ветвь и вытянуть его без падения в трясину.' }
      ],
      consequences: 'Погружение с головой грозит удушьем через количество раундов, равное модификатору Телосложения (минимум 1).',
      countermeasures: 'Левитация, шесты для проверки глубины, широкие снегоступы/гати.'
    }
  ],
  urban: [
    {
      title: 'Обрушение строительных лесов доходного дома',
      hazardLevel: 'Умеренная угроза',
      dc: 12,
      trigger: 'Перегруженная кирпичами люлька рабочих обрывает хлипкие деревянные леса прямо над головами прохожих.',
      description: 'Грохот ломающихся досок и истошные крики каменщиков: огромная конструкция лесов с кирпичами кренится на мостовую.',
      checks: [
        { skill: 'Спасбросок Ловкости Сл 12', effect: 'Успеть нырнуть в дверной проём лавки или закрыться щитом. При провале — 2d8 урона падающими кирпичами.' },
        { skill: 'Проницательность / Внимательность Сл 12', effect: 'Заметить падающий трос на секунду раньше толпы.' }
      ],
      consequences: 'Паника в квартале, прибегает городская стража, подозревая диверсию.',
      countermeasures: 'Заклинание «Щит», укрытие под каменным навесом.'
    }
  ],
  ruins: [
    {
      title: 'Эффект домино древней колоннады',
      hazardLevel: 'Опасная угроза',
      dc: 14,
      trigger: 'Смещение фундамента или касание разрушающегося пилона храма.',
      description: 'Двадцатифутовая мраморная колонна раскалывается и падает на соседнюю, запуская разрушительную цепную реакцию камнепада.',
      checks: [
        { skill: 'Спасбросок Ловкости Сл 14', effect: 'Увернуться от рушащихся капителей. При успехе — существо невредимо. При провале — 4d6 дробящего урона и прижатие к земле.' },
        { skill: 'Магия / История Сл 12', effect: 'Мгновенно распознать устойчивую несущую арку и спрятаться под ней.' }
      ],
      consequences: 'Облако пыли скрывает обзор на 5 минут; звук обвала разносится по руинам на версту, привлекая монстров.',
      countermeasures: 'Магия защитного купола, быстрый бег под арки.'
    }
  ]
};

// 2. ДОРОЖНЫЕ ПРОИСШЕСТВИЯ И ВСТРЕЧИ (Events)
export const TRAVEL_EVENTS_BY_BIOME = {
  mountain: [
    {
      title: 'Раненый королевский гонец',
      vibe: 'Драматическая встреча',
      description: 'У подножия перевала герои находят обессиленного гонца со сбитым конем. У него стрела в плече и опечатанное сургучом донесение.',
      dilemma: 'Гонец умоляет оказать первую помощь и передать письмо гарнизону крепости: за ним по пятам идут наёмники тайной гильдии.',
      reward: '25 ЗМ, жетон доверия гарнизона и предупреждение о засаде на перевале.'
    },
    {
      title: 'Одинокий монах у святилища ветров',
      vibe: 'Мистическое событие',
      description: 'На продуваемом ветрами гребне сидит старый отшельник, медитирующий перед каменным сложенным гурием.',
      dilemma: 'Если герои принесут скромное подношение (еду, воду или монетку) и проявят уважение к духам гор, монах откроет тайную тропу.',
      reward: 'Благословение Гор: отряд совершает проверки Выживания на переходах с преимуществом следующие 2 дня.'
    }
  ],
  forest: [
    {
      title: 'Сломанная повозка алхимика',
      vibe: 'Комичное / Полезное событие',
      description: 'На обочине тракта стоит покосившийся фургон, из щелей которого валит едкий сиреневый дым. Перепуганный алхимик судорожно тушит колбы.',
      dilemma: 'Если отряд поможет починить колесо (проверка Ремесла или Силы Сл 12), торговец предложит скидку на зелья и пару редких ингредиентов.',
      reward: 'Зелье лечения со скидкой 50% и флакон флуоресцентной пыльцы.'
    },
    {
      title: 'Заблудившаяся девочка с подозрительной игрушкой',
      vibe: 'Таинственная зацепка',
      description: 'В чащобе сидит одинокий ребёнок с тряпичной куклой. Кукла шепчет обрывки заклинаний на древнем наречии.',
      dilemma: 'Вывести ли ребёнка на тракт к родителям или выяснить, почему лесные волки не трогают эту поляну?',
      reward: 'Сюжетная зацепка к местному логову ведьмы.'
    }
  ],
  dungeon: [
    {
      title: 'Пленённый гоблин-картограф',
      vibe: 'Неожиданный союзник',
      description: 'В чугунной клетке сидит избитый гоблин в очках из толстого стекла, прижимающий к груди кусок выделанной кожи.',
      dilemma: 'Гоблина заперли сородичи за отказ делиться картой тайников. Он готов указать тайный ход в обход ловушек босса за свободу.',
      reward: 'Набросок карты смежных комнат со значком ловушки.'
    }
  ],
  swamp: [
    {
      title: 'Блуждающий огненный дух над затонувшей лодкой',
      vibe: 'Жутковатая находка',
      description: 'Над корягами медленно танцует бледно-синий огонёк, зависая над полусгнившей лодкой с торчащим из воды сундуком.',
      dilemma: 'Огонёк не агрессивен, но при приближении зовёт за собой вглубь топи, проверяя храбрость и намерения героев.',
      reward: 'Старинный кованый кинжал и серебряный гребень (30 зм).'
    }
  ],
  urban: [
    {
      title: 'Уличная погоня за карманником',
      vibe: 'Динамичный эпизод',
      description: 'Мимо героев со всех ног несётся юный воришка с мешком, а следом пыхтит грузный трактирщик с тесаком в руке.',
      dilemma: 'Перехватить ли вора, помочь ему скрыться в переулке или потребовать долю?',
      reward: 'Благодарность трактирщика (бесплатная выпивка на неделю) либо информация от воровской гильдии.'
    }
  ],
  ruins: [
    {
      title: 'Древний астрономический монумент',
      vibe: 'Интеллектуальная загадка',
      description: 'Среди развалин стоит трёхгранная каменная призма с полированными зеркалами из обсидиана, направленными на звёзды.',
      dilemma: 'Поворот зеркал под нужным углом (проверка Магии / Истории Сл 13) проецирует на землю световую карту созвездий.',
      reward: 'Каждый участник получает вдохновение (Inspiration) от соприкосновения с древним знанием.'
    }
  ]
};

// 3. БОЕВЫЕ МОНСТРЫ (Combat)
const FOREST_GOBLIN = { name: 'Гоблин-лучник', cr: '1/4', xp: 50, ac: 15, hp: 7, role: 'Застрельщик' };

export const MONSTERS_BY_BIOME = {
  mountain: [
    { name: 'Огр-камнеметатель', cr: '2', xp: 450, ac: 11, hp: 59, role: 'Дальнобойный гигант' },
    { name: 'Гарпия', cr: '1', xp: 200, ac: 11, hp: 38, role: 'Летун-очарователь' },
    { name: 'Мантикора', cr: '3', xp: 700, ac: 14, hp: 68, role: 'Шипохвостый ужас' },
    { name: 'Горный великан (Хилл джайент)', cr: '5', xp: 1800, ac: 13, hp: 105, role: 'Крушитель' }
  ],
  forest: [
    FOREST_GOBLIN,
    { name: 'Волк', cr: '1/4', xp: 50, ac: 13, hp: 11, role: 'Стайный зверь' },
    { name: 'Лютый волк', cr: '1', xp: 200, ac: 14, hp: 37, role: 'Вожак стаи' },
    { name: 'Медвежатник (Багбир)', cr: '1', xp: 200, ac: 16, hp: 27, role: 'Громила' },
    { name: 'Лесной тролль', cr: '5', xp: 1800, ac: 15, hp: 84, role: 'Опасный регенератор' }
  ],
  dungeon: [
    { name: 'Скелет-воин', cr: '1/4', xp: 50, ac: 13, hp: 13, role: 'Миньон' },
    { name: 'Зомби', cr: '1/4', xp: 50, ac: 8, hp: 22, role: 'Живой щит' },
    { name: 'Вурдалак (Гуль)', cr: '1', xp: 200, ac: 12, hp: 22, role: 'Парализатор' },
    { name: 'Культист-фанатик', cr: '2', xp: 450, ac: 13, hp: 33, role: 'Заклинатель' },
    { name: 'Минотавр-страж', cr: '3', xp: 700, ac: 14, hp: 76, role: 'Элитный громила' }
  ],
  swamp: [
    { name: 'Булливуг-копейщик', cr: '1/4', xp: 50, ac: 15, hp: 11, role: 'Земноводный пехотинец' },
    { name: 'Гигантская ядовитая змея', cr: '1/4', xp: 50, ac: 14, hp: 11, role: 'Скрытный охотник' },
    { name: 'Болотная карга', cr: '3', xp: 700, ac: 17, hp: 82, role: 'Колдунья иллюзий' },
    { name: 'Трупный червь', cr: '2', xp: 450, ac: 13, hp: 51, role: 'Парализующий хищник' }
  ],
  urban: [
    { name: 'Головорез банды', cr: '1/2', xp: 100, ac: 12, hp: 32, role: 'Зачинщик' },
    { name: 'Бандит-налётчик', cr: '1/8', xp: 25, ac: 12, hp: 11, role: 'Шестёрка' },
    { name: 'Шпион гильдии', cr: '1', xp: 200, ac: 12, hp: 27, role: 'Диверсант' },
    { name: 'Орк-гладиатор', cr: '2', xp: 450, ac: 16, hp: 58, role: 'Тяжелый боец' }
  ],
  ruins: [
    { name: 'Анимированный доспех', cr: '1', xp: 200, ac: 18, hp: 33, role: 'Стальной страж' },
    { name: 'Горгулья', cr: '2', xp: 450, ac: 15, hp: 52, role: 'Каменная засада' },
    { name: 'Призрак (Спектр)', cr: '1', xp: 200, ac: 12, hp: 22, role: 'Бесплотный пожиратель' }
  ]
};

const GOBLIN_SIEGE = {
  title_ru: 'Гоблины и осадная катапульта',
  title_en: 'Goblins and a Siege Catapult',
  complication_ru: 'На лесной поляне у дороги стоит осадная катапульта. Телеги и ящики вокруг неё служат укрытием.',
  complication_en: 'A siege catapult stands in a woodland clearing beside the road. Carts and crates around it provide cover.',
  tactics_ru: 'Трое гоблинов-лучников держатся у катапульты. Если герои обходят поляну, гоблины отходят к деревьям.',
  tactics_en: 'Three goblin archers stay near the catapult. If the party circles the clearing, the goblins fall back to the trees.'
};

export const XP_THRESHOLDS = {
  1:  { easy: 25,   medium: 50,   hard: 75,   deadly: 100 },
  2:  { easy: 50,   medium: 100,  hard: 150,  deadly: 200 },
  3:  { easy: 75,   medium: 150,  hard: 225,  deadly: 400 },
  4:  { easy: 125,  medium: 250,  hard: 375,  deadly: 500 },
  5:  { easy: 250,  medium: 500,  hard: 750,  deadly: 1100 },
  6:  { easy: 300,  medium: 600,  hard: 900,  deadly: 1400 },
  7:  { easy: 350,  medium: 750,  hard: 1100, deadly: 1700 },
  8:  { easy: 450,  medium: 900,  hard: 1400, deadly: 2100 },
  9:  { easy: 550,  medium: 1100, hard: 1600, deadly: 2400 },
  10: { easy: 600,  medium: 1200, hard: 1900, deadly: 2800 },
  11: { easy: 800,  medium: 1600, hard: 2400, deadly: 3600 },
  12: { easy: 1000, medium: 2000, hard: 3000, deadly: 4500 },
  13: { easy: 1100, medium: 2200, hard: 3400, deadly: 5100 },
  14: { easy: 1250, medium: 2500, hard: 3800, deadly: 5700 },
  15: { easy: 1400, medium: 2800, hard: 4300, deadly: 6400 },
  16: { easy: 1600, medium: 3200, hard: 4800, deadly: 7200 },
  17: { easy: 2000, medium: 3900, hard: 5900, deadly: 8800 },
  18: { easy: 2100, medium: 4200, hard: 6300, deadly: 9500 },
  19: { easy: 2400, medium: 4900, hard: 7300, deadly: 10900 },
  20: { easy: 2800, medium: 5700, hard: 8500, deadly: 12700 }
};

export const TACTICAL_COMPLICATIONS = [
  'Густой туман или дым: все существа далее 15 футов считаются сильно замаскированными (помеха на атаки).',
  'Неустойчивая опора (зыбучий песок, скользкие камни): при быстром беге проверка Ловкости Сл 12 или падение плашмя.',
  'Узкое дефиле / подвесной мост: одновременно в ряд могут сражаться не более 2 бойцов с каждой стороны.',
  'Ядовитые испарения / пыльца: в начале каждого раунда спасбросок Телосложения Сл 11 против отравления.',
  'Падающие обломки / камнепад: на счет инициативы 20 случайный сектор арены осыпается щебнем (2d6 дробящего урона, Сл 13 Ловкости).'
];

export const ENEMY_TACTICS = [
  'Атакуют из внезапной засады, фокусируя огонь стрелков на магах и лекарях отряда.',
  'Используют окружение: заманивают игроков на узкий мост или под обвал.',
  'Трусливы: если их лидер падает или погибает половина стаи, бросаются в бегство.',
  'Фанатичны до конца: дерутся насмерть, пытаясь утащить за собой хотя бы одного врага.'
];

export function calculateEncounterDifficulty(partySize, partyLevel, monsters, isEn = false) {
  const levelData = XP_THRESHOLDS[Math.min(20, Math.max(1, partyLevel))] || XP_THRESHOLDS[1];
  const partyThresholds = {
    easy: levelData.easy * partySize,
    medium: levelData.medium * partySize,
    hard: levelData.hard * partySize,
    deadly: levelData.deadly * partySize
  };

  const rawXP = monsters.reduce((sum, m) => sum + (m.xp * m.count), 0);
  const totalMonsters = monsters.reduce((sum, m) => sum + m.count, 0);

  let multiplier = 1;
  if (totalMonsters === 2) multiplier = 1.5;
  else if (totalMonsters >= 3 && totalMonsters <= 6) multiplier = 2;
  else if (totalMonsters >= 7 && totalMonsters <= 10) multiplier = 2.5;
  else if (totalMonsters >= 11 && totalMonsters <= 14) multiplier = 3;
  else if (totalMonsters >= 15) multiplier = 4;

  const adjustedXP = Math.round(rawXP * multiplier);

  let difficultyRu = 'Легко';
  let difficultyEn = 'Easy';
  let badgeColor = '#22c55e';
  if (adjustedXP >= partyThresholds.deadly) {
    difficultyRu = 'Смертельно';
    difficultyEn = 'Deadly';
    badgeColor = '#ef4444';
  } else if (adjustedXP >= partyThresholds.hard) {
    difficultyRu = 'Опасно';
    difficultyEn = 'Hard';
    badgeColor = '#f97316';
  } else if (adjustedXP >= partyThresholds.medium) {
    difficultyRu = 'Средне';
    difficultyEn = 'Medium';
    badgeColor = '#eab308';
  }

  return { 
    rawXP, 
    adjustedXP, 
    difficulty: isEn ? difficultyEn : difficultyRu,
    difficulty_ru: difficultyRu,
    difficulty_en: difficultyEn,
    badgeColor, 
    partyThresholds 
  };
}

export function generateRandomEncounter(type = 'any', biome = 'any', partySize = 4, partyLevel = 3, options = {}) {
  const isEn = options.language === 'en';

  // Выбираем тип
  let chosenType = type;
  if (chosenType === 'any') {
    const types = ['combat', 'hazard', 'event'];
    chosenType = types[Math.floor(Math.random() * types.length)];
  }

  // Выбираем биом
  let chosenBiome = biome;
  if (chosenBiome === 'any') {
    const biomeList = ['mountain', 'forest', 'dungeon', 'swamp', 'urban', 'ruins'];
    chosenBiome = biomeList[Math.floor(Math.random() * biomeList.length)];
  }

  const biomeObj = BIOMES.find(b => b.id === chosenBiome);
  const biomeLabelRu = biomeObj ? biomeObj.label : 'Дикая местность';
  const biomeLabelEn = BIOMES_EN[chosenBiome] || (biomeObj?.label_en || biomeLabelRu);

  // 1. ПРИРОДНОЕ БЕДСТВИЕ / ОПАСНОСТЬ (Hazard)
  if (chosenType === 'hazard') {
    const listRu = HAZARDS_BY_BIOME[chosenBiome] || HAZARDS_BY_BIOME.mountain;
    const listEn = HAZARDS_EN[chosenBiome] || HAZARDS_EN.mountain;
    const idx = Math.floor(Math.random() * listRu.length);
    const itemRu = listRu[idx];
    const itemEn = listEn[idx] || itemRu;

    return {
      id: `hazard_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      type: 'hazard',
      typeLabel: isEn ? 'Environmental Hazard' : 'Природное бедствие',
      typeLabel_ru: 'Природное бедствие',
      typeLabel_en: 'Environmental Hazard',
      title: isEn ? itemEn.title : itemRu.title,
      title_ru: itemRu.title,
      title_en: itemEn.title,
      biome: chosenBiome,
      biomeLabel: isEn ? biomeLabelEn : biomeLabelRu,
      biomeLabel_ru: biomeLabelRu,
      biomeLabel_en: biomeLabelEn,
      hazardLevel: isEn ? itemEn.hazardLevel : itemRu.hazardLevel,
      hazardLevel_ru: itemRu.hazardLevel,
      hazardLevel_en: itemEn.hazardLevel,
      dc: itemRu.dc,
      trigger: isEn ? itemEn.trigger : itemRu.trigger,
      trigger_ru: itemRu.trigger,
      trigger_en: itemEn.trigger,
      description: isEn ? itemEn.description : itemRu.description,
      description_ru: itemRu.description,
      description_en: itemEn.description,
      checks: (itemRu.checks || []).map((c, cIdx) => ({
        skill: isEn ? (itemEn.checks?.[cIdx]?.skill || c.skill) : c.skill,
        skill_ru: c.skill,
        skill_en: itemEn.checks?.[cIdx]?.skill || c.skill,
        effect: isEn ? (itemEn.checks?.[cIdx]?.effect || c.effect) : c.effect,
        effect_ru: c.effect,
        effect_en: itemEn.checks?.[cIdx]?.effect || c.effect
      })),
      consequences: isEn ? itemEn.consequences : itemRu.consequences,
      consequences_ru: itemRu.consequences,
      consequences_en: itemEn.consequences,
      countermeasures: isEn ? itemEn.countermeasures : itemRu.countermeasures,
      countermeasures_ru: itemRu.countermeasures,
      countermeasures_en: itemEn.countermeasures
    };
  }

  // 2. ДОРОЖНОЕ ПРОИСШЕСТВИЕ (Event)
  if (chosenType === 'event') {
    const listRu = TRAVEL_EVENTS_BY_BIOME[chosenBiome] || TRAVEL_EVENTS_BY_BIOME.mountain;
    const listEn = TRAVEL_EVENTS_EN[chosenBiome] || TRAVEL_EVENTS_EN.mountain;
    const idx = Math.floor(Math.random() * listRu.length);
    const itemRu = listRu[idx];
    const itemEn = listEn[idx] || itemRu;

    return {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      type: 'event',
      typeLabel: isEn ? 'Travel Event' : 'Дорожное происшествие',
      typeLabel_ru: 'Дорожное происшествие',
      typeLabel_en: 'Travel Event',
      title: isEn ? itemEn.title : itemRu.title,
      title_ru: itemRu.title,
      title_en: itemEn.title,
      biome: chosenBiome,
      biomeLabel: isEn ? biomeLabelEn : biomeLabelRu,
      biomeLabel_ru: biomeLabelRu,
      biomeLabel_en: biomeLabelEn,
      vibe: isEn ? itemEn.vibe : itemRu.vibe,
      vibe_ru: itemRu.vibe,
      vibe_en: itemEn.vibe,
      description: isEn ? itemEn.description : itemRu.description,
      description_ru: itemRu.description,
      description_en: itemEn.description,
      dilemma: isEn ? itemEn.dilemma : itemRu.dilemma,
      dilemma_ru: itemRu.dilemma,
      dilemma_en: itemEn.dilemma,
      reward: isEn ? itemEn.reward : itemRu.reward,
      reward_ru: itemRu.reward,
      reward_en: itemEn.reward
    };
  }

  // 3. БОЕВАЯ СТЫЧКА (Combat)
  const poolRu = MONSTERS_BY_BIOME[chosenBiome] || MONSTERS_BY_BIOME.forest;
  const poolEn = MONSTERS_EN[chosenBiome] || MONSTERS_EN.forest;
  const encounterChoices = poolRu.length + (chosenBiome === 'forest' ? 1 : 0);
  const leadIdx = Math.floor(Math.random() * encounterChoices);
  const preset = leadIdx === poolRu.length ? GOBLIN_SIEGE : null;
  const enemies = preset
    ? [[poolRu.indexOf(FOREST_GOBLIN), 3]]
    : [[leadIdx, 1], [(leadIdx + 1) % poolRu.length, Math.floor(Math.random() * 3) + 2]];
  const roster = enemies.map(([index, count]) => {
    const monsterRu = poolRu[index];
    const monsterEn = poolEn[index] || monsterRu;
    return {
      ...monsterRu,
      count,
      name: isEn ? monsterEn.name : monsterRu.name,
      name_ru: monsterRu.name,
      name_en: monsterEn.name,
      role: isEn ? monsterEn.role : monsterRu.role,
      role_ru: monsterRu.role,
      role_en: monsterEn.role
    };
  });

  const analysis = calculateEncounterDifficulty(partySize, partyLevel, roster, isEn);

  const compIdx = Math.floor(Math.random() * TACTICAL_COMPLICATIONS.length);
  const compRu = preset?.complication_ru ?? TACTICAL_COMPLICATIONS[compIdx];
  const compEn = preset?.complication_en ?? (TACTICAL_COMPLICATIONS_EN[compIdx] || compRu);

  const tactIdx = Math.floor(Math.random() * ENEMY_TACTICS.length);
  const tactRu = preset?.tactics_ru ?? ENEMY_TACTICS[tactIdx];
  const tactEn = preset?.tactics_en ?? (ENEMY_TACTICS_EN[tactIdx] || tactRu);

  const titleRu = preset?.title_ru ?? `Засада: ${roster.map(r => `${r.count}x ${r.name_ru}`).join(' и ')}`;
  const titleEn = preset?.title_en ?? `Ambush: ${roster.map(r => `${r.count}x ${r.name_en}`).join(' and ')}`;

  return {
    id: `combat_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    type: 'combat',
    typeLabel: isEn ? 'Combat Ambush' : 'Боевая стычка',
    typeLabel_ru: 'Боевая стычка',
    typeLabel_en: 'Combat Ambush',
    title: isEn ? titleEn : titleRu,
    title_ru: titleRu,
    title_en: titleEn,
    biome: chosenBiome,
    biomeLabel: isEn ? biomeLabelEn : biomeLabelRu,
    biomeLabel_ru: biomeLabelRu,
    biomeLabel_en: biomeLabelEn,
    partySize,
    partyLevel,
    roster,
    complication: isEn ? compEn : compRu,
    complication_ru: compRu,
    complication_en: compEn,
    tactics: isEn ? tactEn : tactRu,
    tactics_ru: tactRu,
    tactics_en: tactEn,
    ...analysis
  };
}
