function seedDemoData() {
  // Создаём демо-пользователя
  const user = {
    name:         'Иван Демидов',
    email:        'demo@budgetpro.ru',
    passwordHash: '1jfq36', // simpleHash('demo123')
    avatarColor:  '#6366f1',
    createdAt:    new Date(Date.now() - 90 * 86400000).toISOString(),
  };
  Storage.set('bp_user', user);
  Storage.set('bp_logged_in', true);

  // Категории с лимитами
  const categories = [
    { id: 'c1',  name: 'Продукты',        emoji: '🛒', type: 'expense', limit: 15000 },
    { id: 'c2',  name: 'Кафе и рестораны',emoji: '☕', type: 'expense', limit: 8000  },
    { id: 'c3',  name: 'Транспорт',        emoji: '🚗', type: 'expense', limit: 3000  },
    { id: 'c4',  name: 'Жильё/ЖКХ',       emoji: '🏠', type: 'expense', limit: 20000 },
    { id: 'c5',  name: 'Здоровье',         emoji: '💊', type: 'expense', limit: 0     },
    { id: 'c6',  name: 'Одежда',           emoji: '👗', type: 'expense', limit: 5000  },
    { id: 'c7',  name: 'Развлечения',      emoji: '🎮', type: 'expense', limit: 5000  },
    { id: 'c8',  name: 'Связь/Интернет',   emoji: '📱', type: 'expense', limit: 0     },
    { id: 'c9',  name: 'Спорт',            emoji: '🏋️', type: 'expense', limit: 4000  },
    { id: 'c10', name: 'Образование',      emoji: '📚', type: 'expense', limit: 0     },
    { id: 'c11', name: 'Прочее',           emoji: '📦', type: 'expense', limit: 0     },
    { id: 'c20', name: 'Зарплата',         emoji: '💼', type: 'income',  limit: 0     },
    { id: 'c21', name: 'Фриланс',          emoji: '💻', type: 'income',  limit: 0     },
    { id: 'c22', name: 'Инвестиции',       emoji: '📈', type: 'income',  limit: 0     },
    { id: 'c23', name: 'Подарок',          emoji: '🎁', type: 'income',  limit: 0     },
    { id: 'c24', name: 'Прочее',           emoji: '💰', type: 'income',  limit: 0     },
  ];
  Storage.set('bp_categories', categories);

  // Генератор дат относительно сегодня
  function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().split('T')[0];
  }

  // Транзакции за ~3 месяца
  const txs = [
    // === Текущий месяц ===
    { type: 'income',  categoryId: 'c20', amount: 85000,  date: daysAgo(1),  note: 'Зарплата за месяц',        recurring: true  },
    { type: 'expense', categoryId: 'c4',  amount: 18500,  date: daysAgo(2),  note: 'Аренда квартиры',          recurring: true  },
    { type: 'expense', categoryId: 'c1',  amount: 3800,   date: daysAgo(2),  note: 'Пятёрочка'                              },
    { type: 'expense', categoryId: 'c2',  amount: 1200,   date: daysAgo(3),  note: 'Кофе с коллегами'                       },
    { type: 'expense', categoryId: 'c3',  amount: 450,    date: daysAgo(3),  note: 'Яндекс.Такси'                           },
    { type: 'expense', categoryId: 'c1',  amount: 4200,   date: daysAgo(5),  note: 'ВкусВилл + Перекрёсток'                 },
    { type: 'expense', categoryId: 'c8',  amount: 650,    date: daysAgo(5),  note: 'МТС + домашний интернет',  recurring: true  },
    { type: 'income',  categoryId: 'c21', amount: 22000,  date: daysAgo(6),  note: 'Фриланс — сайт для клиента'             },
    { type: 'expense', categoryId: 'c7',  amount: 2100,   date: daysAgo(7),  note: 'Кинотеатр + попкорн'                    },
    { type: 'expense', categoryId: 'c9',  amount: 2800,   date: daysAgo(8),  note: 'Абонемент в зал',          recurring: true  },
    { type: 'expense', categoryId: 'c2',  amount: 3400,   date: daysAgo(9),  note: 'Ужин в ресторане'                       },
    { type: 'expense', categoryId: 'c1',  amount: 2900,   date: daysAgo(10), note: 'Магнит + METRO'                         },
    { type: 'expense', categoryId: 'c3',  amount: 320,    date: daysAgo(11), note: 'Метро — карта'                          },
    { type: 'expense', categoryId: 'c6',  amount: 4500,   date: daysAgo(12), note: 'Кроссовки Nike'                         },
    { type: 'expense', categoryId: 'c5',  amount: 1800,   date: daysAgo(13), note: 'Аптека'                                 },
    // === Прошлый месяц ===
    { type: 'income',  categoryId: 'c20', amount: 85000,  date: daysAgo(32), note: 'Зарплата за месяц',        recurring: true  },
    { type: 'expense', categoryId: 'c4',  amount: 18500,  date: daysAgo(33), note: 'Аренда квартиры',          recurring: true  },
    { type: 'expense', categoryId: 'c1',  amount: 5100,   date: daysAgo(33), note: 'Закупка на неделю'                      },
    { type: 'expense', categoryId: 'c2',  amount: 850,    date: daysAgo(34), note: 'Завтрак в кафе'                         },
    { type: 'expense', categoryId: 'c7',  amount: 1500,   date: daysAgo(35), note: 'Steam — игры'                           },
    { type: 'income',  categoryId: 'c22', amount: 8500,   date: daysAgo(36), note: 'Дивиденды по акциям'                   },
    { type: 'expense', categoryId: 'c1',  amount: 3200,   date: daysAgo(37), note: 'Пятёрочка'                              },
    { type: 'expense', categoryId: 'c3',  amount: 600,    date: daysAgo(38), note: 'Такси + парковка'                       },
    { type: 'expense', categoryId: 'c8',  amount: 650,    date: daysAgo(38), note: 'МТС + домашний интернет',  recurring: true  },
    { type: 'expense', categoryId: 'c10', amount: 3500,   date: daysAgo(40), note: 'Курс по Python на Степике'              },
    { type: 'income',  categoryId: 'c21', amount: 15000,  date: daysAgo(41), note: 'Фриланс — логотип'                     },
    { type: 'expense', categoryId: 'c2',  amount: 2800,   date: daysAgo(42), note: 'Пицца с друзьями'                      },
    { type: 'expense', categoryId: 'c9',  amount: 2800,   date: daysAgo(43), note: 'Абонемент в зал',          recurring: true  },
    { type: 'expense', categoryId: 'c5',  amount: 4200,   date: daysAgo(45), note: 'Стоматолог'                             },
    { type: 'expense', categoryId: 'c1',  amount: 4700,   date: daysAgo(46), note: 'ВкусВилл + рынок'                      },
    { type: 'expense', categoryId: 'c6',  amount: 2200,   date: daysAgo(48), note: 'H&M — рубашки'                         },
    { type: 'expense', categoryId: 'c7',  amount: 800,    date: daysAgo(50), note: 'Яндекс Музыка + Кинопоиск',recurring: true  },
    // === Позапрошлый месяц ===
    { type: 'income',  categoryId: 'c20', amount: 85000,  date: daysAgo(62), note: 'Зарплата за месяц',        recurring: true  },
    { type: 'expense', categoryId: 'c4',  amount: 18500,  date: daysAgo(63), note: 'Аренда квартиры',          recurring: true  },
    { type: 'expense', categoryId: 'c1',  amount: 6800,   date: daysAgo(63), note: 'Большая закупка'                        },
    { type: 'income',  categoryId: 'c23', amount: 5000,   date: daysAgo(65), note: 'Подарок на день рождения'               },
    { type: 'expense', categoryId: 'c2',  amount: 4500,   date: daysAgo(66), note: 'Праздничный ужин'                       },
    { type: 'expense', categoryId: 'c3',  amount: 380,    date: daysAgo(67), note: 'Такси'                                  },
    { type: 'expense', categoryId: 'c8',  amount: 650,    date: daysAgo(68), note: 'МТС + домашний интернет',  recurring: true  },
    { type: 'expense', categoryId: 'c7',  amount: 3500,   date: daysAgo(70), note: 'Билеты в театр × 2'                    },
    { type: 'income',  categoryId: 'c21', amount: 30000,  date: daysAgo(72), note: 'Фриланс — мобильное приложение'        },
    { type: 'expense', categoryId: 'c9',  amount: 2800,   date: daysAgo(73), note: 'Абонемент в зал',          recurring: true  },
    { type: 'expense', categoryId: 'c1',  amount: 3900,   date: daysAgo(74), note: 'Перекрёсток'                            },
    { type: 'expense', categoryId: 'c5',  amount: 2600,   date: daysAgo(76), note: 'Анализы + витамины'                    },
    { type: 'expense', categoryId: 'c11', amount: 1200,   date: daysAgo(78), note: 'Разное'                                 },
    { type: 'expense', categoryId: 'c2',  amount: 950,    date: daysAgo(80), note: 'Бизнес-ланч'                           },
    { type: 'expense', categoryId: 'c1',  amount: 4100,   date: daysAgo(82), note: 'METRO — закупка'                       },
  ];

  // Назначаем ID и timestamp
  txs.forEach((tx, i) => {
    tx.id        = `demo_tx_${i + 1}`;
    tx.createdAt = new Date().toISOString();
    if (tx.recurring === undefined) tx.recurring = false;
  });

  Storage.set('bp_transactions', txs);

  // Финансовые цели
  const goals = [
    {
      id:        'goal_1',
      name:      'Отпуск на море',
      emoji:     '✈️',
      target:    150000,
      current:   45000,
      deadline:  new Date(new Date().getFullYear(), 6, 1).toISOString().split('T')[0],
      completed: false,
      createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
    },
    {
      id:        'goal_2',
      name:      'Новый ноутбук',
      emoji:     '💻',
      target:    80000,
      current:   32000,
      deadline:  null,
      completed: false,
      createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
    },
    {
      id:        'goal_3',
      name:      'Подушка безопасности',
      emoji:     '🏦',
      target:    300000,
      current:   85000,
      deadline:  null,
      completed: false,
      createdAt: new Date(Date.now() - 90 * 86400000).toISOString(),
    },
  ];
  Storage.set('bp_goals', goals);

  window.location.replace('index.html');
}
