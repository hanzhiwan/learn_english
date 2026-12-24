import type { Paragraph } from '../types';

export interface BuiltinArticle {
  id: string;
  title: string;
  titleZh: string;
  level: number;
  topic: string;
  paragraphs: Paragraph[];
}

export const LEVEL_LABELS: Record<number, string> = { 1: '入门', 2: '进阶', 3: '挑战' };

export const BUILTIN_ARTICLES: BuiltinArticle[] = [
  {
    id: 'a-new-habit',
    title: 'A New Habit on Campus',
    titleZh: '校园里的新习惯',
    level: 1,
    topic: '学习',
    paragraphs: [
      {
        en: 'Li Ming is a first-year student at a university. At the start of the term, he decided to build a new habit: reading English for twenty minutes every morning. At first, he could only read a few short paragraphs before he wanted to check his phone. “It is hard to concentrate,” he thought.',
        zh: '李明是一名大学一年级学生。学期开始时，他决定养成一个新习惯：每天早上读二十分钟英语。起初，他只能读几个短段落就想看手机。“很难集中注意力，”他想。',
      },
      {
        en: 'His teacher advised him to make a simple plan. Every day, he studies ten new words and reviews the old ones on his phone. He also writes a short essay about his day in English. When he finds a useful word, he adds it to his own list and tries to use it in a sentence.',
        zh: '老师建议他制定一个简单的计划。每天，他在手机上学习十个新词并复习旧词。他还用英语写一篇关于当天的短文。遇到有用的词，他就把它加进自己的清单，并试着用它造句。',
      },
      {
        en: 'After three months, Li Ming has made great progress. He can now read longer articles and understand most of them. More importantly, he enjoys learning English. “A good habit is like a good friend,” he says. “It stays with you and helps you grow.”',
        zh: '三个月后，李明取得了很大进步。他现在能读更长的文章并读懂大部分内容。更重要的是，他享受学英语。“好习惯就像好朋友，”他说，“它陪伴你，帮助你成长。”',
      },
    ],
  },
  {
    id: 'working-from-anywhere',
    title: 'Working from Anywhere',
    titleZh: '随时随地工作',
    level: 2,
    topic: '科技与工作',
    paragraphs: [
      {
        en: 'Not long ago, most people went to an office every morning. Today, technology has changed the way we work. With a laptop and a good network, many employees can work from home, a library, or even a coffee shop.',
        zh: '不久以前，大多数人每天早上都要去办公室。如今，科技改变了我们的工作方式。有一台笔记本电脑和良好的网络，许多员工可以在家、在图书馆，甚至在咖啡馆工作。',
      },
      {
        en: 'Working from anywhere sounds convenient, and it can be. However, it also brings challenges. Some people find it hard to concentrate at home because of noise and housework. Others feel lonely because they no longer see their colleagues every day. A clear schedule and regular communication with the team become more important than ever.',
        zh: '随时随地工作听起来很方便，也确实很方便。然而，它也带来了挑战。有些人发现家里有噪音和家务干扰，很难集中注意力。还有些人因为不再每天见到同事而感到孤独。清晰的日程安排和与团队的定期沟通变得比以往任何时候都重要。',
      },
      {
        en: 'Experts suggest a simple rule: keep a fixed workspace, take short breaks, and separate work time from rest time. When you manage your time well, working from anywhere can give you both freedom and efficiency.',
        zh: '专家建议遵循一个简单的原则：保持固定的工作空间，短暂休息，并把工作时间和休息时间分开。当你管理好时间，随时随地工作就能同时带给你自由和效率。',
      },
    ],
  },
  {
    id: 'small-actions',
    title: 'Small Actions, Cleaner Planet',
    titleZh: '小行动，大地球',
    level: 1,
    topic: '环境',
    paragraphs: [
      {
        en: 'Our planet is facing serious problems. Air pollution makes it hard to breathe in some cities. Plastic waste fills the ocean and harms wildlife. The climate is getting warmer, and the weather is becoming more extreme.',
        zh: '我们的地球正面临严重的问题。在一些城市，空气污染让人难以呼吸。塑料垃圾填满海洋，伤害野生动物。气候在变暖，天气也变得更加极端。',
      },
      {
        en: 'The good news is that small actions can make a difference. You can save energy by turning off lights when you leave a room. You can recycle paper, glass and plastic instead of throwing them away. You can walk, ride a bike or take the subway instead of asking your parents for a ride. You can also bring your own bag when you go shopping.',
        zh: '好消息是，小小的行动也能带来改变。离开房间时随手关灯，就能节约能源。把纸张、玻璃和塑料回收利用，而不是随手扔掉。你可以步行、骑自行车或乘地铁，而不是让父母开车接送。购物时还可以自带袋子。',
      },
      {
        en: 'Many people think one person’s effort is too small to matter. But when millions of people take small actions every day, the result is huge. A cleaner planet does not require one hero; it requires all of us.',
        zh: '很多人认为一个人的努力太小，无足轻重。但当数百万人每天迈出一小步，结果将是巨大的。更清洁的地球不需要一个英雄，它需要我们每一个人。',
      },
    ],
  },
  {
    id: 'ancient-town',
    title: 'A Journey to an Ancient Town',
    titleZh: '古镇之旅',
    level: 1,
    topic: '旅行',
    paragraphs: [
      {
        en: 'Last summer, my cousin and I took a train journey to an ancient town in the south. The train departed at seven in the morning and arrived three hours later. After leaving the station, we walked along a stone road to our hotel, a small old house near a river.',
        zh: '去年夏天，我和表哥乘火车去南方的一座古镇旅行。火车早上七点出发，三个小时后到达。离开车站后，我们沿着石板路走到酒店——河边的一座老房子。',
      },
      {
        en: 'The town is famous for its old bridges and quiet streets. Our guide, a friendly local woman, told us the history of each place. We explored every corner, took hundreds of photos, and tried the local food at a small restaurant by the river. Everything was fresh and full of flavor.',
        zh: '这座小镇以古桥和安静的小巷闻名。我们的导游是一位友好的当地阿姨，她给我们讲了每个地方的历史。我们探索了每个角落，拍了几百张照片，还在河边的一家小餐馆尝了当地美食。每样东西都新鲜又美味。',
      },
      {
        en: 'In the evening, we sat by the river and watched the sun go down. The scenery was so peaceful that nobody wanted to speak. Before we left, I bought a small souvenir for my mother. That journey taught me that the best part of travel is not the destination, but the moments you remember.',
        zh: '傍晚，我们坐在河边看日落。景色如此宁静，谁都不想说话。离开前，我给妈妈买了一个小纪念品。那次旅行让我明白，旅行中最棒的部分不是目的地，而是那些留在记忆里的瞬间。',
      },
    ],
  },
  {
    id: 'good-mood',
    title: 'The Power of a Good Mood',
    titleZh: '好心情的力量',
    level: 2,
    topic: '情绪与健康',
    paragraphs: [
      {
        en: 'Have you ever noticed that everything seems easier when you are in a good mood? A positive attitude can change how you face a challenge. When you feel confident and optimistic, a difficult task becomes an interesting one. When you feel anxious or negative, even a small problem can feel like a disaster.',
        zh: '你有没有注意到，心情好的时候，一切似乎都变得更容易？积极的态度能改变你面对挑战的方式。当你感到自信和乐观时，困难的任务也会变得有趣。当你焦虑或消极时，再小的问题也可能像一场灾难。',
      },
      {
        en: 'Scientists say that our emotions are closely connected to our bodies. Stress can cause headaches and poor sleep. Exercise, on the other hand, can relax both the body and the mind. Taking a deep breath, going for a walk, or talking to a reliable friend are all simple ways to recover from a bad mood.',
        zh: '科学家说，我们的情绪与身体密切相关。压力会导致头痛和睡眠不佳。而锻炼则能让身心都放松下来。深呼吸、散散步，或者和可靠的朋友聊一聊，都是走出坏心情的简单方法。',
      },
      {
        en: 'Of course, nobody can be happy all the time. The goal is not to ignore your feelings, but to understand them. Accept your emotions, give yourself time, and remember that moods change like weather. A little patience can turn a gray day into a bright one.',
        zh: '当然，没有人能一直快乐。目的不是忽视自己的感受，而是理解它们。接纳你的情绪，给自己一点时间，并记住：心情像天气一样会变化。一点点耐心，就能把灰暗的一天变成晴朗的一天。',
      },
    ],
  },
  {
    id: 'good-team',
    title: 'What Makes a Good Team?',
    titleZh: '什么造就了优秀的团队？',
    level: 3,
    topic: '工作与沟通',
    paragraphs: [
      {
        en: 'Whether you are working on a class project or building a career, you will often work in a team. But what makes a team successful? It is not just about having the smartest members. Research shows that trust and clear communication matter just as much as ability.',
        zh: '无论你是在做课堂项目，还是在打拼事业，你都会经常在团队中工作。但什么让一个团队成功？并不仅仅是拥有最聪明的成员。研究表明，信任和清晰的沟通与能力同样重要。',
      },
      {
        en: 'A good team also needs different kinds of people. Some members are creative and full of new ideas. Others are careful and patient, making sure nothing is forgotten. An efficient team leader encourages everyone to participate and makes each person feel valued. When a problem appears, members solve it together instead of looking for someone to blame.',
        zh: '一个好的团队还需要不同类型的人。有些成员富有创造力，充满新点子；另一些成员细心而有耐心，确保没有事情被遗漏。高效的团队领导者鼓励每个人参与，让每个人都感到被重视。问题出现时，成员们会一起解决，而不是找人来责怪。',
      },
      {
        en: 'Finally, a strong team is not afraid of mistakes. Members give each other honest advice, learn from failure, and celebrate success together. If you want to contribute more to your team, start by listening carefully, speaking honestly, and supporting others when they need help.',
        zh: '最后，强大的团队不怕犯错。成员之间坦诚相告，从失败中学习，并一起庆祝成功。如果你想为团队做出更多贡献，就从认真倾听、坦诚表达、在他人需要时伸出援手开始。',
      },
    ],
  },
];
