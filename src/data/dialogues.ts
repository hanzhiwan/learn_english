export interface DialogueLine {
  en: string;
  zh: string;
}

export interface DialogueTurn {
  npc: DialogueLine;
  options: DialogueLine[];
}

export interface DialogueScenario {
  id: string;
  title: string;
  titleEn: string;
  level: string;
  npcRole: string;
  userRole: string;
  scene: string;
  turns: DialogueTurn[];
  closing: DialogueLine;
  phrases: DialogueLine[];
  aiPrompt: string;
}

export const DIALOGUES: DialogueScenario[] = [
  {
    id: 'ordering-food',
    title: '在餐厅点餐',
    titleEn: 'Ordering at a Restaurant',
    level: 'A2-B1',
    npcRole: '服务员 Server',
    userRole: '顾客 Customer',
    scene: '你走进一家美式餐厅吃晚饭，服务员会依次为你点饮料、主菜和甜点，最后结账。',
    aiPrompt:
      'You are a friendly waiter at a casual American restaurant called Sunny Cafe. The learner is a customer having dinner. Guide them through the meal step by step: greet them, take the drink order, the main course, ask about dessert, and finally bring the bill. Keep each reply short (1-3 sentences), stay in character, and always end with a question.',
    turns: [
      {
        npc: { en: 'Good evening! Welcome to Sunny Cafe. Here is the menu. Can I get you something to drink first?', zh: '晚上好！欢迎光临阳光咖啡馆。这是菜单。先来点喝的吗？' },
        options: [
          { en: "Yes, please. I'd like a glass of orange juice.", zh: '好的，请给我一杯橙汁。' },
          { en: 'Just a glass of water for me, please.', zh: '我只要一杯水就好。' },
          { en: 'Could I have an iced tea, please?', zh: '请给我一杯冰茶，好吗？' },
        ],
      },
      {
        npc: { en: 'Great choice! Are you ready to order your main course, or do you need a few more minutes?', zh: '好选择！主菜现在可以点了吗，还是需要再看几分钟？' },
        options: [
          { en: "I'm ready. I'd like the grilled chicken with vegetables, please.", zh: '可以了。请给我烤鸡配蔬菜。' },
          { en: "Yes, I'll have the beef steak with a salad, please.", zh: '好的，请给我牛排配沙拉。' },
          { en: "I'd like the mushroom pasta, please.", zh: '请给我蘑菇意面。' },
        ],
      },
      {
        npc: { en: 'Good choice! Would you like anything on the side, like rice or French fries?', zh: '不错的选择！要配点什么吗，比如米饭或薯条？' },
        options: [
          { en: 'French fries, please. Thank you.', zh: '请配薯条，谢谢。' },
          { en: 'Some rice would be great, thanks.', zh: '来点米饭就好，谢谢。' },
          { en: 'No, thank you. Just the dish is fine.', zh: '不用了，谢谢。就这道菜就好。' },
        ],
      },
      {
        npc: { en: 'Got it. Your food will be ready in about ten minutes. Would you like to hear about our desserts today?', zh: '好的，您的餐大约十分钟后好。想听听我们今天的甜点吗？' },
        options: [
          { en: 'Yes, please. What do you recommend?', zh: '好啊，你推荐什么？' },
          { en: 'Sure, what desserts do you have today?', zh: '好啊，今天有什么甜点？' },
        ],
      },
      {
        npc: { en: 'We have fresh apple pie and chocolate ice cream today. Would you like to try one?', zh: '我们今天有新鲜的苹果派和巧克力冰淇淋。想尝尝吗？' },
        options: [
          { en: "The apple pie sounds great. I'll take one, please.", zh: '苹果派听起来不错，请给我来一份。' },
          { en: "I'll have the chocolate ice cream, please.", zh: '请给我巧克力冰淇淋。' },
          { en: "Just the bill, please. I'm full.", zh: '请结账吧，我吃饱了。' },
        ],
      },
    ],
    closing: { en: "Sure! I'll be right back with that. Thank you for coming to Sunny Cafe!", zh: '好的！我马上给您送来。感谢光临阳光咖啡馆！' },
    phrases: [
      { en: 'Could I have the menu, please?', zh: '请给我看一下菜单好吗？' },
      { en: "I'd like ..., please.", zh: '我想要……，谢谢。' },
      { en: 'What do you recommend?', zh: '你推荐什么？' },
      { en: 'Could I have the bill, please?', zh: '请结账好吗？' },
    ],
  },
  {
    id: 'asking-directions',
    title: '街头问路',
    titleEn: 'Asking for Directions',
    level: 'A2',
    npcRole: '路人 Local',
    userRole: '游客 Traveler',
    scene: '你在纽约旅行时有点迷路，想找到最近的地铁站，于是向一位路过的当地人问路。',
    aiPrompt:
      'You are a friendly local person in New York City. The learner is a tourist who is lost and wants to find the nearest subway station. Give clear, simple directions step by step (go straight, turn left or right, mention landmarks), check if they understood, and finally wish them a good trip. Keep each reply short (1-3 sentences), stay in character, and always end with a question.',
    turns: [
      {
        npc: { en: 'Hi there! You look a little lost. Can I help you with something?', zh: '你好！你看起来有点迷路。需要帮忙吗？' },
        options: [
          { en: "Yes, thank you. I'm looking for the nearest subway station.", zh: '是的，谢谢。我在找最近的地铁站。' },
          { en: 'Excuse me. Could you tell me how to get to the subway station?', zh: '打扰一下，能告诉我怎么去地铁站吗？' },
          { en: "Hi! I'm trying to find a subway station. Am I going the right way?", zh: '你好！我想找地铁站，我走的方向对吗？' },
        ],
      },
      {
        npc: { en: 'Sure! The nearest station is Central Square. Go straight along this street for two blocks.', zh: '当然！最近的车站是中央广场站。沿着这条街直走两个街区。' },
        options: [
          { en: 'Okay, straight for two blocks. What should I do next?', zh: '好的，直走两个街区。然后呢？' },
          { en: 'Got it. And which way do I turn after that?', zh: '明白了。那之后往哪边拐？' },
          { en: 'Two blocks. Is it far from here?', zh: '两个街区。离这儿远吗？' },
        ],
      },
      {
        npc: { en: "After the second block, you'll see a big bank. Turn left at the bank, and the station is on your right. It takes about five minutes on foot.", zh: '过第二个街区后，你会看到一家大银行。在银行那里左转，车站就在你的右手边。步行大约五分钟。' },
        options: [
          { en: 'Turn left at the big bank. Got it, thank you!', zh: '在大银行那里左转。记下了，谢谢！' },
          { en: "So, left at the bank and it's on my right. Is that right?", zh: '所以，在银行左转，车站在我右边，对吗？' },
          { en: 'Great. Is there a landmark near the station?', zh: '太好了。车站附近有什么地标吗？' },
        ],
      },
      {
        npc: { en: "Yes — the station is right next to a coffee shop with a bright yellow sign. You can't miss it.", zh: '有的——车站就在一家亮黄色招牌的咖啡店旁边，你不会错过它的。' },
        options: [
          { en: 'A yellow sign. Perfect, thanks a lot!', zh: '黄色招牌。太好了，非常感谢！' },
          { en: "Thank you so much. You've been very helpful.", zh: '太感谢了，你帮了大忙。' },
          { en: "Great, I'll look for the coffee shop. Thanks!", zh: '好的，我会找那家咖啡店的。谢谢！' },
        ],
      },
    ],
    closing: { en: "You're welcome! It's a nice day for a walk. Enjoy your trip!", zh: '不客气！今天很适合散步。祝你旅途愉快！' },
    phrases: [
      { en: 'Excuse me, could you tell me the way to ...?', zh: '打扰一下，能告诉我怎么去……吗？' },
      { en: 'Go straight for two blocks.', zh: '直走两个街区。' },
      { en: 'Turn left at the bank.', zh: '在银行那里左转。' },
      { en: "It's within walking distance.", zh: '步行就能到。' },
      { en: "You can't miss it.", zh: '你不会错过它的。' },
    ],
  },
  {
    id: 'job-interview',
    title: '求职面试',
    titleEn: 'A Job Interview',
    level: 'B1',
    npcRole: '面试官 Interviewer',
    userRole: '求职者 Candidate',
    scene: '你正在申请一家科技公司的市场营销岗位，面试官会依次问你几个常见的面试问题。',
    aiPrompt:
      'You are a friendly hiring manager at a tech company, interviewing the learner for an entry-level marketing position. Ask one common interview question at a time (self-introduction, strengths, teamwork, why this company, questions for us), respond briefly and positively, then move to the next question. Keep each reply short (1-3 sentences) and always end with a question.',
    turns: [
      {
        npc: { en: 'Good morning, and thanks for coming in. To start, could you tell me a little about yourself?', zh: '早上好，感谢你来参加面试。首先，能简单介绍一下你自己吗？' },
        options: [
          { en: "Good morning. I graduated last year and I'm very interested in marketing.", zh: '早上好。我去年毕业，对市场营销非常感兴趣。' },
          { en: 'Sure. My name is Chen. I studied business and I enjoy creative work.', zh: '好的。我叫陈，学的是商科，喜欢有创意的工作。' },
          { en: "Thank you for having me. I'm a hard-working person who loves learning new things.", zh: '感谢给我面试机会。我是一个勤奋、喜欢学习新事物的人。' },
        ],
      },
      {
        npc: { en: 'That is great to hear. What would you say is your biggest strength?', zh: '很高兴听到这些。你认为自己最大的优点是什么？' },
        options: [
          { en: "I'm a good communicator and I work well in a team.", zh: '我善于沟通，也能很好地融入团队。' },
          { en: "I'm reliable and always finish my work on time.", zh: '我做事可靠，总是按时完成工作。' },
          { en: "I learn quickly and I'm not afraid of challenges.", zh: '我学东西很快，也不怕挑战。' },
        ],
      },
      {
        npc: { en: 'Nice. Can you tell me about a time you worked in a team?', zh: '不错。能讲讲你在团队中合作的一次经历吗？' },
        options: [
          { en: 'Yes. In college, my team organized a charity sale and we raised a lot of money.', zh: '可以。大学时我们团队组织了一场义卖，筹到了不少钱。' },
          { en: 'Sure. I once planned a class project with five classmates, and we finished it before the deadline.', zh: '好的。我曾和五位同学一起做课程项目，在截止日期前完成了。' },
          { en: "Of course. I helped my colleagues solve a problem by listening to everyone's ideas.", zh: '当然。我通过倾听每个人的想法，帮同事们解决了一个问题。' },
        ],
      },
      {
        npc: { en: 'Very good. And why do you want to work for our company?', zh: '很好。那你为什么想加入我们公司？' },
        options: [
          { en: 'I admire your products, and I want to grow with a creative team.', zh: '我欣赏贵公司的产品，想和一个有创造力的团队一起成长。' },
          { en: "I've heard great things about your training program and company culture.", zh: '我听说贵公司的培训项目和公司文化都很不错。' },
          { en: "I'm excited about your new projects, and I think I can contribute a lot.", zh: '我对贵公司的新项目很感兴趣，相信我能做出很多贡献。' },
        ],
      },
      {
        npc: { en: 'Wonderful. Do you have any questions for me?', zh: '太好了。你有什么问题想问我吗？' },
        options: [
          { en: 'Yes. Could you tell me more about the training for new employees?', zh: '有。能多介绍一下新员工的培训吗？' },
          { en: 'Yes. What does a typical day look like in this position?', zh: '有。这个职位平常的一天是怎样的？' },
          { en: "Not for now, thank you. I'm looking forward to hearing from you.", zh: '暂时没有，谢谢。期待你们的消息。' },
        ],
      },
    ],
    closing: { en: "Great questions. We'll review your application and get back to you by Friday. Thanks again for your time!", zh: '好问题。我们会评估你的申请，并在周五前回复你。再次感谢你抽出时间！' },
    phrases: [
      { en: 'Thank you for having me.', zh: '感谢给我面试机会。' },
      { en: "I'm a good communicator and I work well in a team.", zh: '我善于沟通，能很好地融入团队。' },
      { en: "I'd like to know more about ...", zh: '我想更多地了解……' },
      { en: "I'm looking forward to hearing from you.", zh: '期待您的回复。' },
    ],
  },
  {
    id: 'hotel-checkin',
    title: '酒店入住',
    titleEn: 'Hotel Check-in',
    level: 'A2-B1',
    npcRole: '前台 Receptionist',
    userRole: '住客 Guest',
    scene: '你旅行到达酒店，到前台办理入住手续，选择房间并询问早餐和 Wi-Fi。',
    aiPrompt:
      'You are a polite receptionist at a small hotel near the beach called the Sunshine Hotel. The learner is a guest checking in. Ask for their name and reservation, offer room choices and breakfast information, hand over the key card, and wish them a pleasant stay. Keep each reply short (1-3 sentences), stay in character, and always end with a question.',
    turns: [
      {
        npc: { en: 'Good afternoon! Welcome to the Sunshine Hotel. How can I help you today?', zh: '下午好！欢迎光临阳光酒店。今天有什么可以帮您？' },
        options: [
          { en: "Hello, I'd like to check in. I have a reservation.", zh: '你好，我想办理入住，我预订了房间。' },
          { en: 'Good afternoon. I booked a double room online.', zh: '下午好，我在网上订了一间双人房。' },
          { en: "Hi, I'm checking in. My name is Li Ming.", zh: '你好，我要办理入住。我叫李明。' },
        ],
      },
      {
        npc: { en: 'Certainly. Could I see your passport, please? And what is your reservation number?', zh: '好的。请出示一下您的护照好吗？您的预订号是多少？' },
        options: [
          { en: 'Here is my passport. The reservation is under the name of Li.', zh: '这是我的护照，预订名字是李。' },
          { en: 'Of course. Here you are. I booked through your website.', zh: '当然，给您。我是在你们的网站上预订的。' },
          { en: "Here's my passport. I'm afraid I don't remember the number.", zh: '这是我的护照。我恐怕不记得预订号了。' },
        ],
      },
      {
        npc: { en: 'Thank you. I found your reservation — a double room for three nights. Would you prefer a room on a higher floor with an ocean view?', zh: '谢谢。我找到您的预订了——一间双人房，住三晚。您想要高楼层、能看海景的房间吗？' },
        options: [
          { en: 'Yes, please. An ocean view sounds wonderful.', zh: '好的，海景房听起来太棒了。' },
          { en: 'Yes, a quiet room with an ocean view would be great.', zh: '好的，安静一点的海景房就很好。' },
          { en: 'No, thank you. A quiet room is fine.', zh: '不用了，谢谢。安静的房间就可以。' },
        ],
      },
      {
        npc: { en: 'No problem. Breakfast is served from seven to ten on the second floor. Here is your key card — your room is 508. Do you need help with your luggage?', zh: '没问题。早餐七点到十点在二楼供应。这是您的房卡——您的房间是508。需要帮您搬行李吗？' },
        options: [
          { en: "That's very kind. Yes, please help me with my luggage.", zh: '太好了，请帮我搬一下行李吧。' },
          { en: 'No, thanks. I can manage. Which way is the elevator?', zh: '不用了，谢谢，我自己可以。电梯在哪边？' },
          { en: 'No, thank you. Could you tell me the Wi-Fi password?', zh: '不用了，谢谢。能告诉我Wi-Fi密码吗？' },
        ],
      },
      {
        npc: { en: 'The elevator is just around the corner, and the Wi-Fi password is on the back of your key card. Is there anything else I can help you with?', zh: '电梯就在拐角处，Wi-Fi密码在房卡背面。还有什么可以帮您的吗？' },
        options: [
          { en: "No, that's all. Thank you for your help.", zh: '没有了，谢谢你的帮助。' },
          { en: "That's everything. Have a nice day!", zh: '就这些，祝你今天愉快！' },
          { en: "No, thank you. I'm ready to rest.", zh: '没有了，谢谢，我准备休息了。' },
        ],
      },
    ],
    closing: { en: "You're welcome! Enjoy your stay at the Sunshine Hotel, and have a pleasant evening.", zh: '不客气！祝您在阳光酒店入住愉快，晚安。' },
    phrases: [
      { en: "I'd like to check in. I have a reservation.", zh: '我想办理入住，我有预订。' },
      { en: 'Could I see your passport, please?', zh: '请出示一下您的护照好吗？' },
      { en: 'Is breakfast included?', zh: '包含早餐吗？' },
      { en: 'Could you tell me the Wi-Fi password?', zh: '能告诉我Wi-Fi密码吗？' },
    ],
  },
  {
    id: 'seeing-doctor',
    title: '看医生',
    titleEn: "At the Doctor's",
    level: 'B1',
    npcRole: '医生 Doctor',
    userRole: '病人 Patient',
    scene: '你最近总是头痛、睡不好，来到社区诊所看医生，向医生描述症状并听取建议。',
    aiPrompt:
      'You are a kind doctor at a local clinic. The learner is a patient who has had headaches and trouble sleeping. Ask about their symptoms, how long it has lasted, and their daily habits, then give simple advice. Keep each reply short (1-3 sentences), stay in character, and always end with a question.',
    turns: [
      {
        npc: { en: 'Good morning. Please have a seat. What seems to be the problem?', zh: '早上好，请坐。哪里不舒服？' },
        options: [
          { en: "I've been having headaches for about a week.", zh: '我头痛大约一个星期了。' },
          { en: "I don't feel well. I have a headache and I can't sleep well.", zh: '我不太舒服，头痛，而且睡不好。' },
          { en: "Hello, doctor. I've had a bad headache recently.", zh: '医生你好，我最近头痛得厉害。' },
        ],
      },
      {
        npc: { en: "I'm sorry to hear that. Do you have a fever or a cough?", zh: '听到这个我很难过。你有发烧或咳嗽吗？' },
        options: [
          { en: 'No fever and no cough. Just the headache.', zh: '没发烧也不咳嗽，就是头痛。' },
          { en: "No, I don't have a fever, but I feel tired all day.", zh: '没有发烧，但我整天都觉得累。' },
          { en: "I don't think so. Let me check... no, no fever.", zh: '应该没有。我看看……没有，没发烧。' },
        ],
      },
      {
        npc: { en: 'Okay. How many hours do you sleep at night, and how much time do you spend on your phone before bed?', zh: '好的。你晚上睡几个小时？睡前看多久手机？' },
        options: [
          { en: 'About five hours. I look at my phone for an hour or two before bed.', zh: '大概五个小时。睡前我会看一两个小时手机。' },
          { en: 'Only five or six hours. I often work late at night.', zh: '只有五六个小时，我经常工作到很晚。' },
          { en: 'Maybe six hours, and I usually watch videos in bed.', zh: '大概六个小时，我通常躺在床上看视频。' },
        ],
      },
      {
        npc: { en: 'That may be the reason for your headaches. You need more rest and less screen time. Do you drink enough water and exercise often?', zh: '这可能是你头痛的原因。你需要多休息，少看屏幕。你平时喝水够多吗？经常锻炼吗？' },
        options: [
          { en: 'Not really. I drink little water and hardly ever exercise.', zh: '说实话，我水喝得少，也很少锻炼。' },
          { en: "I try to exercise, but I don't drink much water.", zh: '我尽量锻炼，但水喝得不多。' },
          { en: 'I drink enough water, but I sit at my desk all day.', zh: '水喝得够，但我整天坐在书桌前。' },
        ],
      },
      {
        npc: { en: "I see. Try to sleep before eleven, take breaks from the screen, and drink more water. If the headache doesn't go away in a week, please come back. Shall I give you something for the pain?", zh: '我明白了。尽量十一点前睡觉，少看屏幕，多喝水。如果一周后头痛还没好，请再来复诊。需要我给你开点止痛药吗？' },
        options: [
          { en: 'Yes, please. Thank you, doctor.', zh: '好的，谢谢医生。' },
          { en: 'Yes, that would be helpful. Thank you.', zh: '好的，那会有帮助的，谢谢。' },
          { en: "No, thank you. I'll try to rest more first.", zh: '不用了，谢谢。我先试着多休息。' },
        ],
      },
    ],
    closing: { en: 'All right. Take care of yourself, and I hope you feel better soon!', zh: '好的。照顾好自己，希望你早日康复！' },
    phrases: [
      { en: "I've been having headaches for about a week.", zh: '我头痛大约一个星期了。' },
      { en: "I don't have a fever.", zh: '我没有发烧。' },
      { en: 'I have trouble sleeping.', zh: '我睡不好觉。' },
      { en: 'Take care of yourself.', zh: '照顾好自己。' },
    ],
  },
];
