// Texts the server sends in English: the sample interactions and the demo record. Anything else is shown as it is.
const ARABIC: Record<string, string> = {
  'With food': 'مع الطعام',
  'Same time every day': 'في الوقت نفسه كل يوم',
  'Dr Huda Salem': 'د. هدى سالم',
  'Taking these together raises the risk of serious bleeding.': 'تناولهما معاً يزيد خطر حدوث نزيف شديد.',
  'The antibiotic can make warfarin stronger, so bleeding is more likely.': 'قد يقوّي المضاد الحيوي مفعول الوارفارين، فيزيد احتمال النزيف.',
  'Regular paracetamol can make warfarin slightly stronger.': 'الاستخدام المنتظم للباراسيتامول قد يقوّي مفعول الوارفارين قليلاً.',
  'Ibuprofen can weaken the heart protection of low-dose aspirin.': 'قد يُضعف الإيبوبروفين حماية القلب التي توفرها جرعة الأسبرين المنخفضة.',
  'Ibuprofen can weaken the blood pressure medicine and strain the kidneys.': 'قد يُضعف الإيبوبروفين مفعول دواء الضغط ويجهد الكليتين.',
  'The antibiotic can raise simvastatin levels and cause muscle damage.': 'قد يرفع المضاد الحيوي مستوى السيمفاستاتين ويسبب ضرراً في العضلات.',
  'Both raise potassium, which can affect the heart.': 'كلاهما يرفع البوتاسيوم، وقد يؤثر ذلك في القلب.',
  'Taking these together can cause a dangerous drop in blood pressure.': 'تناولهما معاً قد يسبب انخفاضاً خطيراً في ضغط الدم.',
  'Calcium blocks the thyroid medicine. Take them at least four hours apart.': 'يمنع الكالسيوم امتصاص دواء الغدة الدرقية. افصل بينهما أربع ساعات على الأقل.',
};
/** Keeps "500 mg" from turning into "mg 500" inside an Arabic line. */
export const leftToRight = (text: string) => `\u2066${text}\u2069`;

export const inArabic = (text: string) => ARABIC[text] ?? text;
