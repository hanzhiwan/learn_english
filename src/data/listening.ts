export interface ListeningSet {
  id: string;
  name: string;
  nameEn: string;
}

export interface ListeningItem {
  id: string;
  setId: string;
  en: string;
  zh: string;
}

export const LISTENING_SETS: ListeningSet[] = [
  { id: 'campus', name: '校园学习', nameEn: 'Campus Life' },
  { id: 'daily', name: '日常生活', nameEn: 'Daily Life' },
  { id: 'work', name: '职场办公', nameEn: 'At Work' },
  { id: 'travel', name: '旅行出行', nameEn: 'Travel' },
  { id: 'tech', name: '科技与环境', nameEn: 'Tech & Nature' },
];

export const LISTENING_ITEMS: ListeningItem[] = [
  // 校园学习
  { id: 'c1', setId: 'campus', en: 'The library is open from eight in the morning until ten at night.', zh: '图书馆从早上八点开放到晚上十点。' },
  { id: 'c2', setId: 'campus', en: 'I usually review my notes for thirty minutes before I go to bed.', zh: '我通常在睡前复习三十分钟笔记。' },
  { id: 'c3', setId: 'campus', en: 'Our English teacher asked us to write a short essay about our hometown.', zh: '英语老师让我们写一篇关于家乡的短文。' },
  { id: 'c4', setId: 'campus', en: 'Many students find it hard to concentrate when they study in a noisy room.', zh: '许多学生发现在嘈杂的房间里很难集中注意力。' },
  { id: 'c5', setId: 'campus', en: 'If you want to improve your vocabulary, you should read every day.', zh: '如果你想扩大词汇量，就应该每天阅读。' },
  { id: 'c6', setId: 'campus', en: 'The lecture on climate change will be held in the main hall on Friday afternoon.', zh: '关于气候变化的讲座将于周五下午在主礼堂举行。' },
  { id: 'c7', setId: 'campus', en: 'She won a scholarship and plans to study abroad next year.', zh: '她获得了奖学金，计划明年出国留学。' },
  { id: 'c8', setId: 'campus', en: 'Please hand in your assignment before the deadline next Monday.', zh: '请在下周一截止日期前交作业。' },
  { id: 'c9', setId: 'campus', en: 'Taking notes by hand can help you remember important information.', zh: '手写笔记能帮助你记住重要信息。' },
  { id: 'c10', setId: 'campus', en: "Don't just memorize new words; try to use them in your own sentences.", zh: '不要只背新单词，试着在句子中运用它们。' },

  // 日常生活
  { id: 'd1', setId: 'daily', en: 'I usually have a glass of milk and some fruit for breakfast.', zh: '我早餐通常喝一杯牛奶，吃一些水果。' },
  { id: 'd2', setId: 'daily', en: 'Could you tell me where the nearest subway station is?', zh: '你能告诉我最近的地铁站在哪儿吗？' },
  { id: 'd3', setId: 'daily', en: 'The weather is perfect for a walk in the park this afternoon.', zh: '今天下午的天气非常适合去公园散步。' },
  { id: 'd4', setId: 'daily', en: 'Remember to turn off the lights when you leave the room.', zh: '离开房间时记得关灯。' },
  { id: 'd5', setId: 'daily', en: 'We are having dinner with our neighbors tonight.', zh: '今晚我们要和邻居们一起吃晚饭。' },
  { id: 'd6', setId: 'daily', en: 'My phone is out of power, so I need to charge it right now.', zh: '我手机没电了，得马上充电。' },
  { id: 'd7', setId: 'daily', en: 'The supermarket is having a big sale on fruit this weekend.', zh: '这家超市本周末水果大促销。' },
  { id: 'd8', setId: 'daily', en: 'Listening to music for a few minutes helps me relax after work.', zh: '下班后听几分钟音乐能帮我放松。' },
  { id: 'd9', setId: 'daily', en: "I'd like to book a table for four at seven this evening.", zh: '我想订今晚七点四个人的桌位。' },
  { id: 'd10', setId: 'daily', en: 'Remember to bring your umbrella, because it may rain later today.', zh: '记得带伞，因为今天晚些时候可能会下雨。' },

  // 职场办公
  { id: 'w1', setId: 'work', en: "We have a team meeting every Monday morning at nine o'clock.", zh: '我们每周一早上九点开团队会议。' },
  { id: 'w2', setId: 'work', en: 'Please send your resume to the manager before Friday.', zh: '请在周五前把简历发给经理。' },
  { id: 'w3', setId: 'work', en: 'The new software makes it easier for us to work from home.', zh: '新软件让我们在家办公更加方便。' },
  { id: 'w4', setId: 'work', en: 'She is responsible for planning the schedule of the whole project.', zh: '她负责规划整个项目的日程。' },
  { id: 'w5', setId: 'work', en: 'Our team must finish the report before the deadline.', zh: '我们团队必须在截止日期前完成报告。' },
  { id: 'w6', setId: 'work', en: 'The company plans to hire two engineers and one designer this year.', zh: '公司计划今年招聘两名工程师和一名设计师。' },
  { id: 'w7', setId: 'work', en: 'Good communication between colleagues can make work much more efficient.', zh: '同事之间良好的沟通能让工作高效得多。' },
  { id: 'w8', setId: 'work', en: 'The meeting has been put off until tomorrow afternoon.', zh: '会议已推迟到明天下午。' },
  { id: 'w9', setId: 'work', en: 'He got a promotion last month because of his hard work.', zh: '由于工作努力，他上个月升职了。' },
  { id: 'w10', setId: 'work', en: 'Working from home gives employees more freedom but also brings new challenges.', zh: '在家办公给员工更多自由，但也带来了新的挑战。' },

  // 旅行出行
  { id: 't1', setId: 'travel', en: 'Our flight to Shanghai will take off in half an hour.', zh: '我们飞往上海的航班半小时后起飞。' },
  { id: 't2', setId: 'travel', en: 'Excuse me, how can I get to the train station from here?', zh: '打扰一下，请问从这里怎么去火车站？' },
  { id: 't3', setId: 'travel', en: 'The hotel is within walking distance of the beach.', zh: '这家酒店到海滩步行就能到。' },
  { id: 't4', setId: 'travel', en: 'I have a reservation for two nights under the name of Wang.', zh: '我用王这个名字预订了两个晚上。' },
  { id: 't5', setId: 'travel', en: 'The bus to the airport runs every twenty minutes.', zh: '去机场的大巴每二十分钟一班。' },
  { id: 't6', setId: 'travel', en: "Don't forget to bring your passport and ticket to the airport.", zh: '别忘了带护照和机票去机场。' },
  { id: 't7', setId: 'travel', en: 'The journey to the island takes about two hours by boat.', zh: '乘船去那座岛大约需要两个小时。' },
  { id: 't8', setId: 'travel', en: 'We spent the whole afternoon exploring the old streets of the town.', zh: '我们花了一整个下午探索小镇的老街。' },
  { id: 't9', setId: 'travel', en: 'The train was delayed for forty minutes because of the heavy rain.', zh: '由于大雨，火车晚点了四十分钟。' },
  { id: 't10', setId: 'travel', en: 'You can buy local souvenirs at the market near the square.', zh: '你可以在广场附近的市场买到当地纪念品。' },

  // 科技与环境
  { id: 'e1', setId: 'tech', en: 'Technology has changed the way we learn, work and communicate.', zh: '科技改变了我们学习、工作和沟通的方式。' },
  { id: 'e2', setId: 'tech', en: 'Please turn off your electronic devices before the flight takes off.', zh: '航班起飞前请关闭电子设备。' },
  { id: 'e3', setId: 'tech', en: 'You should update the app to the latest version to fix the problem.', zh: '你应该把应用更新到最新版本以修复问题。' },
  { id: 'e4', setId: 'tech', en: 'More and more students are taking online courses at home.', zh: '越来越多的学生在家上在线课程。' },
  { id: 'e5', setId: 'tech', en: 'Never share your password with anyone, even your best friend.', zh: '绝不要把密码告诉任何人，哪怕是最好的朋友。' },
  { id: 'e6', setId: 'tech', en: 'Plastic waste is a serious problem for the ocean and its wildlife.', zh: '塑料垃圾对海洋及其野生动物来说是个严重的问题。' },
  { id: 'e7', setId: 'tech', en: 'We can save energy by using solar panels and riding bikes.', zh: '我们可以通过使用太阳能板和骑自行车来节约能源。' },
  { id: 'e8', setId: 'tech', en: 'The temperature in summer has become higher than it was before.', zh: '夏天的气温比以前更高了。' },
  { id: 'e9', setId: 'tech', en: 'Artificial intelligence is being used in more and more industries.', zh: '人工智能正被越来越多的行业使用。' },
  { id: 'e10', setId: 'tech', en: 'Small actions every day can help protect the environment.', zh: '每天的小行动都能帮助保护环境。' },
];
