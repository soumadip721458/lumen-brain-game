import type { ExamQuestion } from './examBank';
import type { GkEntryTuple } from './examGkTypes';
import { sanitizeDisplayText } from './security';

/**
 * Built-in Offline Bank of 36 Verified 2026 India & World Current Affairs Questions
 * Categories covered:
 * - National Appointments (9)
 * - Sports Winners & 2026 Major Hosts (7)
 * - Awards & Honours 2026 (6)
 * - Defence Exercises 2026 (5)
 * - ISRO Missions 2026 (4)
 * - Government Schemes, Union Budget 2026–27 & Summits (5)
 *
 * Raw tuples place the correct answer at index 0; `generateExamPaper` shuffles A/B/C/D deterministically.
 */
export const CURRENT_AFFAIRS_2026_DATA: readonly GkEntryTuple[] = [
  // ==================== NATIONAL APPOINTMENTS (9) ====================
  [
    'Who serves as the 53rd Chief Justice of India (CJI) during 2026?',
    '২০২৬ সালে ভারতের ৫৩তম প্রধান বিচারপতি (CJI) হিসেবে কে দায়িত্ব পালন করছেন?',
    ['Justice Surya Kant', 'Justice Sanjiv Khanna', 'Justice B. R. Gavai', 'Justice D. Y. Chandrachud'],
    ['বিচারপতি সূর্য কান্ত', 'বিচারপতি সঞ্জীব খান্না', 'বিচারপতি বি. আর. গাভাই', 'বিচারপতি ডি. ওয়াই. চন্দ্রচূড়'],
    0,
    'Justice Surya Kant was sworn in as the 53rd Chief Justice of India in November 2025, serving through early 2027.',
    'বিচারপতি সূর্য কান্ত ২০২৫ সালের নভেম্বরে ভারতের ৫৩তম প্রধান বিচারপতি হিসেবে শপথ নেন এবং ২০২৭ সালের শুরু পর্যন্ত দায়িত্ব পালন করবেন।',
    'basic',
  ],
  [
    'Who assumed charge as the 31st Chief of the Army Staff (COAS) of India in June 2026?',
    '২০২৬ সালের জুনে ভারতের ৩১তম সেনাপ্রধান (COAS) হিসেবে কে দায়িত্ব গ্রহণ করেন?',
    ['General Dhiraj Seth', 'General Upendra Dwivedi', 'General Manoj Pande', 'General Anil Chauhan'],
    ['জেনারেল ধীরজ শেঠ', 'জেনারেল উপেন্দ্র দ্বিবেদী', 'জেনারেল মনোজ পান্ডে', 'জেনারেল অনিল চৌহান'],
    0,
    'General Dhiraj Seth assumed command as the 31st Chief of the Army Staff on June 30, 2026, succeeding General Upendra Dwivedi.',
    'জেনারেল ধীরজ শেঠ ২০২৬ সালের ৩০ জুন জেনারেল উপেন্দ্র দ্বিবেদীর স্থলাভিষিক্ত হয়ে ভারতের ৩১তম সেনাপ্রধান হিসেবে দায়িত্ব নেন।',
    'basic',
  ],
  [
    'Who took charge as the 27th Chief of the Naval Staff of the Indian Navy in May 2026?',
    '২০২৬ সালের মে মাসে ভারতীয় নৌবাহিনীর ২৭তম নৌসেনা প্রধান হিসেবে কে দায়িত্ব গ্রহণ করেন?',
    ['Admiral Krishna Swaminathan', 'Admiral Dinesh K. Tripathi', 'Admiral R. Hari Kumar', 'Admiral Karambir Singh'],
    ['অ্যাডমিরাল কৃষ্ণ স্বামীনাথন', 'অ্যাডমিরাল দীনেশ কে. ত্রিপাঠি', 'অ্যাডমিরাল আর. হরি কুমার', 'অ্যাডমিরাল করমবীর সিং'],
    0,
    'Admiral Krishna Swaminathan assumed command as the 27th Chief of the Naval Staff on May 31, 2026.',
    'অ্যাডমিরাল কৃষ্ণ স্বামীনাথন ২০২৬ সালের ৩১ মে ভারতের ২৭তম নৌসেনা প্রধান হিসেবে দায়িত্বভার গ্রহণ করেন।',
    'moderate',
  ],
  [
    'Who took charge as the 29th Chief of the Air Staff of the Indian Air Force in October 2026?',
    '২০২৬ সালের অক্টোবরে ভারতীয় বায়ুসেনার ২৯তম বায়ুসেনা প্রধান হিসেবে কে দায়িত্ব গ্রহণ করেন?',
    ['Air Chief Marshal Ashutosh Dixit', 'Air Chief Marshal A. P. Singh', 'Air Chief Marshal V. R. Chaudhari', 'Air Chief Marshal R. K. S. Bhadauria'],
    ['এয়ার চিফ মার্শাল আশুতোষ দীক্ষিত', 'এয়ার চিফ মার্শাল এ. পি. সিং', 'এয়ার চিফ মার্শাল ভি. আর. চৌধুরী', 'এয়ার চিফ মার্শাল আর. কে. এস. ভাদৌরিয়া'],
    0,
    'Air Chief Marshal Ashutosh Dixit became the 29th Chief of the Air Staff of the Indian Air Force on October 31, 2026.',
    'এয়ার চিফ মার্শাল আশুতোষ দীক্ষিত ২০২৬ সালের ৩১ অক্টোবর ভারতীয় বায়ুসেনার ২৯তম প্রধান হিসেবে দায়িত্ব নেন।',
    'moderate',
  ],
  [
    'Who is serving as the 26th Governor of the Reserve Bank of India (RBI) in 2026?',
    '২০২৬ সালে ভারতীয় রিজার্ভ ব্যাঙ্কের (RBI) ২৬তম গভর্নর হিসেবে কে দায়িত্ব পালন করছেন?',
    ['Sanjay Malhotra', 'Shaktikanta Das', 'Urjit Patel', 'T. Rabi Sankar'],
    ['সঞ্জয় মালহোত্রা', 'শক্তিকান্ত দাস', 'উর্জিত প্যাটেল', 'টি. রবি শঙ্কর'],
    0,
    'Former Revenue Secretary Sanjay Malhotra assumed charge as the 26th Governor of the Reserve Bank of India, succeeding Shaktikanta Das.',
    'প্রাক্তন রাজস্ব সচিব সঞ্জয় মালহোত্রা শক্তিকান্ত দাসের স্থলাভিষিক্ত হয়ে আরবিআই-এর ২৬তম গভর্নর হিসেবে দায়িত্ব পালন করছেন।',
    'basic',
  ],
  [
    'Who holds the office of the 26th Chief Election Commissioner (CEC) of India in 2026?',
    '২০২৬ সালে ভারতের ২৬তম মুখ্য নির্বাচন কমিশনার (CEC) পদে কে রয়েছেন?',
    ['Gyanesh Kumar', 'Rajiv Kumar', 'Sukhbir Singh Sandhu', 'Sushil Chandra'],
    ['জ্ঞানেশ কুমার', 'রাজীব কুমার', 'সুখবীর সিং সান্ধু', 'সুশীল চন্দ্র'],
    0,
    'Gyanesh Kumar assumed office as India’s 26th Chief Election Commissioner in February 2025 and leads the Election Commission in 2026.',
    'জ্ঞানেশ কুমার ২০২৫ সালের ফেব্রুয়ারিতে ভারতের ২৬তম মুখ্য নির্বাচন কমিশনার হিসেবে দায়িত্ব নেন এবং ২০২৬ সালে নির্বাচন কমিশনের নেতৃত্ব দিচ্ছেন।',
    'basic',
  ],
  [
    'Who is the Chairman of ISRO and Secretary of the Department of Space in 2026?',
    '২০২৬ সালে ইসরো (ISRO)-র চেয়ারম্যান এবং মহাকাশ দপ্তরের সচিব কে?',
    ['Dr. V. Narayanan', 'Dr. S. Somanath', 'Dr. K. Sivan', 'Dr. A. S. Kiran Kumar'],
    ['ড. ভি. নারায়ণন', 'ড. এস. সোমনাথ', 'ড. কে. সিভান', 'ড. এ. এস. কিরণ কুমার'],
    0,
    'Renowned cryogenic propulsion specialist Dr. V. Narayanan succeeded Dr. S. Somanath as Chairman of ISRO and Secretary, Department of Space.',
    'বিশিষ্ট ক্রায়োজেনিক ইঞ্জিন বিশেষজ্ঞ ড. ভি. নারায়ণন ড. এস. সোমনাথের স্থলাভিষিক্ত হয়ে ইসরোর চেয়ারম্যান হিসেবে দায়িত্ব পালন করছেন।',
    'basic',
  ],
  [
    'Who is the Chairperson of the Securities and Exchange Board of India (SEBI) in 2026?',
    '২০২৬ সালে সিকিউরিটিজ অ্যান্ড এক্সচেঞ্জ বোর্ড অফ ইন্ডিয়া (SEBI)-র চেয়ারপার্সন কে?',
    ['Tuhin Kanta Pandey', 'Madhabi Puri Buch', 'Ajay Tyagi', 'U. K. Sinha'],
    ['তুহিন কান্ত পাণ্ডে', 'মাধবী পুরী বুচ', 'অজয় ত্যাগী', 'ইউ. কে. সিনহা'],
    0,
    'Former Finance Secretary Tuhin Kanta Pandey took charge as Chairperson of SEBI for a three-year term.',
    'প্রাক্তন অর্থ সচিব তুহিন কান্ত পাণ্ডে তিন বছরের মেয়াদে সেবি (SEBI)-র চেয়ারপার্সন হিসেবে দায়িত্ব গ্রহণ করেন।',
    'moderate',
  ],
  [
    'Who serves as the Comptroller and Auditor General (CAG) of India in 2026?',
    '২০২৬ সালে ভারতের কম্পট্রোলার অ্যান্ড অডিটর জেনারেল (CAG) হিসেবে কে নিযুক্ত রয়েছেন?',
    ['K. Sanjay Murthy', 'Girish Chandra Murmu', 'Rajiv Mehrishi', 'Vinod Rai'],
    ['কে. সঞ্জয় মূর্তি', 'গিরিশ চন্দ্র মুর্মু', 'রাজীব মেহঋষি', 'বিনোদ রাই'],
    0,
    'K. Sanjay Murthy succeeded Girish Chandra Murmu as the Comptroller and Auditor General (CAG) of India under Article 148.',
    'কে. সঞ্জয় মূর্তি সংবিধানের ১৪৮ অনুচ্ছেদের অধীনে গিরিশ চন্দ্র মুর্মুর স্থলাভিষিক্ত হয়ে ভারতের CAG হিসেবে দায়িত্ব পালন করছেন।',
    'moderate',
  ],

  // ==================== SPORTS WINNERS & 2026 HOSTS (7) ====================
  [
    'Which country won the ICC Men’s T20 World Cup 2026 by defeating New Zealand in the final in Ahmedabad?',
    'আহমেদাবাদে ফাইনালে নিউজিল্যান্ডকে হারিয়ে কোন দেশ আইসিসি পুরুষ টি-২০ বিশ্বকাপ ২০২৬ জিতেছে?',
    ['India', 'Australia', 'England', 'South Africa'],
    ['ভারত', 'অস্ট্রেলিয়া', 'ইংল্যান্ড', 'দক্ষিণ আফ্রিকা'],
    0,
    'India clinched its third ICC Men’s T20 World Cup title in 2026 by defeating New Zealand in the final at Ahmedabad.',
    'আহমেদাবাদের ফাইনালে নিউজিল্যান্ডকে পরাজিত করে ভারত ২০২৬ সালে তাদের তৃতীয় আইসিসি পুরুষ টি-২০ বিশ্বকাপ শিরোপা জেতে।',
    'basic',
  ],
  [
    'Which nation won the FIFA World Cup 2026 by defeating Argentina 1–0 in the final?',
    'ফাইনালে আর্জেন্টিনাকে ১–০ গোলে হারিয়ে কোন দেশ ফিফা বিশ্বকাপ ২০২৬ চ্যাম্পিয়ন হয়েছে?',
    ['Spain', 'France', 'Brazil', 'England'],
    ['স্পেন', 'ফ্রান্স', 'ব্রাজিল', 'ইংল্যান্ড'],
    0,
    'Spain captured its second FIFA World Cup trophy in 2026 by edging past defending champions Argentina 1–0 in the final.',
    'ফাইনালে বর্তমান চ্যাম্পিয়ন আর্জেন্টিনাকে ১–০ গোলে হারিয়ে স্পেন ২০২৬ সালে তাদের দ্বিতীয় ফিফা বিশ্বকাপ শিরোপা জেতে।',
    'basic',
  ],
  [
    'Which franchise won the Indian Premier League (IPL) 2026 trophy by defeating Gujarat Titans in the final?',
    'ফাইনালে গুজরাট টাইটান্সকে হারিয়ে কোন দল আইপিএল (IPL) ২০২৬ ট্রফি জিতেছে?',
    ['Royal Challengers Bengaluru', 'Kolkata Knight Riders', 'Mumbai Indians', 'Chennai Super Kings'],
    ['রয়্যাল চ্যালেঞ্জার্স বেঙ্গালুরু', 'কলকাতা নাইট রাইডার্স', 'মুম্বাই ইন্ডিয়ান্স', 'চেন্নাই সুপার কিংস'],
    0,
    'Royal Challengers Bengaluru (RCB) defeated Gujarat Titans in the IPL 2026 final to lift their second IPL championship.',
    'আইপিএল ২০২৬ ফাইনালে গুজরাট টাইটান্সকে হারিয়ে রয়্যাল চ্যালেঞ্জার্স বেঙ্গালুরু (RCB) তাদের দ্বিতীয় আইপিএল ট্রফি জেতে।',
    'basic',
  ],
  [
    'Who won the Men’s Singles title at the Australian Open 2026?',
    'অস্ট্রেলিয়ান ওপেন ২০২৬-এ পুরুষদের একক শিরোপা কে জিতেছেন?',
    ['Carlos Alcaraz', 'Novak Djokovic', 'Jannik Sinner', 'Alexander Zverev'],
    ['কার্লোস আলকারাজ', 'নোভাক জোকোভিচ', 'জ্যানিক সিনার', 'আলেকজান্ডার জভেরেভ'],
    0,
    'Spain’s Carlos Alcaraz won the 2026 Australian Open Men’s Singles title by defeating Novak Djokovic in the final.',
    'স্পেনের কার্লোস আলকারাজ ফাইনালে নোভাক জোকোভিচকে পরাজিত করে অস্ট্রেলিয়ান ওপেন ২০২৬ পুরুষদের একক শিরোপা জেতেন।',
    'moderate',
  ],
  [
    'Who won the Men’s Singles championship at Wimbledon 2026?',
    'উইম্বলডন ২০২৬-এ পুরুষদের একক চ্যাম্পিয়নশিপ কে জিতেছেন?',
    ['Jannik Sinner', 'Carlos Alcaraz', 'Alexander Zverev', 'Daniil Medvedev'],
    ['জ্যানিক সিনার', 'কার্লোস আলকারাজ', 'আলেকজান্ডার জভেরেভ', 'দানিল মেদভেদেভ'],
    0,
    'Italy’s Jannik Sinner won the Wimbledon 2026 Men’s Singles crown by defeating Alexander Zverev.',
    'ইতালির জ্যানিক সিনার ফাইনালে আলেকজান্ডার জভেরেভকে হারিয়ে উইম্বলডন ২০২৬ পুরুষদের একক শিরোপা জেতেন।',
    'moderate',
  ],
  [
    'Which city hosted the 2026 Commonwealth Games?',
    '২০২৬ সালের কমনওয়েলথ গেমস কোন শহরে অনুষ্ঠিত হয়েছে?',
    ['Glasgow (Scotland)', 'Victoria (Australia)', 'Birmingham (England)', 'New Delhi (India)'],
    ['গ্লাসগো (স্কটল্যান্ড)', 'ভিক্টোরিয়া (অস্ট্রেলিয়া)', 'বার্মিংহাম (ইংল্যান্ড)', 'নয়াদিল্লি (ভারত)'],
    0,
    'Glasgow, Scotland stepped in to host the 2026 Commonwealth Games after Victoria, Australia withdrew due to budget constraints.',
    'অস্ট্রেলিয়ার ভিক্টোরিয়া সরে দাঁড়ানোর পর স্কটল্যান্ডের গ্লাসগো শহর ২০২৬ সালের কমনওয়েলথ গেমস আয়োজন করে।',
    'basic',
  ],
  [
    'Which country hosted the 20th Asian Games in 2026?',
    '২০২৬ সালে ২০তম এশিয়ান গেমস কোন দেশে অনুষ্ঠিত হয়েছে?',
    ['Japan (Aichi–Nagoya)', 'China (Hangzhou)', 'Qatar (Doha)', 'South Korea (Busan)'],
    ['জাপান (আইচি–নাগোয়া)', 'চীন (হাংঝোউ)', 'কাতার (দোহা)', 'দক্ষিণ কোরিয়া (বুসান)'],
    0,
    'Aichi Prefecture and Nagoya in Japan hosted the 20th Asian Games in 2026.',
    'জাপানের আইচি প্রিফেকচার ও নাগোয়া শহরে ২০২৬ সালের ২০তম এশিয়ান গেমস অনুষ্ঠিত হয়।',
    'basic',
  ],

  // ==================== AWARDS & HONOURS 2026 (6) ====================
  [
    'How many total Padma Awards were announced by the Government of India for the year 2026?',
    '২০২৬ সালের জন্য ভারত সরকার মোট কতটি পদ্ম পুরস্কার ঘোষণা করেছে?',
    ['131 (5 Padma Vibhushan, 13 Bhushan, 113 Shri)', '139 (7 Padma Vibhushan, 19 Bhushan, 113 Shri)', '132 (5 Padma Vibhushan, 17 Bhushan, 110 Shri)', '106 (6 Padma Vibhushan, 9 Bhushan, 91 Shri)'],
    ['১৩১টি (৫ পদ্মবিভূষণ, ১৩ পদ্মভূষণ, ১১৩ পদ্মশ্রী)', '১৩৯টি (৭ পদ্মবিভূষণ, ১৯ পদ্মভূষণ, ১১৩ পদ্মশ্রী)', '১৩২টি (৫ পদ্মবিভূষণ, ১৭ পদ্মভূষণ, ১১০ পদ্মশ্রী)', '১০৬টি (৬ পদ্মবিভূষণ, ৯ পদ্মভূষণ, ৯১ পদ্মশ্রী)'],
    0,
    'The 2026 Padma Awards list comprised 131 honours: 5 Padma Vibhushan, 13 Padma Bhushan, and 113 Padma Shri awards.',
    '২০২৬ সালের পদ্ম পুরস্কার তালিকায় মোট ১৩১ জনকে সম্মানিত করা হয়—৫টি পদ্মবিভূষণ, ১৩টি পদ্মভূষণ এবং ১১৩টি পদ্মশ্রী।',
    'moderate',
  ],
  [
    'Which legendary Hindustani classical violinist from Uttar Pradesh received the Padma Vibhushan in 2026?',
    'উত্তরপ্রদেশের কোন প্রখ্যাত হিন্দুস্তানি শাস্ত্রীয় বেহালাবাদক ২০২৬ সালে পদ্মবিভূষণ পুরস্কার পেয়েছেন?',
    ['N. Rajam', 'L. Subramaniam', 'Kala Ramnath', 'T. N. Krishnan'],
    ['এন. রাজম', 'এল. সুব্রামনিয়াম', 'কলা রামনাথ', 'টি. এন. কৃষ্ণন'],
    0,
    'Renowned Hindustani classical violinist Dr. N. Rajam was among the five distinguished recipients of the 2026 Padma Vibhushan.',
    'প্রখ্যাত হিন্দুস্তানি শাস্ত্রীয় বেহালাবাদক ড. এন. রাজম ২০২৬ সালে পদ্মবিভূষণ প্রাপ্ত পাঁচ বিশিষ্ট ব্যক্তির অন্যতম।',
    'hard',
  ],
  [
    'Who was posthumously awarded the Padma Vibhushan 2026 in the field of Art (Cinema) from Maharashtra?',
    'মহারাষ্ট্র থেকে শিল্পকলা (সিনেমা) বিভাগে ২০২৬ সালে মরণোত্তর পদ্মবিভূষণ কাকে প্রদান করা হয়?',
    ['Dharmendra Singh Deol', 'Manoj Kumar', 'Dilip Kumar', 'Rishi Kapoor'],
    ['ধর্মেন্দ্র সিং দেওল', 'মনোজ কুমার', 'দিলীপ কুমার', 'ঋষি কাপুর'],
    0,
    'Veteran actor Dharmendra Singh Deol was honoured posthumously with the Padma Vibhushan in 2026 for his lifelong contribution to Indian cinema.',
    'ভারতীয় চলচ্চিত্রে আজীবন অবদানের জন্য কিংবদন্তি অভিনেতা ধর্মেন্দ্র সিং দেওলকে ২০২৬ সালে মরণোত্তর পদ্মবিভূষণে ভূষিত করা হয়।',
    'basic',
  ],
  [
    'Who won the 2026 Nobel Peace Prize for lifelong advocacy and defense of global human rights?',
    'বিশ্বব্যাপী মানবাধিকার রক্ষায় আজীবন অবদানের জন্য ২০২৬ সালের নোবেল শান্তি পুরস্কার কে পেয়েছেন?',
    ['Navanethem "Navi" Pillay', 'António Guterres', 'Narges Mohammadi', 'Maria Ressa'],
    ['নবনীথম "নবি" পিল্লাই', 'আন্তোনিও গুতেরেস', 'নার্গেস মোহাম্মদি', 'মারিয়া রেসা'],
    0,
    'South African jurist and former UN High Commissioner for Human Rights Navanethem "Navi" Pillay was awarded the 2026 Nobel Peace Prize.',
    'দক্ষিণ আফ্রিকার প্রখ্যাত আইনবিদ ও জাতিসংঘের প্রাক্তন মানবাধিকার হাইকমিশনার নবি পিল্লাই ২০২৬ সালের নোবেল শান্তি পুরস্কার পান।',
    'moderate',
  ],
  [
    'Which Canadian author was awarded the 2026 Nobel Prize in Literature?',
    'কোন কানাডীয় লেখিকা ২০২৬ সালের সাহিত্যে নোবেল পুরস্কার লাভ করেছেন?',
    ['Anne Carson', 'Margaret Atwood', 'Han Kang', 'Jon Fosse'],
    ['অ্যান কারসন', 'মার্গারেট অ্যাটউড', 'হান কাং', 'জন ফসে'],
    0,
    'Canadian poet and classicist Anne Carson won the 2026 Nobel Prize in Literature for her inventive engagement with classical tradition.',
    'কানাডীয় কবি ও সাহিত্যিক অ্যান কারসন ধ্রুপদী ঐতিহ্যের সঙ্গে আধুনিক সাহিত্যের অভিনব সংযোগের জন্য ২০২৬ সালের সাহিত্যে নোবেল পুরস্কার পান।',
    'hard',
  ],
  [
    'Which veteran actor was presented with India’s prestigious Dadasaheb Phalke Award by the President of India in September 2026?',
    '২০২৬ সালের সেপ্টেম্বরে ভারতের রাষ্ট্রপতি কোন প্রবীণ অভিনেতাকে মর্যাদাপূর্ণ দাদাসাহেব ফালকে পুরস্কারে সম্মানিত করেন?',
    ['Anant Nag', 'Mithun Chakraborty', 'Mammootty', 'Kamal Haasan'],
    ['অনন্ত নাগ', 'মিঠুন চক্রবর্তী', 'মামুত্তি', 'কমল হাসান'],
    0,
    'Veteran Kannada and Indian cinema actor Anant Nag was conferred the Dadasaheb Phalke Award at the National Film Awards ceremony in September 2026.',
    'প্রবীণ অভিনেতা অনন্ত নাগ ২০২৬ সালের সেপ্টেম্বরে জাতীয় চলচ্চিত্র পুরস্কার অনুষ্ঠানে দাদাসাহেব ফালকে সম্মানে ভূষিত হন।',
    'moderate',
  ],

  // ==================== DEFENCE EXERCISES 2026 (5) ====================
  [
    'Where did the Indian Navy host the major multilateral naval exercise "MILAN 2026"?',
    'ভারতীয় নৌবাহিনী বৃহৎ বহুজাতিক নৌ-মহড়া "মিলান ২০২৬" (MILAN 2026) কোথায় আয়োজন করেছে?',
    ['Visakhapatnam', 'Kochi', 'Mumbai', 'Port Blair'],
    ['বিশাখাপত্তনম', 'কোচি', 'মুম্বাই', 'পোর্ট ব্লেয়ার'],
    0,
    'The Eastern Naval Command hosted MILAN 2026 in Visakhapatnam, bringing together friendly foreign navies from across the Indo-Pacific.',
    'ভারতীয় নৌবাহিনীর ইস্টার্ন নেভাল কমান্ড বিশাখাপত্তনমে MILAN 2026 আয়োজন করে, যেখানে ইন্দো-প্যাসিফিক অঞ্চলের বহু বন্ধু রাষ্ট্রের নৌবাহিনী অংশ নেয়।',
    'basic',
  ],
  [
    'Which pan-India coastal defence exercise was conducted by the Indian Navy and Coast Guard in 2026?',
    '২০২৬ সালে ভারতীয় নৌবাহিনী ও উপকূলরক্ষী বাহিনী কোন সর্বভারতীয় উপকূলীয় প্রতিরক্ষা মহড়া পরিচালনা করে?',
    ['Exercise Sea Vigil-26', 'Exercise Malabar-26', 'Exercise Varuna-26', 'Exercise Tropex-26'],
    ['এক্সারসাইজ সি ভিজিল-২৬ (Sea Vigil-26)', 'এক্সারসাইজ মালাবার-২৬', 'এক্সারসাইজ বরুণ-২৬', 'এক্সারসাইজ ট্রপেক্স-২৬'],
    0,
    'Exercise Sea Vigil-26 validated security preparedness along India’s entire coastline and Exclusive Economic Zone (EEZ).',
    'এক্সারসাইজ সি ভিজিল-২৬ ভারতের সমগ্র উপকূলরেখা ও এক্সক্লুসিভ ইকোনমিক জোন (EEZ)-এর সামুদ্রিক নিরাপত্তা যাচাই করার জন্য পরিচালিত হয়।',
    'basic',
  ],
  [
    'Where was the newly introduced multilateral Indian Ocean Region Army exercise "PRAGATI" held in 2026?',
    '২০২৬ সালে ভারত মহাসাগরীয় অঞ্চলের দেশগুলোর নতুন বহুজাতিক সেনা মহড়া "প্রগতি" (PRAGATI) কোথায় অনুষ্ঠিত হয়?',
    ['Umroi, Meghalaya', 'Jaisalmer, Rajasthan', 'Pune, Maharashtra', 'Babina, Uttar Pradesh'],
    ['উমরোই, মেঘালয়', 'জয়সলমীর, রাজস্থান', 'পুনে, মহারাষ্ট্র', 'বাবিনা, উত্তরপ্রদেশ'],
    0,
    'Exercise PRAGATI brought together 12 Indian Ocean Region armies at the Joint Training Node in Umroi, Meghalaya.',
    'মেঘালয়ের উমরোই-তে অনুষ্ঠিত বহুজাতিক সেনা মহড়া "প্রগতি"-তে ভারত মহাসাগরীয় অঞ্চলের ১২টি দেশের সেনাবাহিনী অংশগ্রহণ করে।',
    'hard',
  ],
  [
    'Between which two nations was the joint military exercise "Mountain Guardian 2026" conducted in Chaubattia, Uttarakhand?',
    'উত্তরাখণ্ডের চৌবাটিয়ায় অনুষ্ঠিত যৌথ সামরিক মহড়া "মাউন্টেন গার্ডিয়ান ২০২৬" কোন দুটি দেশের মধ্যে হয়?',
    ['India and UAE', 'India and Japan', 'India and France', 'India and Nepal'],
    ['ভারত ও সংযুক্ত আরব আমিরাত (UAE)', 'ভারত ও জাপান', 'ভারত ও ফ্রান্স', 'ভারত ও নেপাল'],
    0,
    'India and the United Arab Emirates (UAE) conducted Mountain Guardian 2026 in Uttarakhand, focusing on specialized mountain warfare.',
    'ভারত ও সংযুক্ত আরব আমিরাত (UAE)-এর সেনাবাহিনী উত্তরাখণ্ডে পার্বত্য যুদ্ধকৌশলের ওপর ভিত্তি করে মাউন্টেন গার্ডিয়ান ২০২৬ মহড়া চালায়।',
    'moderate',
  ],
  [
    'Where was the 16th edition of the India–USA special forces exercise "Vajra Prahar 2026" held?',
    'ভারত–মার্কিন স্পেশাল ফোর্সেস মহড়া "বজ্র প্রহার ২০২৬"-এর ১৬তম সংস্করণ কোথায় অনুষ্ঠিত হয়?',
    ['Bakloh, Himachal Pradesh', 'Ranikhet, Uttarakhand', 'Mahajan Field, Rajasthan', 'Belagavi, Karnataka'],
    ['বাকলোহ, হিমাচল প্রদেশ', 'রানিখেত, উত্তরাখণ্ড', 'মহাজন ফিল্ড, রাজস্থান', 'বেলাগাভি, কর্ণাটক'],
    0,
    'The 16th edition of the bilateral India–US Special Forces exercise Vajra Prahar 2026 was hosted at Bakloh in Himachal Pradesh.',
    'ভারত ও যুক্তরাষ্ট্রের স্পেশাল ফোর্সেসের ১৬তম যৌথ মহড়া বজ্র প্রহার ২০২৬ হিমাচল প্রদেশের বাকলোহ-তে অনুষ্ঠিত হয়।',
    'moderate',
  ],

  // ==================== ISRO MISSIONS 2026 (4) ====================
  [
    'What is the name of the humanoid robot built by ISRO for the uncrewed Gaganyaan-1 (G1) test flight?',
    'ইসরো (ISRO)-র মনুষ্যবিহীন গগনযান-১ (G1) পরীক্ষামূলক মিশনের জন্য তৈরি হিউম্যানয়েড রোবটের নাম কী?',
    ['Vyommitra', 'Pragyan', 'Vikram', 'Indra'],
    ['ব্যোমমিত্র (Vyommitra)', 'প্রজ্ঞান', 'বিক্রম', 'ইন্দ্র'],
    0,
    'Vyommitra ("Space Friend") is ISRO’s female-looking half-humanoid robot designed to monitor life-support systems aboard the HLVM3 Gaganyaan-1 flight.',
    'ব্যোমমিত্র হলো ইসরো নির্মিত হিউম্যানয়েড রোবট, যা মনুষ্যবিহীন গগনযান-১ (HLVM3) অভিযানে লাইফ-সাপোর্ট ও কেবিন সিস্টেম পরীক্ষা করবে।',
    'basic',
  ],
  [
    'NISAR, the dual-frequency (L-band & S-band) Earth observation radar satellite, is a joint mission between ISRO and which agency?',
    'দ্বৈত-ব্যান্ড (L-band ও S-band) পৃথিবী পর্যবেক্ষণ রাডার স্যাটেলাইট NISAR হলো ইসরো এবং কোন মহাকাশ সংস্থার যৌথ মিশন?',
    ['NASA (USA)', 'ESA (Europe)', 'JAXA (Japan)', 'Roscosmos (Russia)'],
    ['নাসা (NASA, যুক্তরাষ্ট্র)', 'ইএসএ (ESA, ইউরোপ)', 'জাক্সা (JAXA, জাপান)', 'রসকসমস (রাশিয়া)'],
    0,
    'NISAR stands for NASA–ISRO Synthetic Aperture Radar, built to map global ecosystems, ice sheets, and natural hazards in high resolution.',
    'NISAR-এর পূর্ণরূপ NASA–ISRO Synthetic Aperture Radar, যা পৃথিবীর বাস্তুতন্ত্র, হিমবাহ এবং প্রাকৃতিক দুর্যোগ পর্যবেক্ষণ করে।',
    'basic',
  ],
  [
    'What key spaceflight capability does ISRO’s "SpaDeX" mission demonstrate for future lunar and space station programmes?',
    'ভবিষ্যৎ চন্দ্রাভিযান ও ভারতীয় অন্তরীক্ষ স্টেশনের জন্য ইসরোর "SpaDeX" মিশন কোন গুরুত্বপূর্ণ প্রযুক্তি প্রদর্শন করে?',
    ['Autonomous Space Docking & Power Transfer', 'Deep-sea Mineral Exploration', 'Solar Wind Imaging', 'Mars Atmospheric Entry'],
    ['স্বয়ংক্রিয় মহাকাশ ডকিং ও বিদ্যুৎ সঞ্চালন', 'গভীর সমুদ্রের খনিজ অনুসন্ধান', 'সৌর বায়ু চিত্রগ্রহণ', 'মঙ্গল গ্রহের বায়ুমণ্ডলে প্রবেশ'],
    0,
    'SpaDeX (Space Docking Experiment) validates orbital rendezvous, docking, and power transfer between twin spacecraft—essential for Bharatiya Antariksh Station.',
    'SpaDeX (Space Docking Experiment) মহাকাশে দুটি মহাকাশযানের স্বয়ংক্রিয় সংযোগ (ডকিং) ও শক্তি স্থানান্তর প্রমাণ করে, যা ভারতীয় অন্তরীক্ষ স্টেশনের ভিত্তি।',
    'moderate',
  ],
  [
    'Which launch vehicle series is used by ISRO to deploy next-generation NavIC navigation satellites like NVS-03?',
    'NVS-03-এর মতো নতুন প্রজন্মের NavIC ন্যাভিগেশন স্যাটেলাইট উৎক্ষেপণে ইসরো কোন রকেট সিরিজ ব্যবহার করে?',
    ['GSLV (Geosynchronous Satellite Launch Vehicle)', 'SSLV', 'RH-200 Sounding Rocket', 'SLV-3'],
    ['জিএসএলভি (GSLV)', 'এসএসএলভি (SSLV)', 'আরএইচ-২০০ রকেট', 'এসএলভি-৩'],
    0,
    'ISRO deploys second-generation NavIC (IRNSS) satellites into Geosynchronous Transfer Orbit using GSLV rockets equipped with indigenous cryogenic stages.',
    'দেশীয় ক্রায়োজেনিক স্টেজযুক্ত GSLV রকেটের মাধ্যমে ইসরো দ্বিতীয় প্রজন্মের NavIC ন্যাভিগেশন উপগ্রহগুলি কক্ষপথে স্থাপন করে।',
    'moderate',
  ],

  // ==================== GOVT SCHEMES, BUDGET 2026-27 & SUMMITS (5) ====================
  [
    'What is the fiscal deficit target (as a percentage of GDP) set in India’s Union Budget 2026–27?',
    'ভারতের ২০২৬–২৭ সালের কেন্দ্রীয় বাজেটে রাজস্ব ঘাটতি (Fiscal Deficit)-র লক্ষ্যমাত্রা GDP-র কত শতাংশ রাখা হয়েছে?',
    ['4.3% of GDP', '5.1% of GDP', '3.0% of GDP', '6.4% of GDP'],
    ['GDP-র ৪.৩%', 'GDP-র ৫.১%', 'GDP-র ৩.০%', 'GDP-র ৬.৪%'],
    0,
    'Presented by Finance Minister Nirmala Sitharaman, Union Budget 2026–27 pegged the fiscal deficit target at 4.3% of GDP to sustain fiscal consolidation.',
    'অর্থমন্ত্রী নির্মলা সীতারমণ পেশ করা ২০২৬–২৭ কেন্দ্রীয় বাজেটে আর্থিক শৃঙ্খলা বজায় রাখতে রাজস্ব ঘাটতি GDP-র ৪.৩% লক্ষ্য নির্ধারণ করা হয়েছে।',
    'moderate',
  ],
  [
    'What is the five-year financial outlay announced for the "Biopharma SHAKTI" initiative in Union Budget 2026–27?',
    '২০২৬–২৭ কেন্দ্রীয় বাজেটে "বায়োফার্মা শক্তি" (Biopharma SHAKTI) প্রকল্পের জন্য পাঁচ বছরে কত কোটি টাকা বরাদ্দ করা হয়েছে?',
    ['₹10,000 crore', '₹2,500 crore', '₹25,000 crore', '₹50,000 crore'],
    ['১০,০০০ কোটি টাকা', '২,৫০০ কোটি টাকা', '২৫,০০০ কোটি টাকা', '৫০,০০০ কোটি টাকা'],
    0,
    'Biopharma SHAKTI carries an outlay of ₹10,000 crore over five years to establish India as a global biopharma manufacturing and clinical trials hub.',
    'ভারতকে বিশ্বমানের বায়োফার্মা উৎপাদন ও ক্লিনিকাল ট্রায়াল কেন্দ্রে পরিণত করতে "বায়োফার্মা শক্তি" প্রকল্পে পাঁচ বছরে ১০,০০০ কোটি টাকা বরাদ্দ হয়েছে।',
    'hard',
  ],
  [
    'In Union Budget 2026–27, the outlay for the Electronics Components Manufacturing Scheme was expanded to how much?',
    '২০২৬–২৭ কেন্দ্রীয় বাজেটে ইলেকট্রনিক্স কম্পোনেন্টস ম্যানুফ্যাকচারিং স্কিমের বরাদ্দ বাড়িয়ে কত করা হয়েছে?',
    ['₹40,000 crore', '₹12,000 crore', '₹5,000 crore', '₹75,000 crore'],
    ['৪০,০০০ কোটি টাকা', '১২,০০০ কোটি টাকা', '৫,০০০ কোটি টাকা', '৭৫,০০০ কোটি টাকা'],
    0,
    'Union Budget 2026–27 expanded the Electronics Components Manufacturing Scheme outlay to ₹40,000 crore alongside India Semiconductor Mission (ISM) 2.0.',
    'ইন্ডিয়া সেমিকন্ডাক্টর মিশন ২.০-এর পাশাপাশি দেশীয় সরবরাহ শৃঙ্খল মজবুত করতে এই প্রকল্পে বরাদ্দ বাড়িয়ে ৪০,০০০ কোটি টাকা করা হয়েছে।',
    'hard',
  ],
  [
    'Who were the Chief Guests at India’s 77th Republic Day Parade on January 26, 2026?',
    '২০২৬ সালের ২৬ জানুয়ারি ভারতের ৭৭তম প্রজাতন্ত্র দিবসের কুচকাওয়াজে প্রধান অতিথি কারা ছিলেন?',
    ['Ursula von der Leyen & António Costa (EU Leaders)', 'Emmanuel Macron (France)', 'Prabowo Subianto (Indonesia)', 'Keir Starmer (UK)'],
    ['উরসুলা ভন ডার লিয়েন ও আন্তোনিও কস্তা (EU নেতৃত্ব)', 'ইমানুয়েল ম্যাক্রোঁ (ফ্রান্স)', 'প্রাবোও সুবিয়ান্তো (ইন্দোনেশিয়া)', 'কিয়ার স্টারমার (যুক্তরাজ্য)'],
    0,
    'European Commission President Ursula von der Leyen and European Council President António Costa were the Chief Guests at Republic Day 2026—a historic first for the EU.',
    'ইউরোপীয় কমিশনের প্রেসিডেন্ট উরসুলা ভন ডার লিয়েন ও ইউরোপীয় কাউন্সিলের প্রেসিডেন্ট আন্তোনিও কস্তা ২০২৬ প্রজাতন্ত্র দিবসে প্রধান অতিথি ছিলেন।',
    'basic',
  ],
  [
    'Which country hosted the 18th BRICS Summit in 2026?',
    '২০২৬ সালে ১৮তম ব্রিকস (BRICS) শীর্ষ সম্মেলন কোন দেশ আয়োজন করেছে?',
    ['India (New Delhi)', 'Brazil (Rio de Janeiro)', 'Russia (Kazan)', 'South Africa (Johannesburg)'],
    ['ভারত (নয়াদিল্লি)', 'ব্রাজিল (রিও ডি জেনেইরো)', 'রাশিয়া (কাজান)', 'দক্ষিণ আফ্রিকা (জোহানেসবার্গ)'],
    0,
    'India chaired and hosted the 18th BRICS Summit in New Delhi in 2026, while the United States hosted the 2026 G20 Summit in Miami.',
    '২০২৬ সালে ভারত নয়াদিল্লিতে ১৮তম BRICS শীর্ষ সম্মেলনের সভাপতিত্ব ও আয়োজন করে (আর যুক্তরাষ্ট্র মায়ামিতে G20 ২০২৬ আয়োজন করে)।',
    'basic',
  ],
];

