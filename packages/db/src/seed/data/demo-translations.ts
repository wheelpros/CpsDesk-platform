/**
 * Every sample value the demo agencies seed, in Arabic and English. A demo
 * site stores one of the two and shows the visitor the one in their language,
 * so a page never mixes them. Covered by a test: a seeded value missing here
 * fails it.
 */
export const demoTranslations: readonly { ar: string; en: string }[] = [
  // Beta Studio's people, clients and sign-up.
  { ar: "مدير بيتا", en: "Beta Director" },
  { ar: "مديرة الحسابات", en: "Beta Account Manager" },
  { ar: "المشرف العام", en: "Beta Super Admin" },
  { ar: "المسؤول", en: "Beta Admin" },
  { ar: "نادية الموظفة الجديدة", en: "Nadia New Hire" },
  { ar: "مطاعم الواحة", en: "Oasis Restaurants" },
  { ar: "صاحب مطاعم الواحة", en: "Oasis Restaurants Owner" },
  { ar: "فالكون للخدمات اللوجستية", en: "Falcon Logistics" },
  { ar: "صاحب فالكون", en: "Falcon Owner" },
  { ar: "هدى علي", en: "Huda Ali" },
  { ar: "حلويات الواحة", en: "Oasis Sweets" },

  // Acme Agency's people, clients and sign-up.
  { ar: "مدير أكمي", en: "Acme Director" },
  { ar: "سارة مديرة الحسابات", en: "Sara Account Manager" },
  { ar: "عمر المشرف العام", en: "Omar Super Admin" },
  { ar: "لينا المسؤولة", en: "Lina Admin" },
  { ar: "نورثويند للتجارة", en: "Northwind Trading" },
  { ar: "مستلزمات مكتبية للشركات الصغيرة.", en: "Office supplies for small businesses." },
  { ar: "صاحب نورثويند", en: "Northwind Owner" },
  { ar: "نورا زميلة الفريق", en: "Nora Teammate" },
  { ar: "مقهى الكثيب الأزرق", en: "Blue Dune Cafe" },
  { ar: "صاحب مقهى الكثيب الأزرق", en: "Blue Dune Owner" },
  { ar: "غريس أوين", en: "Grace Owen" },
  { ar: "استوديو برايت باث", en: "Brightpath Studio" },

  // Projects and phases.
  { ar: "إطلاق الموقع الجديد", en: "New website launch" },
  {
    ar: "موقع جديد للحجوزات وقائمة الطعام بالعربية والإنجليزية.",
    en: "A new site for bookings and the menu, in Arabic and English.",
  },
  { ar: "ورشة التخطيط", en: "Planning workshop" },
  {
    ar: "<p>الأهداف والجمهور والصفحات الأساسية.</p>",
    en: "<p>Goals, audience and the core pages.</p>",
  },
  { ar: "إدارة الورشة", en: "Runs the workshop" },
  { ar: "تصميم الصفحة الرئيسية", en: "Homepage design" },
  { ar: "<p>واجهة الحجز وقائمة الطعام.</p>", en: "<p>The booking screen and the menu.</p>" },
  { ar: "مراجعة التصميم", en: "Reviews the design" },
  { ar: "مسودة خطة الإطلاق", en: "Launch plan draft" },
  { ar: "<p>قائمة مهام يوم الإطلاق.</p>", en: "<p>The launch-day checklist.</p>" },
  { ar: "إعادة إطلاق الموقع", en: "Website relaunch" },
  {
    ar: "متجر إلكتروني جديد وهوية متجددة لكتالوج الربيع.",
    en: "A new storefront and a refreshed brand for the spring catalogue.",
  },
  { ar: "ورشة الاستكشاف", en: "Discovery workshop" },
  {
    ar: "<p>الأهداف والجمهور والصفحات <strong>الضرورية</strong>.</p>",
    en: "<p>Goals, audiences and the <strong>must-have</strong> pages.</p>",
  },
  {
    ar: "<p>الواجهة الرئيسية والتنقل والتذييل بتصورين مختلفين.</p>",
    en: "<p>Hero, navigation and footer in two directions.</p>",
  },
  { ar: "التخطيطات", en: "Layouts" },
  { ar: "النصوص والصور", en: "Copy and imagery" },
  { ar: "البناء وإدخال المحتوى", en: "Build and content entry" },
  {
    ar: "<p>القوالب والمنتجات وأول 40 صفحة.</p>",
    en: "<p>Templates, products and the first 40 pages.</p>",
  },
  { ar: "إدخال المحتوى", en: "Content entry" },
  { ar: "قائمة مهام الإطلاق", en: "Launch checklist" },
  {
    ar: "<p>التحويلات والتحليلات واجتماع الإطلاق.</p>",
    en: "<p>Redirects, analytics and the go-live call.</p>",
  },
  { ar: "حملة الخريف", en: "Autumn campaign" },
  { ar: "البريد ووسائل التواصل لتشكيلة الخريف.", en: "Email and social for the autumn range." },
  { ar: "تجديد قائمة الطعام", en: "Menu refresh" },
  {
    ar: "قوائم طعام مطبوعة جديدة وصفحة ويب مطابقة.",
    en: "New printed menus and a matching web page.",
  },
  { ar: "اعتماد التصميم", en: "Signs off the design" },
  { ar: "اعتماد القوالب", en: "Signs off the templates" },

  // Meetings.
  { ar: "انطلاق حملة الربع الأول", en: "Q1 campaign kickoff" },
  { ar: "مراجعة نصوص الموقع", en: "Website copy review" },
  { ar: "اعتماد ميزانية الإعلانات", en: "Ad budget sign-off" },
  { ar: "عروض الموسم الجديد", en: "New season offers" },
  { ar: "الصفحة الرئيسية وصفحة من نحن.", en: "Homepage and About page." },
];