/* ============================================================================
 * OFFLINE-FIRST HYBRID LIVE CURRENT AFFAIRS & DAILY GK CACHE
 * Fetches safely from free public CORS-enabled HTTPS APIs (OpenTDB + Wikipedia)
 * and caches in localStorage. Falls back seamlessly to built-in offline bank.
 * ============================================================================ */

const LIVE_CA_CACHE_KEY = 'lumen_ca_live_cache_v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FETCH_TIMEOUT_MS = 6000;

export interface LiveHeadline {
  id: string;
  text: string;
}

export interface LiveCurrentAffairsCache {
  fetchedAt: number;
  questions: ExamQuestion[];
  headlines: LiveHeadline[];
}

const NAMED_HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#039;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&ndash;': '–',
  '&mdash;': '—',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&hellip;': '…',
  '&eacute;': 'é',
  '&ouml;': 'ö',
  '&uuml;': 'ü',
  '&deg;': '°',
};

/** Safe pure-string HTML entity & tag cleaner (never touches DOM innerHTML). */
function decodeAndCleanExternalText(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') return '';
  let text = raw.replace(/<[^>]*>/g, ' ');
  text = text.replace(/&[a-zA-Z0-9#]+;/g, (entity) => {
    if (NAMED_HTML_ENTITIES[entity]) return NAMED_HTML_ENTITIES[entity];
    if (entity.startsWith('&#x') || entity.startsWith('&#X')) {
      const code = parseInt(entity.slice(3, -1), 16);
      if (Number.isFinite(code) && code >= 32 && code <= 0x10ffff) {
        return String.fromCodePoint(code);
      }
    } else if (entity.startsWith('&#')) {
      const code = parseInt(entity.slice(2, -1), 10);
      if (Number.isFinite(code) && code >= 32 && code <= 0x10ffff) {
        return String.fromCodePoint(code);
      }
    }
    return entity;
  });
  text = text.replace(/\s+/g, ' ').trim();
  return sanitizeDisplayText(text, '', maxLength);
}

function stableHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function isValidCachedQuestion(q: unknown): q is ExamQuestion {
  if (!q || typeof q !== 'object') return false;
  const item = q as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    item.id.startsWith('gk-live-') &&
    item.subject === 'gk' &&
    typeof item.questionEn === 'string' &&
    item.questionEn.length > 8 &&
    Array.isArray(item.optionsEn) &&
    item.optionsEn.length === 4 &&
    item.optionsEn.every((o) => typeof o === 'string' && o.length > 0) &&
    typeof item.correctIndex === 'number' &&
    item.correctIndex >= 0 &&
    item.correctIndex <= 3
  );
}

export function getCachedLiveCurrentAffairs(): LiveCurrentAffairsCache {
  const empty: LiveCurrentAffairsCache = { fetchedAt: 0, questions: [], headlines: [] };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return empty;
    const raw = window.localStorage.getItem(LIVE_CA_CACHE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LiveCurrentAffairsCache>;
    const fetchedAt = typeof parsed.fetchedAt === 'number' && Number.isFinite(parsed.fetchedAt)
      ? parsed.fetchedAt
      : 0;
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.filter(isValidCachedQuestion).slice(0, 16)
      : [];
    const headlines = Array.isArray(parsed.headlines)
      ? parsed.headlines
          .filter(
            (h): h is LiveHeadline =>
              Boolean(h) &&
              typeof h.id === 'string' &&
              typeof h.text === 'string' &&
              h.text.length > 10
          )
          .slice(0, 6)
      : [];
    return { fetchedAt, questions, headlines };
  } catch {
    return empty;
  }
}

function saveLiveCurrentAffairsCache(cache: LiveCurrentAffairsCache): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LIVE_CA_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota / private-browsing errors silently
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface OpenTdbItem {
  question?: unknown;
  correct_answer?: unknown;
  incorrect_answers?: unknown;
  difficulty?: unknown;
}

async function fetchOpenTdbGeneralKnowledge(): Promise<ExamQuestion[]> {
  // Public CORS-enabled OpenTDB General Knowledge multiple-choice endpoint
  const data = (await fetchJsonWithTimeout(
    'https://opentdb.com/api.php?amount=8&category=9&type=multiple'
  )) as { response_code?: number; results?: OpenTdbItem[] } | null;

  if (!data || data.response_code !== 0 || !Array.isArray(data.results)) {
    return [];
  }

  const out: ExamQuestion[] = [];
  for (const item of data.results) {
    const qText = decodeAndCleanExternalText(item.question, 220);
    const correctAns = decodeAndCleanExternalText(item.correct_answer, 96);
    const incorrectRaw = Array.isArray(item.incorrect_answers) ? item.incorrect_answers : [];
    const incorrect = incorrectRaw
      .map((ans) => decodeAndCleanExternalText(ans, 96))
      .filter((s) => s.length > 0 && s.toLowerCase() !== correctAns.toLowerCase());

    if (!qText || !correctAns || incorrect.length < 3) continue;

    const options: [string, string, string, string] = [
      correctAns,
      incorrect[0],
      incorrect[1],
      incorrect[2],
    ];
    const diff =
      item.difficulty === 'easy'
        ? 'basic'
        : item.difficulty === 'hard'
          ? 'hard'
          : 'moderate';

    out.push({
      id: `gk-live-${stableHash(qText)}`,
      subject: 'gk',
      templateId: 'gk:current-affairs-2026',
      difficulty: diff,
      exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
      questionEn: qText,
      questionBn: qText,
      optionsEn: options,
      optionsBn: options,
      correctIndex: 0,
      explanationEn: `Live General Knowledge feed — Verified answer: ${correctAns}.`,
      explanationBn: `লাইভ সাধারণ জ্ঞান ফিড — সঠিক উত্তর: ${correctAns}।`,
    });
  }

  return out;
}

interface WikiNewsEntry {
  story?: unknown;
}

async function fetchWikipediaDailyHeadlines(): Promise<LiveHeadline[]> {
  // Use UTC yesterday/today for reliable Wikipedia Featured Feed availability
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const url = `https://en.wikipedia.org/api/rest_v1/feed/featured/${yyyy}/${mm}/${dd}`;

  const data = (await fetchJsonWithTimeout(url)) as { news?: WikiNewsEntry[] } | null;
  if (!data || !Array.isArray(data.news)) return [];

  const headlines: LiveHeadline[] = [];
  for (const entry of data.news) {
    const cleaned = decodeAndCleanExternalText(entry.story, 200);
    if (cleaned.length < 20) continue;
    headlines.push({
      id: `wiki-${stableHash(cleaned)}`,
      text: cleaned,
    });
    if (headlines.length >= 5) break;
  }
  return headlines;
}

/**
 * Optionally fetches fresh daily GK questions (OpenTDB) and current headlines (Wikipedia)
 * when online, caches them in localStorage, and silently falls back to cached/offline data on any error.
 */
export async function fetchAndCacheLiveCurrentAffairs(
  forceRefresh = false
): Promise<{ cache: LiveCurrentAffairsCache; updated: boolean; offline: boolean }> {
  const existing = getCachedLiveCurrentAffairs();
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline) {
    return { cache: existing, updated: false, offline: true };
  }

  const isFresh =
    existing.fetchedAt > 0 &&
    Date.now() - existing.fetchedAt < CACHE_TTL_MS &&
    (existing.questions.length > 0 || existing.headlines.length > 0);

  if (!forceRefresh && isFresh) {
    return { cache: existing, updated: false, offline: false };
  }

  const [otdbResult, wikiResult] = await Promise.allSettled([
    fetchOpenTdbGeneralKnowledge(),
    fetchWikipediaDailyHeadlines(),
  ]);

  const liveQuestions = otdbResult.status === 'fulfilled' ? otdbResult.value : [];
  const liveHeadlines = wikiResult.status === 'fulfilled' ? wikiResult.value : [];

  if (liveQuestions.length === 0 && liveHeadlines.length === 0) {
    return { cache: existing, updated: false, offline: false };
  }

  // Merge new live questions with existing cached ones (deduplicated, newest first, max 16)
  const mergedMap = new Map<string, ExamQuestion>();
  for (const q of [...liveQuestions, ...existing.questions]) {
    if (!mergedMap.has(q.id)) {
      mergedMap.set(q.id, q);
    }
    if (mergedMap.size >= 16) break;
  }

  const nextCache: LiveCurrentAffairsCache = {
    fetchedAt: Date.now(),
    questions: Array.from(mergedMap.values()),
    headlines: liveHeadlines.length > 0 ? liveHeadlines : existing.headlines,
  };

  saveLiveCurrentAffairsCache(nextCache);
  return { cache: nextCache, updated: true, offline: false };
}
